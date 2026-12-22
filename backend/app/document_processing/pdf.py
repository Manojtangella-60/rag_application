from io import BytesIO

from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader
from pypdf.errors import PdfReadError


class PDFProcessingError(ValueError):
    pass


def extract_pdf_pages(content: bytes) -> list[str]:
    if not content.startswith(b"%PDF-"):
        raise PDFProcessingError("The uploaded file is not a valid PDF.")

    try:
        reader = PdfReader(BytesIO(content), strict=True)
    except (PdfReadError, ValueError, EOFError) as error:
        raise PDFProcessingError("The PDF could not be read.") from error

    if reader.is_encrypted:
        raise PDFProcessingError("Password-protected PDFs are not supported.")

    try:
        pages = [(page.extract_text() or "").strip() for page in reader.pages]
    except (PdfReadError, ValueError, EOFError) as error:
        raise PDFProcessingError("The PDF could not be read.") from error

    if not any(pages):
        raise PDFProcessingError("No selectable text was found in the PDF.")
    return pages


def chunk_pdf_pages(
    pages: list[str],
    chunk_size: int = 1200,
    overlap: int = 150,
) -> list[tuple[int, str]]:
    if chunk_size <= 0 or overlap < 0 or overlap >= chunk_size:
        raise ValueError("chunk_size must be positive and greater than overlap.")

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=overlap,
    )
    chunks: list[tuple[int, str]] = []
    for page_number, page_text in enumerate(pages, start=1):
        chunks.extend(
            (page_number, chunk)
            for chunk in splitter.split_text(page_text.strip())
            if chunk
        )
    return chunks
