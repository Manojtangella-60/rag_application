import asyncio
from typing import Any

from langchain_core.messages import AIMessage
from langchain_core.prompt_values import ChatPromptValue
from langchain_core.runnables import Runnable, RunnableLambda
from pydantic import SecretStr
import pytest

from app.core.config import settings
from app.document_processing.pdf import chunk_pdf_pages
from app.services import llm


def test_generate_answer_uses_langchain_prompt_and_groq_model(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    captured_messages = []
    captured_model_options: dict[str, object] = {}

    def fake_model(prompt_value: ChatPromptValue) -> AIMessage:
        captured_messages.extend(prompt_value.to_messages())
        return AIMessage(content="Answer grounded in the supplied text.")

    def fake_chat_groq(**kwargs: Any) -> Runnable:
        captured_model_options.update(kwargs)
        return RunnableLambda(fake_model)

    monkeypatch.setattr(settings, "groq_api_key", SecretStr("test-key"))
    monkeypatch.setattr(llm, "ChatGroq", fake_chat_groq)

    answer = asyncio.run(
        llm.generate_answer(
            question="What is the key fact?",
            excerpts=[("notes.pdf", 2, "The key fact is stored in this source.")],
            history=[("user", "What did I ask earlier?"), ("assistant", "You asked about context.")],
        )
    )

    assert answer == "Answer grounded in the supplied text."
    assert "[notes.pdf, page 2]" in captured_messages[0].content
    assert captured_messages[1].content == "What did I ask earlier?"
    assert captured_messages[2].content == "You asked about context."
    assert captured_messages[3].content == "What is the key fact?"
    assert captured_model_options == {
        "model": settings.groq_chat_model,
        "api_key": "test-key",
        "temperature": 0.2,
    }


def test_pdf_chunks_preserve_their_source_page() -> None:
    chunks = chunk_pdf_pages(
        ["alpha beta gamma delta epsilon zeta eta theta", "second page content"],
        chunk_size=20,
        overlap=4,
    )

    assert len(chunks) > 2
    assert {page_number for page_number, _ in chunks} == {1, 2}
    assert all(text for _, text in chunks)
