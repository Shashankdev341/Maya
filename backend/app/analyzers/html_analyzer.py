"""Static HTML/DOM analyzer using Python stdlib HTMLParser (never executes JS)."""

from __future__ import annotations

import re
from html.parser import HTMLParser
from typing import List, Set
from urllib.parse import urlparse

import tldextract

from app.schemas_multimodal import EvidenceItem, ModalityResult

_EXTRACTOR = tldextract.TLDExtract(suffix_list_urls=(), cache_dir=False)
_SUSPICIOUS_JS_PATTERNS = (
    r"\beval\s*\(",
    r"\bdocument\.write\s*\(",
    r"\batob\s*\(",
    r"\bwindow\.location\s*=",
    r"\bfromCharCode\s*\(",
)


def _reg_domain(url_or_host: str) -> str:
    if not url_or_host:
        return ""
    target = url_or_host if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", url_or_host) else f"http://{url_or_host}"
    try:
        parsed = urlparse(target)
    except ValueError:
        return ""
    host = (parsed.hostname or "").lower()
    if not host:
        return ""
    ext = _EXTRACTOR(host)
    return f"{ext.domain}.{ext.suffix}".lower() if ext.domain and ext.suffix else host


class _DomInspector(HTMLParser):
    def __init__(self, page_domain: str) -> None:
        super().__init__(convert_charrefs=True)
        self.page_domain = page_domain
        self.form_count = 0
        self.password_input_count = 0
        self.external_form_actions: List[str] = []
        self.external_resource_domains: Set[str] = set()
        self.hidden_element_count = 0
        self.script_chunks: List[str] = []
        self._in_script = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        style = attr_map.get("style", "").lower()
        if "display:none" in style.replace(" ", "") or "visibility:hidden" in style.replace(" ", ""):
            self.hidden_element_count += 1
        if t == "input":
            itype = attr_map.get("type", "").lower()
            if itype == "password":
                self.password_input_count += 1
            elif itype == "hidden":
                self.hidden_element_count += 1
        elif t == "form":
            self.form_count += 1
            action = attr_map.get("action", "").strip()
            if action.startswith(("http://", "https://")):
                dom = _reg_domain(action)
                if dom and self.page_domain and dom != self.page_domain:
                    self.external_form_actions.append(dom)
        elif t in {"script", "img", "link", "iframe"}:
            ref = attr_map.get("src") or attr_map.get("href") or ""
            if ref.startswith(("http://", "https://")):
                dom = _reg_domain(ref)
                if dom and self.page_domain and dom != self.page_domain:
                    self.external_resource_domains.add(dom)
            if t == "script":
                self._in_script = True

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "script":
            self._in_script = False

    def handle_data(self, data: str) -> None:
        if self._in_script:
            self.script_chunks.append(data)


def analyze_html(html_content: str | None, page_url: str = "") -> ModalityResult:
    """Statically inspect webpage HTML for credential forms and external destinations."""
    if not html_content or not html_content.strip():
        return ModalityResult(
            module="html_analyzer",
            status="unavailable",
            verdict="uncertain",
            available=False,
            model_version="html-static-v1",
        )

    page_domain = _reg_domain(page_url)
    inspector = _DomInspector(page_domain=page_domain)
    try:
        inspector.feed(html_content)
    except Exception as exc:
        return ModalityResult(
            module="html_analyzer",
            status="failed",
            verdict="uncertain",
            available=False,
            error=str(exc),
            model_version="html-static-v1",
        )

    js_blob = "\n".join(inspector.script_chunks)
    js_hits = [pat for pat in _SUSPICIOUS_JS_PATTERNS if re.search(pat, js_blob, re.IGNORECASE)]

    evidence: List[EvidenceItem] = []
    if inspector.password_input_count > 0:
        evidence.append(
            EvidenceItem(
                feature="password_input_count",
                observed_value=inspector.password_input_count,
                description="Page HTML contains one or more password input fields.",
                modality="html",
                direction="neutral",
            )
        )
    if inspector.external_form_actions:
        evidence.append(
            EvidenceItem(
                feature="external_form_actions",
                observed_value=sorted(set(inspector.external_form_actions)),
                description="Form submits data to a domain different from the page domain.",
                modality="html",
                direction="phishing",
            )
        )
    if js_hits:
        evidence.append(
            EvidenceItem(
                feature="suspicious_js_patterns",
                observed_value=len(js_hits),
                description="Inline scripts contain obfuscation or dynamic redirect patterns.",
                modality="html",
                direction="phishing",
            )
        )

    return ModalityResult(
        module="html_analyzer",
        status="completed",
        verdict="uncertain",
        available=True,
        evidence=evidence,
        features={
            "page_domain": page_domain,
            "form_count": inspector.form_count,
            "password_input_count": inspector.password_input_count,
            "external_form_actions": sorted(set(inspector.external_form_actions)),
            "external_resource_count": len(inspector.external_resource_domains),
            "hidden_element_count": inspector.hidden_element_count,
            "suspicious_js_count": len(js_hits),
        },
        model_version="html-static-v1",
    )
