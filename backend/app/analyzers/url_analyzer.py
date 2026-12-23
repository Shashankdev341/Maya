"""PSL-aware static URL feature analyzer (strictly offline)."""

from __future__ import annotations

import ipaddress
import re
from typing import List
from urllib.parse import urlparse

import tldextract

from app.ml.features import SUSPICIOUS_TLDS, URL_SHORTENERS
from app.schemas_multimodal import EvidenceItem, ModalityResult

_EXTRACTOR = tldextract.TLDExtract(suffix_list_urls=(), cache_dir=False)
_SUSPICIOUS_TOKENS = (
    "login", "signin", "verify", "account", "secure", "update", "confirm", "password", "billing", "wallet",
)


def _is_ip_host(host: str) -> bool:
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return False


def analyze_url(url: str | None) -> ModalityResult:
    """Extract lexical and domain characteristics from a single URL without network access."""
    if not url or not url.strip():
        return ModalityResult(
            module="url_analyzer",
            status="unavailable",
            verdict="uncertain",
            available=False,
            model_version="url-heuristic-v1",
        )

    raw = url.strip()
    target = raw if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", raw) else f"http://{raw}"
    try:
        parsed = urlparse(target)
        host = (parsed.hostname or "").lower()
    except ValueError as exc:
        return ModalityResult(
            module="url_analyzer",
            status="failed",
            verdict="uncertain",
            available=False,
            error=str(exc),
            model_version="url-heuristic-v1",
        )
    ext = _EXTRACTOR(host)
    registrable_domain = f"{ext.domain}.{ext.suffix}".lower() if ext.domain and ext.suffix else host
    subdomain_count = len([p for p in ext.subdomain.split(".") if p]) if ext.subdomain else 0
    is_ip = _is_ip_host(host)
    has_punycode = "xn--" in host
    has_at = "@" in raw
    encoded_count = len(re.findall(r"%[0-9a-fA-F]{2}", raw))
    token_hits = [tok for tok in _SUSPICIOUS_TOKENS if tok in raw.lower()]
    is_https = parsed.scheme.lower() == "https"
    is_shortener = registrable_domain in URL_SHORTENERS
    tld_last = ext.suffix.split(".")[-1].lower() if ext.suffix else ""
    suspicious_tld = tld_last in SUSPICIOUS_TLDS if tld_last else False

    features = {
        "url": raw,
        "scheme": parsed.scheme.lower(),
        "hostname": host,
        "registrable_domain": registrable_domain,
        "tld": ext.suffix.lower(),
        "url_length": len(raw),
        "domain_length": len(host),
        "subdomain_count": subdomain_count,
        "is_ip_host": is_ip,
        "has_punycode": has_punycode,
        "has_at_symbol": has_at,
        "percent_encoded_count": encoded_count,
        "hyphen_count": host.count("-"),
        "is_https": is_https,
        "is_shortener": is_shortener,
        "suspicious_tld": suspicious_tld,
        "suspicious_tokens": token_hits,
    }

    evidence: List[EvidenceItem] = []
    if is_ip:
        evidence.append(
            EvidenceItem(
                feature="is_ip_host",
                observed_value=host,
                description="URL uses a literal IP address instead of a domain name.",
                modality="url",
                direction="phishing",
            )
        )
    if has_punycode:
        evidence.append(
            EvidenceItem(
                feature="has_punycode",
                observed_value=host,
                description="URL contains Punycode (IDN) encoding which may mask homographs.",
                modality="url",
                direction="phishing",
            )
        )
    if has_at:
        evidence.append(
            EvidenceItem(
                feature="has_at_symbol",
                observed_value=True,
                description="URL contains '@', which can obscure the true destination host.",
                modality="url",
                direction="phishing",
            )
        )
    if subdomain_count >= 3:
        evidence.append(
            EvidenceItem(
                feature="subdomain_count",
                observed_value=subdomain_count,
                description="URL has an unusually deep subdomain chain.",
                modality="url",
                direction="phishing",
            )
        )
    if is_shortener:
        evidence.append(
            EvidenceItem(
                feature="is_shortener",
                observed_value=registrable_domain,
                description="URL uses a link-shortening service that conceals the final destination.",
                modality="url",
                direction="neutral",
            )
        )
    if token_hits:
        evidence.append(
            EvidenceItem(
                feature="suspicious_tokens",
                observed_value=token_hits[:5],
                description="URL contains credential or account-action tokens.",
                modality="url",
                direction="neutral",
            )
        )

    return ModalityResult(
        module="url_analyzer",
        status="completed",
        verdict="uncertain",
        available=True,
        evidence=evidence,
        features=features,
        model_version="url-heuristic-v1",
    )
