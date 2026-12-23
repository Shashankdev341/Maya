"""Offline-safe email, header, and URL feature extraction for PhishGuard.

Strictly static analysis: never performs DNS resolutions or HTTP requests to submitted URLs.
"""

from __future__ import annotations

import html
import ipaddress
import math
import re
from collections import Counter
from html.parser import HTMLParser
from typing import Dict, List, Tuple
from urllib.parse import urlparse

import tldextract

_EXTRACTOR = tldextract.TLDExtract(suffix_list_urls=(), cache_dir=False)

SUSPICIOUS_TLDS = {
    "xyz", "top", "zip", "click", "tk", "ml", "ga", "cf", "gq",
    "work", "support", "buzz", "rest", "cfd", "sbs", "shop", "online",
    "site", "live", "monster", "icu", "cam", "quest", "link", "club",
    "loan", "racing", "win", "bid", "stream", "download", "vip", "cc", "info",
}

URL_SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "rb.gy", "is.gd", "ow.ly",
    "cutt.ly", "shorturl.at", "goo.gl", "tiny.cc", "buff.ly", "rebrand.ly",
}

FREE_MAIL_DOMAINS = {
    "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "aol.com",
    "mail.com", "protonmail.com", "yandex.com", "gmx.com", "zoho.com",
}

BRAND_OFFICIAL_DOMAINS: Dict[str, set[str]] = {
    "paypal": {"paypal.com", "paypal.me"},
    "google": {"google.com", "google.co.in", "gmail.com"},
    "microsoft": {"microsoft.com", "live.com", "outlook.com", "office.com", "microsoftonline.com"},
    "apple": {"apple.com", "icloud.com"},
    "amazon": {"amazon.com", "amazon.in", "amazon.co.uk"},
    "netflix": {"netflix.com"},
    "meta": {"facebook.com", "instagram.com", "whatsapp.com", "meta.com"},
    "facebook": {"facebook.com"},
    "instagram": {"instagram.com"},
    "linkedin": {"linkedin.com"},
    "github": {"github.com"},
    "dropbox": {"dropbox.com"},
    "dhl": {"dhl.com"},
    "fedex": {"fedex.com"},
    "chase": {"chase.com"},
    "citibank": {"citi.com", "citibank.com"},
    "hdfc": {"hdfcbank.com"},
    "hdfcbank": {"hdfcbank.com"},
    "icici": {"icicibank.com"},
    "sbi": {"onlinesbi.sbi", "sbi.co.in"},
    "coinbase": {"coinbase.com"},
    "binance": {"binance.com"},
    "stripe": {"stripe.com"},
}

URGENCY_PATTERNS = [
    r"\burgent\b",
    r"\bimmediately\b",
    r"\bact now\b",
    r"\baction required\b",
    r"\btoday\b(?!['’]s)",
    r"\bwithin\s+\d+\s*(?:hours?|hrs?|minutes?|days?)\b",
    r"\bfinal notice\b",
    r"\blast warning\b",
    r"\bexpires?\s+(?:today|soon|in\s+\d+)\b",
    r"\blimited time\b",
    r"\bsuspended\b",
    r"\bwill be\s+(?:suspended|locked|closed|terminated|deactivated)\b",
    r"\bright away\b",
    r"\bavoid suspension\b",
    r"\bdo not ignore\b",
]

CREDENTIAL_PATTERNS = [
    r"\bpassword\b",
    r"\bpasscode\b",
    r"\botp\b",
    r"\bone[- ]time\s+(?:password|code|pin)\b",
    r"\bpin\b",
    r"\bcvv\b",
    r"\bssn\b",
    r"\bsocial security\b",
    r"\bbank\s+account\b",
    r"\brouting number\b",
    r"\bcredit card\b",
    r"\bcard number\b",
    r"\bverify\s+(?:your\s+)?(?:account|identity|email|login|details|billing)\b",
    r"\bconfirm\s+(?:your\s+)?(?:account|identity|credentials|password|payment)\b",
    r"\bupdate\s+(?:your\s+)?(?:billing|payment|bank|security|kyc)\b",
    r"\bseed phrase\b",
    r"\bkyc\b",
    r"\blogin\s+credentials\b",
]

