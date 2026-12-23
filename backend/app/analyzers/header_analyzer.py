"""Email header and authentication analyzer (SPF, DKIM, DMARC, routing)."""

from __future__ import annotations

import re
from email.utils import parseaddr
from typing import Dict, List

import tldextract

from app.schemas_multimodal import EvidenceItem, ModalityResult

_EXTRACTOR = tldextract.TLDExtract(suffix_list_urls=(), cache_dir=False)
_AUTH_TOKEN_RE = re.compile(r"\b(spf|dkim|dmarc)\s*=\s*([a-z]+)", re.IGNORECASE)


def _registrable_domain(value: str) -> str:
    _, addr = parseaddr(value or "")
    host = addr.split("@")[-1].strip().lower() if "@" in addr else value.strip().lower()
    if not host:
        return ""
    ext = _EXTRACTOR(host)
    if ext.domain and ext.suffix:
        return f"{ext.domain}.{ext.suffix}".lower()
    return host


def analyze_headers(headers: Dict[str, List[str]] | None) -> ModalityResult:
    """Analyze parsed email headers cautiously.

    Missing authentication headers are treated as unavailable/neutral, never
    automatically as phishing evidence.
    """
    if not headers:
        return ModalityResult(
            module="header_analyzer",
            status="unavailable",
            verdict="uncertain",
            available=False,
            model_version="header-heuristic-v1",
        )

    lower = {k.lower(): v for k, v in headers.items()}
    from_val = (lower.get("from") or [""])[0]
    reply_to_val = (lower.get("reply-to") or [""])[0]
    return_path_val = (lower.get("return-path") or [""])[0]
    auth_headers = lower.get("authentication-results", [])
    received_headers = lower.get("received", [])

    from_domain = _registrable_domain(from_val)
    reply_to_domain = _registrable_domain(reply_to_val)
    return_path_domain = _registrable_domain(return_path_val)

    auth_results: Dict[str, str] = {"spf": "missing", "dkim": "missing", "dmarc": "missing"}
    for line in auth_headers:
        for proto, outcome in _AUTH_TOKEN_RE.findall(line):
            auth_results[proto.lower()] = outcome.lower()

    evidence: List[EvidenceItem] = []
    if from_domain and reply_to_domain and from_domain != reply_to_domain:
        evidence.append(
            EvidenceItem(
                feature="reply_to_mismatch",
                observed_value={"from": from_domain, "reply_to": reply_to_domain},
                description=f"Reply-To domain ({reply_to_domain}) differs from From domain ({from_domain}).",
                modality="header",
                direction="phishing",
            )
        )
    if from_domain and return_path_domain and from_domain != return_path_domain:
        evidence.append(
            EvidenceItem(
                feature="return_path_mismatch",
                observed_value={"from": from_domain, "return_path": return_path_domain},
                description=f"Return-Path domain ({return_path_domain}) differs from From domain ({from_domain}).",
                modality="header",
                direction="neutral",
            )
        )

    for proto in ("spf", "dkim", "dmarc"):
        outcome = auth_results[proto]
        if outcome in {"fail", "softfail", "permerror"}:
            evidence.append(
                EvidenceItem(
                    feature=f"{proto}_status",
                    observed_value=outcome,
                    description=f"Authentication-Results reported {proto.upper()}={outcome}.",
                    modality="header",
                    direction="phishing",
                )
            )
        elif outcome == "pass":
            evidence.append(
                EvidenceItem(
                    feature=f"{proto}_status",
                    observed_value=outcome,
                    description=f"Authentication-Results reported {proto.upper()}=pass (verify trusted header source).",
                    modality="header",
                    direction="legitimate",
                )
            )

    return ModalityResult(
        module="header_analyzer",
        status="completed",
        verdict="uncertain",
        available=True,
        evidence=evidence,
        features={
            "from_domain": from_domain,
            "reply_to_domain": reply_to_domain,
            "return_path_domain": return_path_domain,
            "reply_to_mismatch": bool(from_domain and reply_to_domain and from_domain != reply_to_domain),
            "return_path_mismatch": bool(from_domain and return_path_domain and from_domain != return_path_domain),
            "spf_status": auth_results["spf"],
            "dkim_status": auth_results["dkim"],
            "dmarc_status": auth_results["dmarc"],
            "hop_count": len(received_headers),
        },
        model_version="header-heuristic-v1",
    )
