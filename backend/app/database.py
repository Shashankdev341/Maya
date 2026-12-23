"""SQLAlchemy database engine and session management (PostgreSQL / SQLite)."""

from __future__ import annotations

import os
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.config import DATABASE_URL

_connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
_pool_kwargs = (
    {"poolclass": NullPool}
    if os.getenv("VERCEL") and not DATABASE_URL.startswith("sqlite")
    else {"pool_pre_ping": True}
)

engine = create_engine(DATABASE_URL, connect_args=_connect_args, **_pool_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Base declarative class for ORM models."""


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create database tables if they do not already exist."""
    from app import models  # noqa: F401

    Base.metadata.create_all(bind=engine)


def get_db_dialect_label() -> str:
    """Return a clean label indicating the active database backend."""
    from app.config import IS_VERCEL_EPHEMERAL_SQLITE

    if "postgresql" in DATABASE_URL.lower():
        return "PostgreSQL"
    if IS_VERCEL_EPHEMERAL_SQLITE:
        return "SQLite (/tmp ephemeral — set DATABASE_URL)"
    return "SQLite (PostgreSQL-ready)"