SUSPICIOUS_KEYWORD_PATTERNS = [
    r"\bunauthorized\b",
    r"\bsuspicious activity\b",
    r"\bsecurity alert\b",
    r"\bclick here\b",
    r"\baccount\s+verification\b",
    r"\breset\s+(?:your\s+)?password\b",
    r"\bclaim\s+(?:your\s+)?(?:prize|reward|refund|bonus)\b",
    r"\blottery\b",
    r"\bwinner\b",
    r"\bcongratulations\b",
    r"\binheritance\b",
    r"\btax refund\b",
    r"\bwire transfer\b",
    r"\bgift card\b",
    r"\bblocked\b",
    r"\bfrozen\b",
    r"\bcompromised\b",
    r"\bdeactivated\b",
]

THREAT_REWARD_PATTERNS = [
    r"\bpermanent(?:ly)?\s+(?:suspended|closed|locked|deleted)\b",
    r"\blegal action\b",
    r"\blawsuit\b",
    r"\bpenalty\b",
    r"\byou\s+(?:have\s+)?won\b",
    r"\bfree\s+gift\b",
    r"\b[\$€£₹]\s*\d[\d,\.]*\b",
    r"\brefund\s+pending\b",
]

GENERIC_GREETING_PATTERNS = [
    r"\bdear\s+customer\b",
    r"\bdear\s+user\b",
    r"\bdear\s+valued\s+(?:customer|member|user)\b",
    r"\bdear\s+account\s+holder\b",
    r"\bdear\s+member\b",
    r"\bdear\s+client\b",
    r"\bhello\s+dear\b",
]

URL_SUSPICIOUS_KEYWORDS = (
    "login", "log-in", "signin", "sign-in", "verify", "verification",
    "secure", "security", "update", "account", "bank", "otp", "password",
    "wallet", "confirm", "billing", "unlock", "reset", "webscr", "auth",
    "kyc", "claim", "refund", "example-login",
)

# Exact ordered features consumed by the Hybrid Meta-Classifier and TreeSHAP.
META_FEATURE_NAMES: List[str] = [
    "nlp_text_probability",
    "urgency_score",
    "suspicious_url_score",
    "credential_request_score",
    "sender_reputation_risk",
    "suspicious_keyword_score",
    "link_mismatch_flag",
    "threat_lure_score",
    "generic_greeting_flag",
    "obfuscated_url_flag",
    "formatting_intensity",
    "url_count",
]

FEATURE_DISPLAY_NAMES: Dict[str, str] = {
    "nlp_text_probability": "NLP Text Pattern",
    "urgency_score": "Urgent Language",
    "suspicious_url_score": "Suspicious URL",
    "credential_request_score": "Credential Request",
    "sender_reputation_risk": "Sender Reputation",
    "suspicious_keyword_score": "Suspicious Keywords",
    "link_mismatch_flag": "Link Text Mismatch",
    "threat_lure_score": "Threat / Lure Tone",
    "generic_greeting_flag": "Impersonal Greeting",
    "obfuscated_url_flag": "IP / Shortened URL",
    "formatting_intensity": "Urgent Formatting",
    "url_count": "Embedded Link Count",
}

_URL_REGEX = re.compile(
    r"(?:https?://[^\s<>\"'\)\]]+|www\.[^\s<>\"'\)\]]+|\b[a-zA-Z0-9-]+\.(?:com|org|net|edu|gov|io|co|in|xyz|top|zip|click|tk|ml|ga|cf|gq|info|shop|online|site|support|link|live|cfd|sbs|biz)(?:/[^\s<>\"'\)\]]*)?)",
    re.IGNORECASE,
)
_EMAIL_DOMAIN_REGEX = re.compile(r"@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})")


