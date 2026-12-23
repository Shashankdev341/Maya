"""Dashboard analytics & stored analysis records API routes."""

from __future__ import annotations

import json
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db, get_db_dialect_label
from app.models import AnalysisRecord
from app.schemas import (
    AnalysisResponse,
    AnalysisSummary,
    DailyActivityPoint,
    DashboardStatsResponse,
)

router = APIRouter(prefix="/api", tags=["dashboard"])

_LABEL_MAP = {
    "PHISHING": "PHISHING DETECTED",
    "SUSPICIOUS": "SUSPICIOUS EMAIL",
    "LEGITIMATE": "LEGITIMATE EMAIL",
}


def _record_to_response(record: AnalysisRecord) -> AnalysisResponse:
    shap_data = json.loads(record.shap_json)
    return AnalysisResponse(
        id=record.id,
        subject=record.subject,
        sender=record.sender,
        content=record.content,
        classification=record.classification,
        label=_LABEL_MAP.get(record.classification, record.classification),
        model_probability=record.model_probability,
        risk_score=record.risk_score,
        risk_score_note=(
            "Model Probability is the calibrated posterior P(Phishing | Email). "
            "Risk Score (0–100) is a separate composite severity indicator factoring in probability plus explicit threat flags."
        ),
        shap_base_value=shap_data.get("base_value"),
        shap_contributions=shap_data.get("contributions", []),
        top_tokens=shap_data.get("top_tokens", []),
        explanation=record.explanation,
        recommendations=json.loads(record.recommendations_json),
        detected_signals=json.loads(record.detected_signals_json),
        extracted_urls=json.loads(record.urls_json),
        model_backend=record.model_backend,
        created_at=record.created_at,
    )


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    request: Request,
    db: Session = Depends(get_db),
) -> DashboardStatsResponse:
    records = db.query(AnalysisRecord.classification, AnalysisRecord.created_at).all()
    total = len(records)
    phishing_count = sum(1 for r in records if r.classification == "PHISHING")
    legitimate_count = sum(1 for r in records if r.classification == "LEGITIMATE")
    suspicious_count = sum(1 for r in records if r.classification == "SUSPICIOUS")

    by_day: dict[str, dict[str, int]] = defaultdict(lambda: {"total": 0, "phishing": 0, "legitimate": 0, "suspicious": 0})
    for r in records:
        dt = r.created_at if r.created_at.tzinfo is not None else r.created_at.replace(tzinfo=timezone.utc)
        day = dt.astimezone(timezone.utc).strftime("%Y-%m-%d")
        by_day[day]["total"] += 1
        cls_key = r.classification.lower()
        if cls_key in by_day[day]:
            by_day[day][cls_key] += 1

    activity = [
        DailyActivityPoint(date=day, **counts)
        for day, counts in sorted(by_day.items())
    ]

    from app.main import ensure_initialized

    predictor = ensure_initialized(request.app)
    return DashboardStatsResponse(
        total_analyzed=total,
        phishing_count=phishing_count,
        legitimate_count=legitimate_count,
        suspicious_count=suspicious_count,
        activity=activity,
        database_backend=get_db_dialect_label(),
        model_source=predictor.source if predictor else "unloaded",
        model_backend=predictor.backend_label if predictor else "unloaded",
        model_roc_auc=(predictor.metrics.get("roc_auc") if predictor else None),
    )


@router.get("/analyses", response_model=List[AnalysisSummary])
def list_analyses(
    request: Request,
    search: Optional[str] = Query(default=None),
    classification: Optional[str] = Query(default=None),
    date_filter: Optional[str] = Query(default=None, description="all | today | 7d | 30d"),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
) -> List[AnalysisSummary]:
    from app.main import ensure_initialized

    ensure_initialized(request.app)
    query = db.query(AnalysisRecord)

    if search and search.strip():
        escaped = search.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        pattern = f"%{escaped}%"
        query = query.filter(
            or_(
                AnalysisRecord.subject.ilike(pattern, escape="\\"),
                AnalysisRecord.sender.ilike(pattern, escape="\\"),
                AnalysisRecord.content.ilike(pattern, escape="\\"),
            )
        )

    if classification:
        cls_up = classification.upper()
        if cls_up not in {"PHISHING", "LEGITIMATE", "SUSPICIOUS", "ALL"}:
            raise HTTPException(status_code=422, detail="Invalid classification filter.")
        if cls_up != "ALL":
            query = query.filter(AnalysisRecord.classification == cls_up)

    if date_filter and date_filter != "all":
        if date_filter not in {"today", "7d", "30d"}:
            raise HTTPException(status_code=422, detail="Invalid date_filter value.")
        now = datetime.now(timezone.utc)
        if date_filter == "today":
            cutoff = now.replace(hour=0, minute=0, second=0, microsecond=0)
            query = query.filter(AnalysisRecord.created_at >= cutoff)
        elif date_filter == "7d":
            query = query.filter(AnalysisRecord.created_at >= now - timedelta(days=7))
        elif date_filter == "30d":
            query = query.filter(AnalysisRecord.created_at >= now - timedelta(days=30))

    records = query.order_by(AnalysisRecord.created_at.desc(), AnalysisRecord.id.desc()).limit(limit).all()
    return [
        AnalysisSummary(
            id=r.id,
            subject=r.subject,
            sender=r.sender,
            classification=r.classification,
            model_probability=r.model_probability,
            risk_score=r.risk_score,
            created_at=r.created_at,
        )
        for r in records
    ]


@router.get("/analyses/{record_id}", response_model=AnalysisResponse)
def get_analysis_detail(record_id: int, request: Request, db: Session = Depends(get_db)) -> AnalysisResponse:
    from app.main import ensure_initialized

    ensure_initialized(request.app)
    record = db.query(AnalysisRecord).filter(AnalysisRecord.id == record_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    return _record_to_response(record)


@router.delete("/analyses/{record_id}")
def delete_analysis(record_id: int, request: Request, db: Session = Depends(get_db)) -> dict[str, str]:
    from app.main import ensure_initialized

    ensure_initialized(request.app)
    record = db.query(AnalysisRecord).filter(AnalysisRecord.id == record_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    db.delete(record)
    db.commit()
    return {"status": "deleted"}
