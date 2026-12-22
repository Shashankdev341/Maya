"""Standardized multimodal data contracts for PhishLens AI.

Every analyzer emits a validated ``ModalityResult`` so parsing, feature
extraction, consistency checking, fusion, calibration, and presentation remain
decoupled and explicitly track modality availability.
"""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field

AnalysisStatus = Literal["completed", "partial", "unavailable", "failed"]
VerdictType = Literal["phishing", "legitimate", "uncertain"]
EvidenceDirection = Literal["phishing", "legitimate", "neutral", "inconsistent"]


class EvidenceItem(BaseModel):
    """Single piece of extracted evidence supporting a prediction or rule."""

    feature: str
    observed_value: Any
    description: str
    modality: str
    direction: EvidenceDirection = "neutral"


class ModalityResult(BaseModel):
    """Unified output contract returned by every PhishLens AI analyzer."""

    module: str
    status: AnalysisStatus
    verdict: VerdictType = "uncertain"
    probability_phishing: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    calibration_applied: bool = False
    evidence: List[EvidenceItem] = Field(default_factory=list)
    features: Dict[str, Any] = Field(default_factory=dict)
    available: bool = True
    model_version: str = "heuristic-v1"
    error: Optional[str] = None


class ConsistencyCheck(BaseModel):
    """Result of a single deterministic cross-modal evidence consistency check."""

    check_name: str
    status: Literal["consistent", "inconsistent", "unknown", "unavailable"]
    description: str
    involved_modalities: List[str] = Field(default_factory=list)
    observed_values: Dict[str, Any] = Field(default_factory=dict)


class MultimodalAnalysisResult(BaseModel):
    """Aggregated multimodal prediction with explicit missing-modality tracking."""

    verdict: VerdictType
    probability_phishing: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    calibration_applied: bool = False
    uncertainty_state: Literal["low", "medium", "high", "insufficient_evidence"] = "medium"
    modality_availability: Dict[str, bool] = Field(default_factory=dict)
    modalities: Dict[str, ModalityResult] = Field(default_factory=dict)
    consistency_checks: List[ConsistencyCheck] = Field(default_factory=list)
    evidence: List[EvidenceItem] = Field(default_factory=list)
    explanation: str = ""
    model_version: str = "phishlens-multimodal-v1"
