"""Database connection settings (SQLite + SQLAlchemy)."""

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# SQLite stores everything in a single file called playlist.db
DATABASE_URL = "sqlite:///./playlist.db"

# check_same_thread=False is needed because FastAPI can use
# the database from different threads.
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    """All database models will inherit from this class."""


def get_db():
    """Give each request its own database session, then close it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
