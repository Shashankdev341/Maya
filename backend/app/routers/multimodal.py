"""Multimodal analysis endpoints (.eml, URL, HTML, screenshot) and experiment reader."""

from __future__ import annotations

import csv
import math
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile
from pydantic import BaseModel, Field

from app.analyzers.email_analyzer import parse_eml_bytes
from app.analyzers.screenshot_analyzer import analyze_screenshot
from app.config import PROJECT_ROOT
from app.fusion.fusion_model import run_multimodal_analysis
from app.schemas_multimodal import MultimodalAnalysisResult

router = APIRouter(prefix="/api", tags=["multimodal"])

MAX_EML_BYTES = 5 * 1024 * 1024  # 5 MB upload cap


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

    has_any = any(
        [
            payload.subject.strip(),
            payload.sender.strip(),
            payload.content.strip(),
            (payload.url or "").strip(),
            (payload.html_content or "").strip(),
            bool(payload.headers),
        ]
    )
    if not has_any:
        raise HTTPException(status_code=422, detail="Provide at least one field to analyse.")

    base_prob: Optional[float] = None
    calibrated = False
    if payload.content.strip() or payload.subject.strip():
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
    url: Optional[str] = Form(default=None, max_length=2048),
    html_content: Optional[str] = Form(default=None, max_length=200000),
) -> MultimodalAnalysisResult:
    from app.main import ensure_initialized

    raw = await file.read(MAX_EML_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded .eml file is empty.")
    if len(raw) > MAX_EML_BYTES:
        raise HTTPException(status_code=413, detail="Uploaded .eml file exceeds the 5 MB size limit.")

    try:
        parsed = parse_eml_bytes(raw)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not parse .eml file: {exc}") from exc

    body = str(parsed["body"]).strip()[:50000]
    subject = str(parsed["subject"]).strip()[:500]
    sender = str(parsed["sender"]).strip()[:320]
    headers = parsed["headers"]
    html_in = html_content or (str(parsed["html_body"] or "")[:200000] or None)

    base_prob: Optional[float] = None
    calibrated = False
    if body or subject:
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


@router.post("/analyze/screenshot", response_model=MultimodalAnalysisResult)
async def analyze_screenshot_upload(
    request: Request,
    file: UploadFile = File(...),
    subject: str = Form(default=""),
    sender: str = Form(default=""),
    url: Optional[str] = Form(default=None),
) -> MultimodalAnalysisResult:
    from app.main import ensure_initialized

    raw = await file.read()
    shot_res = analyze_screenshot(raw)
    ocr_text = str(shot_res.features.get("ocr_text", "") or "").strip()

    base_prob: Optional[float] = None
    calibrated = False
    if ocr_text:
        predictor = ensure_initialized(request.app)
        pred = predictor.predict(subject=subject, sender=sender, content=ocr_text)
        base_prob = float(pred["model_probability"])
        calibrated = True

    return run_multimodal_analysis(
        subject=subject,
        sender=sender,
        content=ocr_text,
        url=url,
        screenshot_bytes=raw,
        ocr_text_override=ocr_text or None,
        base_email_probability=base_prob,
        base_calibration_applied=calibrated,
    )


@router.get("/experiments")
def get_experiment_results() -> Dict[str, Any]:
    """Return actual CSV experiment outputs if present; otherwise an empty list."""
    exp_dir: Path = PROJECT_ROOT / "experiments"
    csv_path = exp_dir / "domain_shift_results.csv"
    if not csv_path.exists():
        return {"available": False, "results": []}

    rows: List[Dict[str, Any]] = []
    with csv_path.open("r", encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            clean_row: Dict[str, Any] = {}
            for k, v in row.items():
                if v is None or v == "":
                    clean_row[k] = None
                else:
                    try:
                        num = float(v)
                        clean_row[k] = None if math.isnan(num) or math.isinf(num) else (int(num) if k == "n_test" else num)
                    except ValueError:
                        clean_row[k] = v
            rows.append(clean_row)
    return {"available": True, "results": rows}
