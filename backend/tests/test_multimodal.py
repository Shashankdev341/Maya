"""Unit and integration tests for PhishLens AI multimodal analyzers & consistency engine."""

from __future__ import annotations

from app.analyzers.email_analyzer import parse_eml_bytes
from app.analyzers.header_analyzer import analyze_headers
from app.analyzers.html_analyzer import analyze_html
from app.analyzers.screenshot_analyzer import analyze_screenshot
from app.analyzers.url_analyzer import analyze_url
from app.fusion.fusion_model import run_multimodal_analysis


def test_header_analyzer_missing_auth_is_neutral() -> None:
    res = analyze_headers({"From": ["alice@example.org"], "Subject": ["Hello"]})
    assert res.available is True
    assert res.features["spf_status"] == "missing"
    assert res.features["dkim_status"] == "missing"
    assert res.features["dmarc_status"] == "missing"
    assert all(e.direction != "phishing" for e in res.evidence)


def test_header_analyzer_reply_to_mismatch_and_auth_fail() -> None:
    res = analyze_headers(
        {
            "From": ["Security <security@paypal.com>"],
            "Reply-To": ["attacker@evil-domain.xyz"],
            "Authentication-Results": ["mx.example.com; spf=fail; dkim=pass; dmarc=fail"],
        }
    )
    assert res.features["reply_to_mismatch"] is True
    assert res.features["spf_status"] == "fail"
    assert res.features["dmarc_status"] == "fail"


def test_url_analyzer_flags_ip_and_punycode() -> None:
    ip_res = analyze_url("http://192.0.2.10/login?verify=1")
    assert ip_res.available is True
    assert ip_res.features["is_ip_host"] is True
    assert "login" in ip_res.features["suspicious_tokens"]

    puny_res = analyze_url("https://xn--pypal-4ve.com/signin")
    assert puny_res.features["has_punycode"] is True


def test_html_analyzer_detects_password_and_external_action() -> None:
    html = (
        '<html><body><form action="https://collector.bad.xyz/steal">'
        '<input type="password" name="pw"></form>'
        '<script>eval("x")</script></body></html>'
    )
    res = analyze_html(html, page_url="https://login.example.com/auth")
    assert res.available is True
    assert res.features["password_input_count"] == 1
    assert "bad.xyz" in res.features["external_form_actions"]
    assert res.features["suspicious_js_count"] == 1


def test_screenshot_analyzer_unavailable_when_empty() -> None:
    res = analyze_screenshot(None)
    assert res.available is False
    assert res.status == "unavailable"


def test_multimodal_consistency_detects_brand_and_credential_mismatch() -> None:
    res = run_multimodal_analysis(
        subject="Urgent PayPal Account Verification",
        sender="security@paypal-alert.xyz",
        content="Please verify your PayPal account immediately at http://fake-paypal.xyz/login",
        url="http://fake-paypal.xyz/login",
        html_content='<form action="http://steal.xyz"><input type="password"></form>',
        ocr_text_override="Sign in with your password",
    )
    assert res.modality_availability["email"] is True
    assert res.modality_availability["url"] is True
    assert res.modality_availability["html"] is True
    assert res.modality_availability["screenshot"] is True
    assert res.modality_availability["header"] is False
    inconsistent = [c for c in res.consistency_checks if c.status == "inconsistent"]
    assert len(inconsistent) >= 2


def test_parse_eml_bytes() -> None:
    raw = (
        b"From: billing@example.org\r\n"
        b"To: user@company.org\r\n"
        b"Subject: Invoice #42\r\n"
        b"Content-Type: text/plain; charset=utf-8\r\n\r\n"
        b"Please find the summary attached.\r\n"
    )
    parsed = parse_eml_bytes(raw)
    assert parsed["subject"] == "Invoice #42"
    assert "billing@example.org" in str(parsed["sender"])
    assert "summary" in str(parsed["body"])


def test_multimodal_extracts_embedded_email_url_and_negation() -> None:
    # Regression test: when `url` is omitted, fusion must extract the URL from email content
    res = run_multimodal_analysis(
        subject="PayPal Notice",
        sender="alerts@other-domain.xyz",
        content="No password is requested. Review details at http://fake-paypal.xyz/login",
    )
    assert res.modality_availability["url"] is True
    assert res.modalities["email"].features["credential_request_score"] == 0.0
    assert res.modalities["url"].features["registrable_domain"] == "fake-paypal.xyz"
    assert any(c.check_name == "claimed_brand_vs_destination_url" and c.status == "inconsistent" for c in res.consistency_checks)


def test_pure_numpy_treeshap_matches_shap_library() -> None:
    import numpy as np
    import shap

    from app.ml.explainer import PhishGuardPredictor
    from app.ml.treeshap import compute_exact_treeshap_gbdt

    predictor = PhishGuardPredictor()
    x = np.array([0.756, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 1.71, 0.0], dtype=float)
    ours, base_val = compute_exact_treeshap_gbdt(predictor.meta_model, x)
    ref_exp = shap.TreeExplainer(predictor.meta_model)
    ref_vals = np.asarray(ref_exp.shap_values(x.reshape(1, -1))).ravel()
    assert np.max(np.abs(ours - ref_vals)) < 1e-10
    assert np.isfinite(base_val)