class _AnchorParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.anchors: List[Tuple[str, str]] = []
        self._href: str | None = None
        self._parts: List[str] = []

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, str | None]]) -> None:
        if tag.lower() == "a":
            amap = {k.lower(): (v or "") for k, v in attrs}
            self._href = amap.get("href", "").strip()
            self._parts = []

    def handle_data(self, data: str) -> None:
        if self._href is not None:
            self._parts.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "a" and self._href is not None:
            self.anchors.append((self._href, " ".join("".join(self._parts).split())))
            self._href = None
            self._parts = []


def strip_html(raw: str) -> str:
    if not raw:
        return ""
    cleaned = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw, flags=re.IGNORECASE | re.DOTALL)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    return re.sub(r"\s+", " ", html.unescape(cleaned)).strip()


def _normalize_url(raw_url: str) -> str:
    u = (raw_url or "").strip(".,;)>]\"' ")
    if not u:
        return ""
    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", u):
        u = "http://" + u
    return u


def _is_ip_host(hostname: str) -> bool:
    if not hostname:
        return False
    host = hostname.strip("[]")
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return bool(re.fullmatch(r"0x[0-9a-fA-F]+|\d{8,10}", host))


def _registrable_domain(raw_url_or_domain: str) -> str:
    u = _normalize_url(raw_url_or_domain)
    if not u:
        return ""
    try:
        host = (urlparse(u).hostname or "").lower().strip(".")
    except ValueError:
        return ""
    if not host or _is_ip_host(host):
        return host
    ext = _EXTRACTOR(host)
    return f"{ext.domain}.{ext.suffix}".lower() if (ext.domain and ext.suffix) else host


def _shannon_entropy(text: str) -> float:
    if not text:
        return 0.0
    counts = Counter(text)
    n = len(text)
    return -sum((c / n) * math.log2(c / n) for c in counts.values())


def _extract_matches(text: str, patterns: List[str], skip_negated: bool = False) -> List[str]:
    hits: List[str] = []
    for pat in patterns:
        for m in re.finditer(pat, text, flags=re.IGNORECASE):
            if skip_negated:
                prefix = text[max(0, m.start() - 28):m.start()].lower()
                if re.search(r"\b(?:no|never|not|don't|do not|without)\b[^.!?\n]{0,20}$", prefix):
                    continue
            token = m.group(0).strip().lower()
            if token not in hits:
                hits.append(token)
    return hits


