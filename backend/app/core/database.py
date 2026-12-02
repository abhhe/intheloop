from collections.abc import Generator
from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings

settings = get_settings()

connect_args = (
    {"check_same_thread": False}
    if settings.DATABASE_URL.startswith("sqlite")
    else {"connect_timeout": 5}
)

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
)

if settings.DATABASE_URL.startswith("sqlite"):
    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Declarative base for all SQLAlchemy ORM models."""


def get_db() -> Generator[Session, None, None]:
    """Yield a database session per request and ensure cleanup."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_schema_updates() -> None:
    """Safely add newly introduced columns on existing SQLite dev databases."""
    if not settings.DATABASE_URL.startswith("sqlite"):
        return
    migrations: dict[str, list[tuple[str, str]]] = {
        "projects": [
            ("difficulty", "VARCHAR(40) NOT NULL DEFAULT 'Intermediate'"),
            ("start_date", "VARCHAR(30)"),
            ("completion_date", "VARCHAR(30)"),
            ("is_public", "BOOLEAN NOT NULL DEFAULT 1"),
        ],
        "resumes": [
            ("file_name", "VARCHAR(255)"),
            ("content_type", "VARCHAR(120)"),
            ("file_size", "INTEGER NOT NULL DEFAULT 0"),
            ("storage_path", "VARCHAR(500)"),
            ("extracted_text", "TEXT"),
        ],
        "opportunities": [
            ("work_mode", "VARCHAR(40) NOT NULL DEFAULT 'Remote'"),
            ("experience_level", "VARCHAR(60) NOT NULL DEFAULT 'Student / Entry'"),
            ("required_skills", "TEXT"),
            ("responsibilities", "TEXT"),
        ],
        "opportunity_applications": [
            ("custom_company", "VARCHAR(150)"),
            ("custom_role", "VARCHAR(200)"),
            ("custom_location", "VARCHAR(120)"),
            ("external_url", "VARCHAR(500)"),
            ("applied_at", "VARCHAR(30)"),
            ("follow_up_date", "VARCHAR(30)"),
        ],
    }
    with engine.begin() as conn:
        for table, cols in migrations.items():
            existing = {
                row[1]
                for row in conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
            }
            for col_name, col_def in cols:
                if col_name not in existing:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_def}"))
