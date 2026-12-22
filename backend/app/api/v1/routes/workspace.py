from fastapi import APIRouter

from app.core.config import settings

router = APIRouter(tags=["workspace"])


@router.get("/workspace-status")
def workspace_status() -> dict[str, str | bool]:
    return {
        "chat_provider": "Groq",
        "chat_model": settings.groq_chat_model,
        "chat_available": bool(settings.groq_api_key.get_secret_value().strip()),
        "document_search": "Local text search",
    }