def analyze_single_url(raw_url: str) -> Tuple[float, Dict[str, object]]:
    """Score one URL strictly offline (0..10 scale) and collect readable risk flags."""
    url = _normalize_url(raw_url)
    try:
        parsed = urlparse(url)
    except ValueError:
        return 3.5, {
            "url": url,
            "domain": "",
            "is_obfuscated": True,
            "risk_flags": ["Malformed URL syntax (possible obfuscation)"],
        }
    host = (parsed.hostname or "").lower().strip(".")
    path_query = f"{parsed.path or ''}?{parsed.query or ''}".lower()
    scheme = (parsed.scheme or "").lower()
    ext = _EXTRACTOR(host) if host and not _is_ip_host(host) else None
    subdomain = ext.subdomain if ext else ""
    dom_label = ext.domain if ext else host
    tld = ext.suffix.split(".")[-1].lower() if (ext and ext.suffix) else ""
    reg_dom = f"{ext.domain}.{ext.suffix}".lower() if (ext and ext.domain and ext.suffix) else host

    score = 0.0
    flags: List[str] = []

    if scheme != "https":
        score += 1.6
        flags.append("Unencrypted HTTP")
    if _is_ip_host(host):
        score += 3.8
        flags.append("Raw IP Address")
    if "@" in url:
        score += 3.0
        flags.append("'@' Obfuscation")
    if "xn--" in host or any(ord(c) > 127 for c in host):
        score += 3.2
        flags.append("Punycode / Homograph")
    if tld in SUSPICIOUS_TLDS:
        score += 2.6
        flags.append(f"High-risk TLD (.{tld})")
    if reg_dom in URL_SHORTENERS:
        score += 2.4
        flags.append("URL Shortener")

    sub_parts = [p for p in subdomain.split(".") if p and p != "www"]
    if len(sub_parts) >= 2:
        score += min(2.0, 0.8 * len(sub_parts))
        flags.append(f"Deep Subdomain ({len(sub_parts)} levels)")

    if "-" in dom_label:
        score += 1.1
        flags.append("Hyphenated Domain")

    matched_brands = []
    for brand, official in BRAND_OFFICIAL_DOMAINS.items():
        if reg_dom in official:
            continue
        pat = rf"(?<![a-z0-9]){re.escape(brand)}(?![a-z0-9])"
        if re.search(pat, subdomain.lower()) or brand in dom_label.lower() or (re.search(pat, path_query) and any(k in path_query for k in ("login", "verify", "secure", "signin", "auth"))):
            matched_brands.append(brand)
    if matched_brands:
        score += 3.6
        flags.append(f"Brand Impersonation ({', '.join(sorted(set(matched_brands)))})")

    kw_hits = [k for k in URL_SUSPICIOUS_KEYWORDS if k in f"{host}{path_query}".lower()]
    if kw_hits:
        score += min(2.6, 0.9 * len(kw_hits))
        flags.append(f"Action Keywords ({', '.join(kw_hits[:3])})")

    if _shannon_entropy(host) >= 3.6:
        score += 1.1
        flags.append("High Host Randomness")

    if len(url) >= 75:
        score += 0.9
        flags.append("Long URL")

    return min(10.0, round(score, 2)), {
        "url": url,
        "domain": reg_dom,
        "is_obfuscated": _is_ip_host(host) or (reg_dom in URL_SHORTENERS) or ("@" in url),
        "risk_flags": flags if flags else ["Standard HTTPS structure"],
    }


