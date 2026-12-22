"""Application settings and threshold configuration for PhishGuard."""

from __future__ import annotations

import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
DATA_RAW_DIR = BACKEND_DIR / "data" / "raw"
MODELS_DIR = BACKEND_DIR / "models"


def _resolve_database_url() -> str:
    """Resolve PostgreSQL URL (Vercel/standard env vars) or fall back to writable SQLite."""
    raw = (
        os.getenv("DATABASE_URL")
        or os.getenv("POSTGRES_URL_NON_POOLING")
        or os.getenv("POSTGRES_URL")
        or ""
    ).strip()

    if raw:
        # SQLAlchemy 2.x requires `postgresql+psycopg2://` rather than legacy `postgres://`.
        if raw.startswith("postgres://"):
            return raw.replace("postgres://", "postgresql+psycopg2://", 1)
        if raw.startswith("postgresql://"):
            return raw.replace("postgresql://", "postgresql+psycopg2://", 1)
        return raw

    # Vercel Functions have a read-only project directory; `/tmp` is writable per instance.
    if os.getenv("VERCEL"):
        return "sqlite:////tmp/phishguard.db"

    return f"sqlite:///{(BACKEND_DIR / 'phishguard.db').as_posix()}"


DATABASE_URL = _resolve_database_url()
IS_VERCEL_EPHEMERAL_SQLITE = bool(os.getenv("VERCEL")) and DATABASE_URL.startswith("sqlite")

THRESHOLD_SUSPICIOUS = 0.30
THRESHOLD_PHISHING = 0.70

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
    ).split(",")
    if origin.strip()
]
