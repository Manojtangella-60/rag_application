from groq import APIConnectionError, APIStatusError, GroqError
from langchain_core.documents import Document
from langchain_core.messages import AIMessage, HumanMessage
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_groq import ChatGroq

from app.core.config import settings
from app.core.errors import APIError

_RAG_PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "Answer the user's question using only the supplied document excerpts. "
            "If the excerpts do not contain the answer, say so plainly. Cite "
            "supporting claims using the provided [filename, page N] labels. "
            "Do not invent facts or citations.\n\n"
            "Document excerpts:\n{context}",
        ),
        MessagesPlaceholder("history"),
        ("human", "{question}"),
    ]
)


async def generate_answer(
    question: str,
    excerpts: list[tuple[str, int, str]],
    history: list[tuple[str, str]],
) -> str:
    api_key = settings.groq_api_key.get_secret_value().strip()
    if not api_key:
        raise APIError(
            503,
            "groq_not_configured",
            "Set GROQ_API_KEY in backend/.env to enable document chat.",
        )

    documents = [
        Document(
            page_content=content,
            metadata={"source": f"{filename}, page {page_number}"},
        )
        for filename, page_number, content in excerpts
    ]
    context = "\n\n".join(
        f"[{document.metadata['source']}]\n{document.page_content}"
        for document in documents
    )
    history_messages = [
        HumanMessage(content=content) if role == "user" else AIMessage(content=content)
        for role, content in history
    ]
    chain = _RAG_PROMPT | ChatGroq(
        model=settings.groq_chat_model,
        api_key=api_key,
        temperature=0.2,
    ) | StrOutputParser()

    try:
        answer = await chain.ainvoke(
            {
                "context": context,
                "history": history_messages,
                "question": question,
            }
        )
    except (APIConnectionError, APIStatusError, GroqError) as error:
        raise APIError(
            502,
            "groq_request_failed",
            "The Groq chat request failed. Check the backend configuration and try again.",
        ) from error

    if not answer:
        raise APIError(502, "empty_llm_response", "Groq returned an empty answer.")
    return answer
