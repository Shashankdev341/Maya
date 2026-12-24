"""Safe offline screenshot/OCR analyzer (supports EasyOCR or pytesseract if installed)."""

from __future__ import annotations

import io
import re
from typing import List

from app.schemas_multimodal import EvidenceItem, ModalityResult

_CREDENTIAL_UI_RE = re.compile(
    r"\b(sign\s*in|log\s*in|password|verify\s+your\s+account|two[- ]factor|otp|passcode)\b",
    re.IGNORECASE,
)


def _extract_ocr_text(image_bytes: bytes) -> tuple[str, str]:
    """Attempt offline OCR using EasyOCR, then pytesseract+Pillow if available."""
    try:
        import easyocr  # type: ignore

        reader = easyocr.Reader(["en"], gpu=False, verbose=False)
        results = reader.readtext(image_bytes, detail=0)
        return " ".join(str(x) for x in results).strip(), "easyocr"
    except ImportError:
        pass

    try:
        import pytesseract  # type: ignore
        from PIL import Image  # type: ignore

        img = Image.open(io.BytesIO(image_bytes))
        return pytesseract.image_to_string(img).strip(), "pytesseract"
    except ImportError:
        return "", "unavailable"


def analyze_screenshot(image_bytes: bytes | None, ocr_text_override: str | None = None) -> ModalityResult:
    """Analyze a screenshot associated with the evaluated email or URL.

    Falls back gracefully with ``status='unavailable'`` if no image is supplied
    or ``status='partial'`` when OCR dependencies are not installed.
    """
    if not image_bytes and not ocr_text_override:
        return ModalityResult(
            module="screenshot_analyzer",
            status="unavailable",
            verdict="uncertain",
            available=False,
            model_version="screenshot-ocr-v1",
        )

    ocr_text = (ocr_text_override or "").strip()
    ocr_engine = "provided_text" if ocr_text else "none"

    if not ocr_text and image_bytes:
        try:
            ocr_text, ocr_engine = _extract_ocr_text(image_bytes)
        except Exception as exc:
            return ModalityResult(
                module="screenshot_analyzer",
                status="failed",
                verdict="uncertain",
                available=False,
                error=str(exc),
                model_version="screenshot-ocr-v1",
            )

        if ocr_engine == "unavailable":
            return ModalityResult(
                module="screenshot_analyzer",
                status="partial",
                verdict="uncertain",
                available=True,
                features={
                    "image_size_bytes": len(image_bytes),
                    "ocr_engine": "unavailable",
                    "ocr_text": "",
                    "credential_ui_detected": False,
                },
                evidence=[
                    EvidenceItem(
                        feature="ocr_engine",
                        observed_value="unavailable",
                        description=(
                            "Screenshot received, but no local OCR engine is installed. "
                            "Install easyocr or pytesseract + pillow to extract text from screenshots."
                        ),
                        modality="screenshot",
                        direction="neutral",
                    )
                ],
                model_version="screenshot-ocr-v1",
            )

    hits: List[str] = sorted({m.group(0).lower() for m in _CREDENTIAL_UI_RE.finditer(ocr_text)})
    evidence: List[EvidenceItem] = []
    if hits:
        evidence.append(
            EvidenceItem(
                feature="credential_ui_detected",
                observed_value=hits,
                description="OCR detected login or credential-collection text in the screenshot.",
                modality="screenshot",
                direction="neutral",
            )
        )

    return ModalityResult(
        module="screenshot_analyzer",
        status="completed",
        verdict="uncertain",
        available=True,
        evidence=evidence,
        features={
            "image_size_bytes": len(image_bytes) if image_bytes else 0,
            "ocr_engine": ocr_engine,
            "ocr_text": ocr_text[:2000],
            "credential_ui_detected": bool(hits),
            "credential_ui_hits": hits,
        },
        model_version="screenshot-ocr-v1",
    )
