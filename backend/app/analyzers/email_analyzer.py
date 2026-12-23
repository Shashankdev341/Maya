"""Email parsing (.eml & pasted content) and linguistic feature analyzer."""

from __future__ import annotations

from email import policy
from email.parser import BytesParser
from typing import Dict, List, Tuple

from app.ml.features import extract_email_features
from app.schemas_multimodal import EvidenceItem, ModalityResult


def _safe_str(val: object) -> str:
    try:
        return str(val or "")
    except Exception:
        return ""


def parse_eml_bytes(raw_bytes: bytes) -> Dict[str, object]:
    """Safely parse RFC-5322 .eml bytes without executing attachments."""
    msg = BytesParser(policy=policy.default).parsebytes(raw_bytes)
    subject = _safe_str(msg.get("Subject", ""))
    sender = _safe_str(msg.get("From", ""))
    recipients = [_safe_str(v) for v in (msg.get_all("To") or [])]

    headers: Dict[str, List[str]] = {}
    for key in msg.keys():
        headers.setdefault(key.lower(), []).extend([_safe_str(v) for v in (msg.get_all(key) or [])])

    plain_parts: List[str] = []
    html_parts: List[str] = []
    attachment_names: List[str] = []

    if msg.is_multipart():
        for part in msg.walk():
            disposition = str(part.get_content_disposition() or "").lower()
            filename = part.get_filename()
            if disposition == "attachment" or filename:
                attachment_names.append(filename or "unnamed_attachment")
                continue
            ctype = part.get_content_type()
            try:
                payload = part.get_content()
            except Exception:
                continue
            if not isinstance(payload, str):
                continue
            if ctype == "text/plain":
                plain_parts.append(payload)
            elif ctype == "text/html":
                html_parts.append(payload)
    else:
        try:
            payload = msg.get_content()
            if isinstance(payload, str):
                if msg.get_content_type() == "text/html":
                    html_parts.append(payload)
                else:
                    plain_parts.append(payload)
        except Exception:
            pass

    body = "\n".join(plain_parts).strip() or "\n".join(html_parts).strip()
    return {
        "subject": subject,
        "sender": sender,
        "recipients": recipients,
        "body": body,
        "html_body": "\n".join(html_parts).strip(),
        "headers": headers,
        "attachments": attachment_names,
    }


def analyze_email(subject: str = "", sender: str = "", content: str = "") -> ModalityResult:
    """Analyze email subject, sender, and body using existing offline-safe feature extractor."""
    if not (subject.strip() or sender.strip() or content.strip()):
        return ModalityResult(
            module="email_analyzer",
            status="unavailable",
            verdict="uncertain",
            available=False,
            model_version="email-heuristic-v1",
        )

    features, meta = extract_email_features(subject, sender, content)
    evidence: List[EvidenceItem] = []

    if features.get("urgency_score", 0) > 0:
        hits = meta.get("urgency_hits", [])
        evidence.append(
            EvidenceItem(
                feature="urgency_score",
                observed_value=hits[:3] if hits else features["urgency_score"],
                description="Email contains urgency or time-pressure phrasing.",
                modality="email",
                direction="phishing",
            )
        )
    if features.get("credential_request_score", 0) > 0:
        hits = meta.get("credential_hits", [])
        evidence.append(
            EvidenceItem(
                feature="credential_request_score",
                observed_value=hits[:3] if hits else features["credential_request_score"],
                description="Email references credentials, verification, or sensitive account details.",
                modality="email",
                direction="phishing",
            )
        )
    if features.get("link_mismatch_flag", 0) > 0:
        evidence.append(
            EvidenceItem(
                feature="link_mismatch_flag",
                observed_value=True,
                description="Displayed link text conflicts with the actual destination domain.",
                modality="email",
                direction="phishing",
            )
        )

    return ModalityResult(
        module="email_analyzer",
        status="completed",
        verdict="uncertain",
        probability_phishing=None,
        calibration_applied=False,
        evidence=evidence,
        features={
            **features,
            "urls": [
                item["url"] if isinstance(item, dict) else str(item)
                for item in (meta.get("extracted_urls") or meta.get("urls") or [])
                if (isinstance(item, dict) and item.get("url")) or isinstance(item, str)
            ],
            "sender_domain": meta.get("sender_domain", ""),
        },
        available=True,
        model_version="email-features-v1",
    )
