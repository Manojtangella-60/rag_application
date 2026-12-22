import logging
from pathlib import Path
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import APIError
from app.db.session import get_db
from app.document_processing.pdf import (
    PDFProcessingError,
    chunk_pdf_pages,
    extract_pdf_pages,
)
from app.models.document import Document
from app.models.document_chunk import DocumentChunk

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/documents", tags=["documents"])


def serialize_document(document: Document) -> dict[str, object]:
    return {
        "id": str(document.id),
        "name": document.filename,
        "size": document.file_size_bytes,
        "pages": document.page_count,
        "category": "PDF document",
        "status": document.status,
        "updatedAt": document.updated_at.isoformat(),
        "color": "blue",
    }


@router.get("")
def list_documents(db: Session = Depends(get_db)) -> list[dict[str, object]]:
    documents = db.scalars(
        select(Document).order_by(Document.updated_at.desc(), Document.id)
    ).all()
    return [serialize_document(document) for document in documents]


@router.post("")
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    if not file.filename:
        raise APIError(400, "missing_filename", "Choose a PDF file to upload.")

    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    content = await file.read(max_bytes + 1)
    if len(content) > max_bytes:
        raise APIError(
            413,
            "file_too_large",
            f"PDF files must be {settings.max_upload_size_mb} MB or smaller.",
        )

    try:
        pages = extract_pdf_pages(content)
    except PDFProcessingError as error:
        raise APIError(422, "invalid_pdf", str(error)) from error

    chunks = chunk_pdf_pages(pages)
    if not chunks:
        raise APIError(422, "empty_pdf", "No selectable text was found in the PDF.")

    filename = file.filename.replace("\\", "/").rsplit("/", 1)[-1].strip()
    if not filename:
        raise APIError(400, "invalid_filename", "The uploaded PDF needs a filename.")
    filename = filename[:255]

    try:
        settings.upload_directory.mkdir(parents=True, exist_ok=True)
    except OSError as error:
        logger.exception("Could not create the PDF storage directory")
        raise APIError(500, "file_storage_failed", "The PDF could not be saved.") from error
    stored_name = f"{uuid4()}.pdf"
    stored_path = settings.upload_directory / stored_name
    try:
        stored_path.write_bytes(content)
    except OSError as error:
        logger.exception("Could not save an uploaded PDF")
        raise APIError(500, "file_storage_failed", "The PDF could not be saved.") from error

    document = Document(
        filename=filename,
        storage_path=stored_name,
        file_size_bytes=len(content),
        page_count=len(pages),
        chunk_count=len(chunks),
        status="ready",
    )
    document.chunks = [
        DocumentChunk(chunk_index=index, page_number=page_number, content=text)
        for index, (page_number, text) in enumerate(chunks)
    ]
    db.add(document)
    try:
        db.commit()
        db.refresh(document)
    except SQLAlchemyError as error:
        db.rollback()
        stored_path.unlink(missing_ok=True)
        logger.exception("Could not save uploaded PDF metadata")
        raise APIError(500, "document_save_failed", "The PDF could not be added.") from error

    return serialize_document(document)


@router.delete("/{document_id}", status_code=204)
def delete_document(document_id: UUID, db: Session = Depends(get_db)) -> None:
    document = db.get(Document, document_id)
    if document is None:
        raise APIError(404, "document_not_found", "The requested document was not found.")

    stored_path = (settings.upload_directory / Path(document.storage_path).name).resolve()
    upload_root = settings.upload_directory.resolve()
    if stored_path.parent != upload_root:
        raise APIError(500, "invalid_storage_path", "The document storage path is invalid.")

    db.delete(document)
    try:
        db.commit()
    except SQLAlchemyError as error:
        db.rollback()
        logger.exception("Could not delete document metadata")
        raise APIError(500, "document_delete_failed", "The document could not be removed.") from error

    try:
        stored_path.unlink(missing_ok=True)
    except OSError as error:
        logger.exception("Could not remove an uploaded PDF")
        raise APIError(500, "file_delete_failed", "The document record was removed, but its file could not be deleted.") from error
