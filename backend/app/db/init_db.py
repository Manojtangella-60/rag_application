from app.db.session import check_database_connection, get_engine
from app.models import metadata


def initialize_database() -> None:
    check_database_connection()
    metadata.create_all(bind=get_engine())


if __name__ == "__main__":
    initialize_database()
    print("Database connection verified and tables created.")
