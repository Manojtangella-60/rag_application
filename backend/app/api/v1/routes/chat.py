import logging
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, selectinload

from app.core.errors import APIError
from app.db.session import get_db
from app.models.chat_message import ChatMessage
from app.models.chat_session import ChatSession
from app.models.document import Document
from app.models.document_chunk import DocumentChunk
from app.services.llm import generate_answer
from app.services.retrieval import retrieve_chunks

logger = logging.getLogger(__name__)
router = APIRouter(tags=["chat"])


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    document_id: UUID
    conversation_id: UUID | None = None

    @field_validator("question")
    @classmethod
    def question_must_not_be_blank(cls, value: str) -> str:
        question = value.strip()
        if not question:
            raise ValueError("Question must not be blank.")
        return question


def serialize_message(message: ChatMessage) -> dict[str, object]:
    sources = message.sources or []
    first_source = sources[0] if sources else None
    source = None
    if first_source is not None:
        source = {
            "documentId": first_source.get("document_id"),
            "filename": first_source.get("filename"),
            "page": first_source.get("page"),
            "excerpt": first_source.get("excerpt"),
        }
    return {
        "id": str(message.id),
        "role": message.role,
        "content": message.content,
        "createdAt": message.created_at.isoformat(),
        "source": source,
    }


def serialize_conversation(conversation: ChatSession) -> dict[str, object]:
    return {
        "id": str(conversation.id),
        "title": conversation.title,
        "updatedAt": conversation.updated_at.isoformat(),
        "messages": [serialize_message(message) for message in conversation.messages],
    }


@router.get("/chat-sessions")
def list_conversations(db: Session = Depends(get_db)) -> list[dict[str, object]]:
    conversations = db.scalars(
        select(ChatSession)
        .options(selectinload(ChatSession.messages))
        .order_by(ChatSession.updated_at.desc(), ChatSession.id)
    ).all()
    return [serialize_conversation(conversation) for conversation in conversations]


@router.delete("/chat-sessions/{conversation_id}", status_code=204)
def delete_conversation(conversation_id: UUID, db: Session = Depends(get_db)) -> None:
    conversation = db.get(ChatSession, conversation_id)
    if conversation is None:
        raise APIError(404, "conversation_not_found", "The requested conversation was not found.")
    db.delete(conversation)
    try:
        db.commit()
    except SQLAlchemyError as error:
        db.rollback()
        logger.exception("Could not delete chat conversation")
        raise APIError(500, "conversation_delete_failed", "The conversation could not be removed.") from error


@router.post("/chat")
async def chat(
    request: ChatRequest,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    document = db.get(Document, request.document_id)
    if document is None:
        raise APIError(404, "document_not_found", "The selected document was not found.")
    if document.status != "ready":
        raise APIError(409, "document_not_ready", "The selected document is not ready for chat.")

    chunks = db.scalars(
        select(DocumentChunk)
        .where(DocumentChunk.document_id == document.id)
        .order_by(DocumentChunk.chunk_index)
    ).all()
    if not chunks:
        raise APIError(409, "document_has_no_text", "The selected document has no searchable text.")
    excerpts = retrieve_chunks(request.question, list(chunks))

    conversation = None
    history: list[tuple[str, str]] = []
    if request.conversation_id is not None:
        conversation = db.scalar(
            select(ChatSession)
            .options(selectinload(ChatSession.messages))
            .where(ChatSession.id == request.conversation_id)
        )
        if conversation is None:
            raise APIError(404, "conversation_not_found", "The requested conversation was not found.")
        history = [
            (message.role, message.content)
            for message in conversation.messages[-8:]
        ]

    answer = await generate_answer(
        request.question,
        [(document.filename, chunk.page_number, chunk.content) for chunk in excerpts],
        history,
    )
    now = datetime.now(timezone.utc)

    if conversation is None:
        conversation = ChatSession(title=request.question[:60], updated_at=now)
        db.add(conversation)
    else:
        conversation.updated_at = now

    sources = [
        {
            "document_id": str(document.id),
            "filename": document.filename,
            "page": chunk.page_number,
            "excerpt": chunk.content,
        }
        for chunk in excerpts
    ]
    user_message = ChatMessage(
        role="user",
        content=request.question,
        created_at=now,
    )
    assistant_message = ChatMessage(
        role="assistant",
        content=answer,
        sources=sources,
        created_at=now + timedelta(microseconds=1),
    )
    conversation.messages.extend([user_message, assistant_message])
    db.add(conversation)
    try:
        db.commit()
        db.refresh(conversation)
    except SQLAlchemyError as error:
        db.rollback()
        logger.exception("Could not persist chat response")
        raise APIError(500, "chat_save_failed", "The answer was generated but could not be saved.") from error

    return {"conversation": serialize_conversation(conversation)}