def extract_urls_and_mismatches(subject: str, content: str) -> Tuple[List[str], List[Dict[str, str]]]:
    combined = f"{subject or ''}\n{content or ''}"
    urls: List[str] = []
    mismatches: List[Dict[str, str]] = []

    if "<a" in combined.lower():
        parser = _AnchorParser()
        try:
            parser.feed(combined)
            for href, text in parser.anchors:
                if href.lower().startswith(("http://", "https://", "www.")):
                    clean_href = href.strip(".,;)>]\"'")
                    urls.append(clean_href)
                    vis_matches = _URL_REGEX.findall(text or "")
                    href_dom = _registrable_domain(clean_href)
                    for vm in vis_matches:
                        vis_dom = _registrable_domain(vm)
                        if href_dom and vis_dom and href_dom != vis_dom:
                            mismatches.append(
                                {"display_domain": vis_dom, "actual_domain": href_dom, "actual_href": clean_href}
                            )
                            break
        except Exception:
            pass

    plain = strip_html(combined)
    plain_no_email = re.sub(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", " ", plain)
    for m in _URL_REGEX.findall(plain_no_email):
        u = m.strip(".,;)>]\"'")
        if u:
            urls.append(u)

    deduped: List[str] = []
    seen = set()
    for u in urls:
        key = u.lower().rstrip("/")
        if key not in seen:
            seen.add(key)
            deduped.append(u)
    return deduped, mismatches


def extract_email_features(subject: str = "", sender: str = "", content: str = "") -> Tuple[Dict[str, float], Dict[str, object]]:
    """Extract interpretable domain features + evidence metadata for SHAP & explanations."""
    plain_subject = strip_html(subject or "")
    plain_body = strip_html(content or "")
    plain_text = f"{plain_subject}\n{plain_body}".strip()

    urgency_hits = _extract_matches(plain_text, URGENCY_PATTERNS)
    cred_hits = _extract_matches(plain_text, CREDENTIAL_PATTERNS, skip_negated=True)
    kw_hits = _extract_matches(plain_text, SUSPICIOUS_KEYWORD_PATTERNS)
    threat_hits = _extract_matches(plain_text, THREAT_REWARD_PATTERNS)
    greet_hits = _extract_matches(plain_text, GENERIC_GREETING_PATTERNS)

    urls, mismatches = extract_urls_and_mismatches(subject, content)
    url_infos = []
    max_url_score = 0.0
    obfuscated_flag = 0.0
    for u in urls:
        u_score, u_info = analyze_single_url(u)
        max_url_score = max(max_url_score, u_score)
        if u_info["is_obfuscated"]:
            obfuscated_flag = 1.0
        url_infos.append({"url": u_info["url"], "domain": u_info["domain"], "risk_flags": u_info["risk_flags"], "score": u_score})

    # Sender reputation risk (0..5 scale)
    sender_risk = 0.0
    sender_dom = ""
    sender_reasons: List[str] = []
    if sender:
        m = _EMAIL_DOMAIN_REGEX.search(sender)
        if m:
            sender_dom = _registrable_domain(m.group(1))
            tld = sender_dom.split(".")[-1].lower() if "." in sender_dom else ""
            if tld in SUSPICIOUS_TLDS:
                sender_risk += 3.2
                sender_reasons.append(f"High-risk sender TLD (.{tld})")
            if "-" in sender_dom.split(".")[0]:
                sender_risk += 1.0
                sender_reasons.append("Hyphenated sender domain")
            # Check if sender impersonates a known brand on an unofficial domain
            for brand, official in BRAND_OFFICIAL_DOMAINS.items():
                if brand in sender_dom and sender_dom not in official:
                    sender_risk += 3.5
                    sender_reasons.append(f"Sender references '{brand}' on unofficial domain")
                    break
            # Free mail claiming to be a security/bank/billing team
            local_part = sender.split("@")[0].lower()
            if sender_dom in FREE_MAIL_DOMAINS and any(w in local_part for w in ("security", "bank", "support", "verify", "admin", "paypal", "billing")):
                sender_risk += 2.2
                sender_reasons.append("Free email provider used for official/security identity")
    sender_risk = min(5.0, sender_risk)

    alpha = [c for c in plain_text if c.isalpha()]
    caps_ratio = sum(1 for c in alpha if c.isupper()) / max(len(alpha), 1)
    exclamations = plain_text.count("!")
    formatting_intensity = min(5.0, caps_ratio * 8.0 + min(exclamations, 5) * 0.5)

    features: Dict[str, float] = {
        "urgency_score": min(5.0, float(len(urgency_hits))),
        "suspicious_url_score": round(max_url_score, 2),
        "credential_request_score": min(5.0, float(len(cred_hits))),
        "sender_reputation_risk": round(sender_risk, 2),
        "suspicious_keyword_score": min(5.0, float(len(kw_hits))),
        "link_mismatch_flag": 1.0 if mismatches else 0.0,
        "threat_lure_score": min(5.0, float(len(threat_hits))),
        "generic_greeting_flag": 1.0 if greet_hits else 0.0,
        "obfuscated_url_flag": obfuscated_flag,
        "formatting_intensity": round(formatting_intensity, 2),
        "url_count": float(len(urls)),
    }

    is_trusted_institutional = bool(
        sender_dom
        and re.search(r"\.(?:edu|ac\.[a-z]{2}|gov|gov\.[a-z]{2}|nic\.in)$", sender_dom)
        and sender_risk == 0.0
    )

    metadata: Dict[str, object] = {
        "plain_text": plain_text,
        "urgency_hits": urgency_hits,
        "credential_hits": cred_hits,
        "keyword_hits": kw_hits,
        "threat_hits": threat_hits,
        "greeting_hits": greet_hits,
        "sender_domain": sender_dom,
        "sender_reasons": sender_reasons,
        "is_trusted_institutional": is_trusted_institutional,
        "href_mismatches": mismatches,
        "extracted_urls": url_infos,
    }
    return features, metadata
