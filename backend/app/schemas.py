"""Pydantic request and response schemas for the PhishGuard REST API."""

from __future__ import annotations

from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

ClassificationType = Literal["PHISHING", "LEGITIMATE", "SUSPICIOUS"]


class AnalyzeRequest(BaseModel):
    subject: str = Field(default="", max_length=500)
    sender: str = Field(default="", max_length=320)
    content: str = Field(..., min_length=5, max_length=50000)

    @field_validator("content")
    @classmethod
    def content_must_not_be_blank(cls, value: str) -> str:
        stripped = value.strip()
        if len(stripped) < 5:
            raise ValueError("Email content must contain at least 5 non-whitespace characters.")
        return stripped


class ShapFeatureContribution(BaseModel):
    key: str
    feature: str
    value: float
    shap_value: float
    direction: Literal["positive", "negative"]


class ExtractedUrlInfo(BaseModel):
    url: str
    domain: str
    risk_flags: List[str]


class TopTokenSignal(BaseModel):
    token: str
    contribution: float


class AnalysisResponse(BaseModel):
    id: int
    subject: str
    sender: str
    content: str
    classification: ClassificationType
    label: str
    model_probability: float = Field(..., description="Calibrated posterior probability P(Phishing | Email) in [0, 1]")
    risk_score: int = Field(..., ge=0, le=100, description="Composite 0-100 risk score combining probability and severity signals")
    risk_score_note: str
    shap_base_value: Optional[float] = None
    shap_contributions: List[ShapFeatureContribution]
    top_tokens: List[TopTokenSignal]
    explanation: str
    recommendations: List[str]
    detected_signals: List[str]
    extracted_urls: List[ExtractedUrlInfo]
    model_backend: str
    created_at: datetime


class AnalysisSummary(BaseModel):
    id: int
    subject: str
    sender: str
    classification: ClassificationType
    model_probability: float
    risk_score: int
    created_at: datetime


class DailyActivityPoint(BaseModel):
    date: str
    total: int
    phishing: int
    legitimate: int
    suspicious: int


class DashboardStatsResponse(BaseModel):
    total_analyzed: int
    phishing_count: int
    legitimate_count: int
    suspicious_count: int
    activity: List[DailyActivityPoint]
    database_backend: str
    model_source: str
    model_backend: str
    model_roc_auc: Optional[float] = None


class HealthResponse(BaseModel):
    status: str
    database_backend: str
    model_loaded: bool
    model_backend: str
    model_source: str
