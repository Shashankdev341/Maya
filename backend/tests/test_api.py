"""End-to-end API tests for PhishGuard (health, empty dashboard, real ML+SHAP analysis, DB persistence)."""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

from fastapi.testclient import TestClient


def _make_test_client() -> tuple[TestClient, Path]:
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    os.environ["DATABASE_URL"] = f"sqlite:///{Path(tmp.name).as_posix()}"

    # Reload config/db modules so test runs in isolated database
    import importlib
    from app import config, database, models, main

    importlib.reload(config)
    importlib.reload(database)
    importlib.reload(models)
    importlib.reload(main)

    return TestClient(main.app), Path(tmp.name)


def test_full_phishguard_api_flow() -> None:
    client, db_path = _make_test_client()
    try:
        with client:
            # 1. Health check
            health = client.get("/api/health")
            assert health.status_code == 200
            assert health.json()["model_loaded"] is True

            # 2. Clean empty state before any analysis
            stats0 = client.get("/api/dashboard/stats").json()
            assert stats0["total_analyzed"] == 0
            assert stats0["phishing_count"] == 0
            assert stats0["legitimate_count"] == 0
            assert stats0["suspicious_count"] == 0
            assert stats0["activity"] == []

            # 3. Sample phishing email -> real SHAP output
            phish_resp = client.post(
                "/api/analyze",
                json={
                    "subject": "Urgent Account Verification",
                    "sender": "security@paypal-alert.xyz",
                    "content": (
                        "Dear Customer,\n\nYour account will be suspended today. "
                        "Verify your account immediately using the following link.\n\n"
                        "http://example-login.com\n\nRegards,\nSecurity Team"
                    ),
                },
            )
            assert phish_resp.status_code == 200
            phish = phish_resp.json()
            assert phish["classification"] in {"PHISHING", "SUSPICIOUS"}
            assert 0.0 <= phish["model_probability"] <= 1.0
            assert 0 <= phish["risk_score"] <= 100
            assert len(phish["shap_contributions"]) == 12
            assert any(abs(c["shap_value"]) > 0 for c in phish["shap_contributions"])
            assert phish["explanation"]
            assert len(phish["recommendations"]) >= 2

            # 4. Legitimate email
            legit_resp = client.post(
                "/api/analyze",
                json={
                    "subject": "Weekly Engineering Sync Notes",
                    "sender": "riya@company.com",
                    "content": (
                        "Hi team, attached are today's sprint review notes. "
                        "Please review tickets on https://github.com/org/platform/issues before Friday. Best, Riya"
                    ),
                },
            )
            assert legit_resp.status_code == 200
            legit = legit_resp.json()
            assert legit["classification"] == "LEGITIMATE"
            assert legit["model_probability"] < phish["model_probability"]

            # 5. Dashboard stats accurately reflect stored DB records
            stats1 = client.get("/api/dashboard/stats").json()
            assert stats1["total_analyzed"] == 2
            assert stats1["legitimate_count"] == 1
            assert len(stats1["activity"]) == 1

            # 6. Search, filter & detail retrieval
            listed = client.get("/api/analyses", params={"search": "Urgent"}).json()
            assert len(listed) == 1
            detail = client.get(f"/api/analyses/{listed[0]['id']}").json()
            assert detail["subject"] == "Urgent Account Verification"
            assert len(detail["shap_contributions"]) == 12
    finally:
        if db_path.exists():
            try:
                db_path.unlink()
            except OSError:
                pass
