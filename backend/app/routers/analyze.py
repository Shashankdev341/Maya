"""POST /api/analyze endpoint — runs real ML + SHAP analysis and stores record in DB."""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AnalysisRecord
from app.schemas import AnalysisResponse, AnalyzeRequest

router = APIRouter(prefix="/api", tags=["analysis"])


@router.post("/analyze", response_model=AnalysisResponse)
def analyze_email(
    payload: AnalyzeRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> AnalysisResponse:
    predictor = getattr(request.app.state, "predictor", None)
    if predictor is None:
        raise HTTPException(status_code=503, detail="ML model is not loaded.")

    result = predictor.predict(
        subject=payload.subject.strip(),
        sender=payload.sender.strip(),
        content=payload.content.strip(),
    )

    record = AnalysisRecord(
        subject=payload.subject.strip() or "(No Subject)",
        sender=payload.sender.strip() or "(Unknown Sender)",
        content=payload.content.strip(),
        classification=result["classification"],
        model_probability=result["model_probability"],
        risk_score=result["risk_score"],
        shap_json=json.dumps(
            {
                "base_value": result["shap_base_value"],
                "contributions": result["shap_contributions"],
                "top_tokens": result["top_tokens"],
            }
        ),
        explanation=result["explanation"],
        recommendations_json=json.dumps(result["recommendations"]),
        detected_signals_json=json.dumps(result["detected_signals"]),
        urls_json=json.dumps(result["extracted_urls"]),
        model_backend=result["model_backend"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return AnalysisResponse(
        id=record.id,
        subject=record.subject,
        sender=record.sender,
        content=record.content,
        classification=record.classification,
        label=result["label"],
        model_probability=record.model_probability,
        risk_score=record.risk_score,
        risk_score_note=result["risk_score_note"],
        shap_base_value=result["shap_base_value"],
        shap_contributions=result["shap_contributions"],
        top_tokens=result["top_tokens"],
        explanation=record.explanation,
        recommendations=result["recommendations"],
        detected_signals=result["detected_signals"],
        extracted_urls=result["extracted_urls"],
        model_backend=record.model_backend,
        created_at=record.created_at,
    )
