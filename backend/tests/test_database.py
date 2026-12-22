from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.session import DatabaseConfigurationError, create_database_engine
from app.models import ChatMessage, ChatSession, Document, DocumentChunk, User


def test_database_engine_requires_a_configured_url() -> None:
    try:
        create_database_engine("")
    except DatabaseConfigurationError as error:
        assert "DATABASE_URL is not configured" in str(error)
    else:
        raise AssertionError("An empty database URL must not create an engine.")


def test_postgresql_urls_use_the_installed_psycopg_driver() -> None:
    engine = create_database_engine("postgresql://user:password@localhost/documind")

    assert engine.url.drivername == "postgresql+psycopg"
    engine.dispose()


def test_all_stage_two_tables_create_in_sqlite() -> None:
    engine = create_engine("sqlite+pysqlite:///:memory:")
    Base.metadata.create_all(engine)

    table_names = set(inspect(engine).get_table_names())
    assert table_names == {
        "users",
        "documents",
        "document_chunks",
        "chat_sessions",
        "chat_messages",
    }


def test_user_document_and_chat_records_persist() -> None:
    engine = create_engine("sqlite+pysqlite:///:memory:")
    Base.metadata.create_all(engine)

    with Session(engine) as session:
        user = User(email="student@example.com", display_name="Student")
        document = Document(
            user=user,
            filename="lesson.pdf",
            storage_path="uploads/lesson.pdf",
            file_size_bytes=1024,
        )
        document.chunks.append(
            DocumentChunk(chunk_index=0, page_number=1, content="Lesson text.")
        )
        conversation = ChatSession(user=user, title="Lesson questions")
        message = ChatMessage(
            session=conversation,
            role="assistant",
            content="A sample saved answer.",
            sources=[{"filename": "lesson.pdf", "page": 2}],
        )
        session.add_all([user, document, conversation, message])
        session.commit()

        assert session.get(User, user.id).email == "student@example.com"
        assert session.get(Document, document.id).filename == "lesson.pdf"
        assert session.get(Document, document.id).chunks[0].content == "Lesson text."
        saved_session = session.get(ChatSession, conversation.id)
        assert saved_session.title == "Lesson questions"
        assert saved_session.messages[0].sources == [{"filename": "lesson.pdf", "page": 2}]
