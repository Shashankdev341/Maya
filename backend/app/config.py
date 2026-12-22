"""Application settings and threshold configuration for PhishGuard."""

from __future__ import annotations

import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
DATA_RAW_DIR = BACKEND_DIR / "data" / "raw"
MODELS_DIR = BACKEND_DIR / "models"

# Supports PostgreSQL directly via DATABASE_URL=postgresql+psycopg2://user:pass@host:5432/phishguard
# Falls back to local SQLite file when PostgreSQL is not configured or unavailable.
DEFAULT_SQLITE_URL = f"sqlite:///{(BACKEND_DIR / 'phishguard.db').as_posix()}"
DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_SQLITE_URL)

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
