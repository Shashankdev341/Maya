"""Deterministic cross-modal evidence consistency engine for PhishLens AI."""

from __future__ import annotations

from typing import Dict, List, Optional

from app.ml.features import BRAND_OFFICIAL_DOMAINS
from app.schemas_multimodal import ConsistencyCheck, ModalityResult


def _detect_claimed_brands(text: str) -> List[str]:
    low = (text or "").lower()
    if not low.strip():
        return []
    found = []
    for brand in BRAND_OFFICIAL_DOMAINS:
        if f" {brand} " in f" {low} " or f"{brand}." in low:
            found.append(brand)
    return sorted(set(found))


def evaluate_consistency(
    modalities: Dict[str, ModalityResult],
    email_text: str = "",
) -> List[ConsistencyCheck]:
    """Compare available modalities for identity and credential-collection inconsistencies."""
    checks: List[ConsistencyCheck] = []
    email_mod = modalities.get("email")
    header_mod = modalities.get("header")
    url_mod = modalities.get("url")
    html_mod = modalities.get("html")
    shot_mod = modalities.get("screenshot")

    sender_domain = ""
    if header_mod and header_mod.available:
        sender_domain = str(header_mod.features.get("from_domain", "") or "")
    elif email_mod and email_mod.available:
        sender_domain = str(email_mod.features.get("sender_domain", "") or "")

    dest_domain = ""
    if url_mod and url_mod.available:
        dest_domain = str(url_mod.features.get("registrable_domain", "") or "")

    claimed_brands = _detect_claimed_brands(email_text)

    # 1. Sender domain vs claimed brand
    if not sender_domain or not claimed_brands:
        checks.append(
            ConsistencyCheck(
                check_name="sender_vs_claimed_brand",
                status="unknown",
                description="Insufficient evidence to compare sender domain against a claimed organization.",
                involved_modalities=["email", "header"],
                observed_values={"sender_domain": sender_domain, "claimed_brands": claimed_brands},
            )
        )
    else:
        matched = any(sender_domain in BRAND_OFFICIAL_DOMAINS[b] for b in claimed_brands)
        checks.append(
            ConsistencyCheck(
                check_name="sender_vs_claimed_brand",
                status="consistent" if matched else "inconsistent",
                description=(
                    f"Sender domain ({sender_domain}) matches official domain for {', '.join(claimed_brands)}."
                    if matched
                    else f"Sender domain ({sender_domain}) does not match official domains for {', '.join(claimed_brands)}."
                ),
                involved_modalities=["email", "header"],
                observed_values={"sender_domain": sender_domain, "claimed_brands": claimed_brands},
            )
        )

    # 2. Claimed brand vs destination URL domain
    if not dest_domain or not claimed_brands:
        checks.append(
            ConsistencyCheck(
                check_name="claimed_brand_vs_destination_url",
                status="unknown",
                description="Insufficient evidence to compare destination URL against a claimed organization.",
                involved_modalities=["email", "url"],
                observed_values={"destination_domain": dest_domain, "claimed_brands": claimed_brands},
            )
        )
    else:
        matched = any(dest_domain in BRAND_OFFICIAL_DOMAINS[b] for b in claimed_brands)
        checks.append(
            ConsistencyCheck(
                check_name="claimed_brand_vs_destination_url",
                status="consistent" if matched else "inconsistent",
                description=(
                    f"Destination domain ({dest_domain}) matches official domain for {', '.join(claimed_brands)}."
                    if matched
                    else f"Destination domain ({dest_domain}) does not match official domains for {', '.join(claimed_brands)}."
                ),
                involved_modalities=["email", "url"],
                observed_values={"destination_domain": dest_domain, "claimed_brands": claimed_brands},
            )
        )

    # 3. Credential collection + identity inconsistency
    has_pw_form = bool(html_mod and html_mod.available and html_mod.features.get("password_input_count", 0) > 0)
    has_login_ui = bool(shot_mod and shot_mod.available and shot_mod.features.get("credential_ui_detected", False))
    any_inconsistent = any(c.status == "inconsistent" for c in checks)

    if not (html_mod and html_mod.available) and not (shot_mod and shot_mod.available):
        checks.append(
            ConsistencyCheck(
                check_name="credential_collection_vs_identity",
                status="unavailable",
                description="HTML and screenshot modalities are unavailable for credential-collection check.",
                involved_modalities=["html", "screenshot"],
            )
        )
    elif (has_pw_form or has_login_ui) and any_inconsistent:
        checks.append(
            ConsistencyCheck(
                check_name="credential_collection_vs_identity",
                status="inconsistent",
                description="Webpage appears to collect credentials despite domain/brand inconsistency.",
                involved_modalities=["html", "screenshot", "email", "url"],
                observed_values={"password_form": has_pw_form, "login_ui_ocr": has_login_ui},
            )
        )
    else:
        checks.append(
            ConsistencyCheck(
                check_name="credential_collection_vs_identity",
                status="consistent",
                description="No conflicting credential-collection and identity signals detected.",
                involved_modalities=["html", "screenshot"],
                observed_values={"password_form": has_pw_form, "login_ui_ocr": has_login_ui},
            )
        )

    return checks
