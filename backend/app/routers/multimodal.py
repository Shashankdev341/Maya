"""Multimodal analysis endpoints (.eml, URL, HTML, screenshot) and experiment reader."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional

import pandas as pd
from fastapi import APIRouter, File, Form, Request, UploadFile
from pydantic import BaseModel, Field

from app.analyzers.email_analyzer import parse_eml_bytes
from app.config import PROJECT_ROOT
from app.fusion.fusion_model import run_multimodal_analysis
from app.schemas_multimodal import MultimodalAnalysisResult

router = APIRouter(prefix="/api", tags=["multimodal"])


class MultimodalAnalyzeRequest(BaseModel):
    subject: str = Field(default="", max_length=500)
    sender: str = Field(default="", max_length=320)
    content: str = Field(default="", max_length=50000)
    url: Optional[str] = Field(default=None, max_length=2048)
    html_content: Optional[str] = Field(default=None, max_length=200000)
    headers: Optional[Dict[str, List[str]]] = None


@router.post("/analyze/multimodal", response_model=MultimodalAnalysisResult)
def analyze_multimodal(payload: MultimodalAnalyzeRequest, request: Request) -> MultimodalAnalysisResult:
    from app.main import ensure_initialized

    base_prob: Optional[float] = None
    calibrated = False
    if payload.content.strip():
        predictor = ensure_initialized(request.app)
        pred = predictor.predict(
            subject=payload.subject.strip(),
            sender=payload.sender.strip(),
            content=payload.content.strip(),
        )
        base_prob = float(pred["model_probability"])
        calibrated = True

    return run_multimodal_analysis(
        subject=payload.subject,
        sender=payload.sender,
        content=payload.content,
        headers=payload.headers,
        url=payload.url,
        html_content=payload.html_content,
        base_email_probability=base_prob,
        base_calibration_applied=calibrated,
    )


@router.post("/analyze/eml", response_model=MultimodalAnalysisResult)
async def analyze_eml_upload(
    request: Request,
    file: UploadFile = File(...),
    url: Optional[str] = Form(default=None),
    html_content: Optional[str] = Form(default=None),
) -> MultimodalAnalysisResult:
    from app.main import ensure_initialized

    raw = await file.read()
    parsed = parse_eml_bytes(raw)
    body = str(parsed["body"])
    subject = str(parsed["subject"])
    sender = str(parsed["sender"])
    headers = parsed["headers"]
    html_in = html_content or str(parsed["html_body"] or "") or None

    base_prob: Optional[float] = None
    calibrated = False
    if body.strip():
        predictor = ensure_initialized(request.app)
        pred = predictor.predict(subject=subject, sender=sender, content=body)
        base_prob = float(pred["model_probability"])
        calibrated = True

    return run_multimodal_analysis(
        subject=subject,
        sender=sender,
        content=body,
        headers=headers,  # type: ignore[arg-type]
        url=url,
        html_content=html_in,
        base_email_probability=base_prob,
        base_calibration_applied=calibrated,
    )


@router.get("/experiments")
def get_experiment_results() -> Dict[str, Any]:
    """Return actual CSV experiment outputs if present; otherwise an empty list."""
    exp_dir: Path = PROJECT_ROOT / "experiments"
    if not exp_dir.exists():
        return {"available": False, "results": []}

    csv_path = exp_dir / "domain_shift_results.csv"
    if not csv_path.exists():
        return {"available": False, "results": []}

    df = pd.read_csv(csv_path)
    return {"available": True, "results": df.to_dict(orient="records")}
