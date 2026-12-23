"""Missing-modality-aware multimodal fusion orchestrator for PhishLens AI."""

from __future__ import annotations

from typing import Dict, List, Optional

from app.analyzers.email_analyzer import analyze_email
from app.analyzers.header_analyzer import analyze_headers
from app.analyzers.html_analyzer import analyze_html
from app.analyzers.screenshot_analyzer import analyze_screenshot
from app.analyzers.url_analyzer import analyze_url
from app.config import THRESHOLD_PHISHING, THRESHOLD_SUSPICIOUS
from app.fusion.consistency_engine import evaluate_consistency
from app.schemas_multimodal import EvidenceItem, ModalityResult, MultimodalAnalysisResult


def run_multimodal_analysis(
    subject: str = "",
    sender: str = "",
    content: str = "",
    headers: Optional[Dict[str, List[str]]] = None,
    url: Optional[str] = None,
    html_content: Optional[str] = None,
    screenshot_bytes: Optional[bytes] = None,
    base_email_probability: Optional[float] = None,
    base_calibration_applied: bool = False,
    ocr_text_override: Optional[str] = None,
) -> MultimodalAnalysisResult:
    """Execute independent analyzers, track availability, and fuse with consistency checks."""
    email_res = analyze_email(subject=subject, sender=sender, content=content)
    header_res = analyze_headers(headers)

    primary_url = url
    if not primary_url and email_res.available:
        urls = email_res.features.get("urls") or []
        if urls:
            first = urls[0]
            primary_url = str(first["url"]) if isinstance(first, dict) else str(first)
    url_res = analyze_url(primary_url)
    html_res = analyze_html(html_content, page_url=primary_url or "")
    shot_res = analyze_screenshot(screenshot_bytes, ocr_text_override=ocr_text_override)

    modalities: Dict[str, ModalityResult] = {
        "email": email_res,
        "header": header_res,
        "url": url_res,
        "html": html_res,
        "screenshot": shot_res,
    }
    availability = {name: mod.available for name, mod in modalities.items()}

    combined_text = f"{subject} {content}".strip()
    consistency_checks = evaluate_consistency(modalities, email_text=combined_text)

    evidence: List[EvidenceItem] = []
    for mod in modalities.values():
        evidence.extend(mod.evidence)

    for chk in consistency_checks:
        if chk.status == "inconsistent":
            evidence.append(
                EvidenceItem(
                    feature=chk.check_name,
                    observed_value=chk.observed_values,
                    description=chk.description,
                    modality="consistency",
                    direction="inconsistent",
                )
            )

    inconsistent_count = sum(1 for c in consistency_checks if c.status == "inconsistent")
    available_count = sum(1 for v in availability.values() if v)

    # Do not fabricate a calibrated probability when no trained ML model produced one.
    if base_email_probability is None and available_count == 0:
        return MultimodalAnalysisResult(
            verdict="uncertain",
            probability_phishing=None,
            calibration_applied=False,
            uncertainty_state="insufficient_evidence",
            modality_availability=availability,
            modalities=modalities,
            consistency_checks=consistency_checks,
            evidence=evidence,
            explanation="No modalities were available for analysis.",
        )

    prob = base_email_probability
    if prob is not None:
        if prob >= THRESHOLD_PHISHING:
            verdict = "phishing"
            uncertainty = "low" if available_count >= 2 else "medium"
        elif prob < THRESHOLD_SUSPICIOUS and inconsistent_count == 0:
            verdict = "legitimate"
            uncertainty = "low" if available_count >= 2 else "medium"
        else:
            verdict = "uncertain"
            uncertainty = "high"
    else:
        verdict = "phishing" if inconsistent_count >= 2 else "uncertain"
        uncertainty = "high" if inconsistent_count < 2 else "medium"

    if inconsistent_count > 0:
        explanation = (
            f"Analysis found {inconsistent_count} cross-modal inconsistency signal(s) "
            f"across {available_count} available modality(ies)."
        )
    elif prob is not None:
        explanation = (
            f"Verdict '{verdict}' based on email model probability ({prob * 100:.1f}%) "
            f"with {available_count}/5 modalities available."
        )
    else:
        explanation = f"Insufficient calibrated model evidence; {available_count}/5 modalities extracted."

    return MultimodalAnalysisResult(
        verdict=verdict,
        probability_phishing=prob,
        calibration_applied=base_calibration_applied if prob is not None else False,
        uncertainty_state=uncertainty,
        modality_availability=availability,
        modalities=modalities,
        consistency_checks=consistency_checks,
        evidence=evidence,
        explanation=explanation,
    )
