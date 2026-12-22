from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.core.config import settings


def build_text_pdf(text: str) -> bytes:
    stream = f"BT /F1 14 Tf 72 720 Td ({text}) Tj ET".encode("ascii")
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
        b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        f"<< /Length {len(stream)} >>\nstream\n".encode() + stream + b"\nendstream",
    ]
    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for index, obj in enumerate(objects, start=1):
        offsets.append(len(pdf))
        pdf.extend(f"{index} 0 obj\n".encode() + obj + b"\nendobj\n")

    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode())
    pdf.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode())
    pdf.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
        f"startxref\n{xref_offset}\n%%EOF\n".encode()
    )
    return bytes(pdf)


@pytest.fixture
def api_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    engine = create_engine(
        f"sqlite+pysqlite:///{tmp_path / 'workspace.db'}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)

    def override_get_db() -> Iterator[Session]:
        with session_factory() as session:
            yield session

    monkeypatch.setattr(settings, "upload_directory", tmp_path / "uploads")
    monkeypatch.setitem(app.dependency_overrides, get_db, override_get_db)
    yield TestClient(app)
    engine.dispose()


def test_upload_list_and_delete_real_pdf(api_client: TestClient, tmp_path: Path) -> None:
    response = api_client.post(
        "/api/v1/documents",
        files={"file": ("source.pdf", build_text_pdf("Original document content alpha"), "application/pdf")},
    )

    assert response.status_code == 200
    uploaded = response.json()
    assert uploaded["name"] == "source.pdf"
    assert uploaded["status"] == "ready"
    assert uploaded["pages"] == 1
    assert api_client.get("/api/v1/documents").json() == [uploaded]

    deleted = api_client.delete(f"/api/v1/documents/{uploaded['id']}")
    assert deleted.status_code == 204
    assert api_client.get("/api/v1/documents").json() == []
    assert list((tmp_path / "uploads").glob("*.pdf")) == []


def test_chat_uses_extracted_text_and_persists_conversation(
    api_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    uploaded = api_client.post(
        "/api/v1/documents",
        files={"file": ("source.pdf", build_text_pdf("Original document content alpha"), "application/pdf")},
    ).json()
    observed_excerpts: list[tuple[str, int, str]] = []

    async def fake_answer(question, excerpts, history):
        observed_excerpts.extend(excerpts)
        assert question == "What is in this document?"
        assert history == []
        return "The PDF says original document content alpha."

    monkeypatch.setattr("app.api.v1.routes.chat.generate_answer", fake_answer)
    response = api_client.post(
        "/api/v1/chat",
        json={
            "question": "What is in this document?",
            "document_id": uploaded["id"],
        },
    )

    assert response.status_code == 200
    conversation = response.json()["conversation"]
    assert [message["role"] for message in conversation["messages"]] == ["user", "assistant"]
    assert conversation["messages"][1]["content"] == "The PDF says original document content alpha."
    assert conversation["messages"][1]["source"]["filename"] == "source.pdf"
    assert "Original document content alpha" in observed_excerpts[0][2]

    saved = api_client.get("/api/v1/chat-sessions").json()
    assert saved[0]["id"] == conversation["id"]
    assert len(saved[0]["messages"]) == 2


def test_upload_rejects_non_pdf_content(api_client: TestClient) -> None:
    response = api_client.post(
        "/api/v1/documents",
        files={"file": ("not-a-pdf.pdf", b"not a pdf", "application/pdf")},
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "invalid_pdf"


def test_chat_reports_missing_groq_key(
    api_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    uploaded = api_client.post(
        "/api/v1/documents",
        files={"file": ("source.pdf", build_text_pdf("Original document content alpha"), "application/pdf")},
    ).json()
    monkeypatch.setattr(settings, "groq_api_key", SecretStr(""))

    response = api_client.post(
        "/api/v1/chat",
        json={"question": "What is in this document?", "document_id": uploaded["id"]},
    )

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "groq_not_configured"
