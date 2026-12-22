"""SQLAlchemy ORM models for stored phishing analysis records."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class AnalysisRecord(Base):
    """Persisted record of every email analysed via POST /api/analyze."""

    __tablename__ = "analysis_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    subject: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    sender: Mapped[str] = mapped_column(String(320), default="", nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)

    # Classification outcome: PHISHING | LEGITIMATE | SUSPICIOUS
    classification: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    model_probability: Mapped[float] = mapped_column(Float, nullable=False)
    risk_score: Mapped[int] = mapped_column(Integer, nullable=False)

    # Serialized JSON payloads for full audit / View Details inspection
    shap_json: Mapped[str] = mapped_column(Text, nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    recommendations_json: Mapped[str] = mapped_column(Text, nullable=False)
    detected_signals_json: Mapped[str] = mapped_column(Text, nullable=False)
    urls_json: Mapped[str] = mapped_column(Text, nullable=False)
    model_backend: Mapped[str] = mapped_column(String(120), default="", nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        index=True,
        nullable=False,
    )
