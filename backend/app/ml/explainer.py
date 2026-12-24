"""Real-time inference, exact TreeSHAP attribution, risk scoring & explanation builder."""

from __future__ import annotations

import json
import os
import warnings
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np

from app.config import MODELS_DIR, THRESHOLD_PHISHING, THRESHOLD_SUSPICIOUS
from app.ml.features import (
    FEATURE_DISPLAY_NAMES,
    META_FEATURE_NAMES,
    extract_email_features,
)
from app.ml.treeshap import compute_exact_treeshap_gbdt


class PhishGuardPredictor:
    """Loads the hybrid ML bundle and computes exact TreeSHAP values per prediction."""

    def __init__(self, models_dir: Path = MODELS_DIR) -> None:
        self.models_dir = models_dir
        bundle_path = models_dir / "phishguard_bundle.joblib"
        if not bundle_path.exists():
            if os.getenv("VERCEL"):
                raise FileNotFoundError(
                    f"Pre-trained model bundle not found at {bundle_path}. Commit backend/models/phishguard_bundle.joblib before deploying."
                )
            from app.ml.train import train_and_save

            train_and_save(models_dir)

        self.bundle = joblib.load(bundle_path)
        self.vectorizer = self.bundle["vectorizer"]
        self.nlp_model = self.bundle["nlp_model"]
        self.meta_model = self.bundle["meta_model"]
        self.calibrated_meta = self.bundle["calibrated_meta"]
        self.backend_label: str = self.bundle.get("backend_label", "Hybrid ML")
        self.source: str = self.bundle.get("source", "synthetic_demo")

        # Optional XGBoost fallback uses shap.TreeExplainer only when xgboost model is active.
        self._xgb_explainer = None
        if not hasattr(self.meta_model, "estimators_"):
            import shap  # type: ignore

            self._xgb_explainer = shap.TreeExplainer(self.meta_model)

        self._vocab = np.array(self.vectorizer.get_feature_names_out())
        self._coefs = self.nlp_model.coef_[0]

        metrics_path = models_dir / "metrics.json"
        self.metrics: Dict[str, Any] = (
            json.loads(metrics_path.read_text(encoding="utf-8")) if metrics_path.exists() else {}
        )

    @staticmethod
    def _to_1d(raw: Any) -> np.ndarray:
        arr = np.asarray(raw)
        if arr.ndim == 3:
            return arr[0, :, 1].astype(float)
        if arr.ndim == 2:
            return arr[0].astype(float)
        return arr.astype(float)

    def _compute_shap(self, x_meta: np.ndarray) -> tuple[np.ndarray, float]:
        if self._xgb_explainer is not None:
            shap_raw = self._xgb_explainer.shap_values(x_meta)
            shap_vals = self._to_1d(shap_raw)
            base_val = self._xgb_explainer.expected_value
            if isinstance(base_val, (list, np.ndarray)):
                base_val = float(np.asarray(base_val).ravel()[-1])
            else:
                base_val = float(base_val)
            return shap_vals, base_val
        return compute_exact_treeshap_gbdt(self.meta_model, x_meta[0])

    def _top_tokens(self, plain_text: str, limit: int = 8) -> List[Dict[str, object]]:
        vec = self.vectorizer.transform([plain_text])
        items = []
        for idx, val in zip(vec.indices, vec.data):
            c = float(val * self._coefs[idx])
            if abs(c) < 1e-3:
                continue
            items.append({"token": str(self._vocab[idx]), "contribution": round(c, 4)})
        items.sort(key=lambda x: abs(float(x["contribution"])), reverse=True)
        return items[:limit]

    @staticmethod
    def _compute_composite_risk_score(
        model_probability: float,
        features: Dict[str, float],
    ) -> int:
        """Compute a separate 0-100 operational risk score blending probability + structural severity."""
        base = model_probability * 75.0
        severity = 0.0
        if features["link_mismatch_flag"] > 0:
            severity += 10.0
        if features["suspicious_url_score"] >= 3.5:
            severity += min(8.0, features["suspicious_url_score"] * 1.1)
        if features["credential_request_score"] > 0 and features["urgency_score"] > 0:
            severity += 5.0
        if features["obfuscated_url_flag"] > 0:
            severity += 3.0
        if features["sender_reputation_risk"] >= 3.0:
            severity += 3.0
        raw_score = base + severity if model_probability >= 0.15 else model_probability * 80.0
        return int(round(max(0.0, min(100.0, raw_score))))

    @staticmethod
    def _build_explanation(
        classification: str,
        model_prob: float,
        shap_items: List[Dict[str, object]],
        meta: Dict[str, object],
        features: Dict[str, float],
    ) -> str:
        """Generate a concise human-readable rationale strictly grounded in model output & detected cues."""
        pos_reasons = []
        if features["urgency_score"] > 0 and meta["urgency_hits"]:
            pos_reasons.append(f"urgency-related phrasing ({', '.join(meta['urgency_hits'][:2])})")
        if features["suspicious_url_score"] >= 2.0:
            pos_reasons.append("suspicious URL characteristics")
        if features["link_mismatch_flag"] > 0:
            pos_reasons.append("a deceptive display-text vs. actual link mismatch")
        if features["credential_request_score"] > 0 and meta["credential_hits"]:
            pos_reasons.append(f"requests for account verification or credentials ({', '.join(meta['credential_hits'][:2])})")
        if features["sender_reputation_risk"] >= 2.0 and meta["sender_reasons"]:
            pos_reasons.append(meta["sender_reasons"][0].lower())
        if features["suspicious_keyword_score"] > 0 and not pos_reasons:
            pos_reasons.append("phishing-associated keywords")

        top_driver = shap_items[0]["feature"] if shap_items else "model features"

        if classification == "PHISHING":
            if pos_reasons:
                joined = ", ".join(pos_reasons[:-1]) + (" and " if len(pos_reasons) > 1 else "") + pos_reasons[-1]
                return (
                    f"The email was classified as phishing ({model_prob * 100:.1f}% model probability) because it contains {joined}. "
                    f"The strongest SHAP driver was '{top_driver}'."
                )
            return (
                f"The email was classified as phishing ({model_prob * 100:.1f}% model probability) "
                f"based on learned language and structural patterns led by '{top_driver}'."
            )

        if classification == "SUSPICIOUS":
            if pos_reasons:
                joined = ", ".join(pos_reasons[:3])
                return (
                    f"The email was flagged as suspicious ({model_prob * 100:.1f}% model probability) due to mixed risk signals including {joined}. "
                    f"Manual verification is advised before interacting."
                )
            return (
                f"The email fell into the suspicious uncertainty band ({model_prob * 100:.1f}% model probability), "
                f"primarily influenced by '{top_driver}'. Treat with caution."
            )

        return (
            f"The email was classified as legitimate ({model_prob * 100:.1f}% phishing probability). "
            f"No strong phishing patterns dominated the SHAP attribution; the largest factor was '{top_driver}'."
        )

    @staticmethod
    def _build_recommendations(classification: str, features: Dict[str, float]) -> List[str]:
        if classification == "PHISHING":
            recs = [
                "Do not click any links or download attachments contained in this email.",
                "Never share passwords, OTPs, PINs, or banking details in response to an email.",
                "Verify the message independently by navigating directly to the organization's official website or app.",
                "Report and quarantine this message with your IT or email security team.",
            ]
            if features["link_mismatch_flag"] > 0:
                recs.insert(1, "The visible link text does not match its true destination — treat this as a credential-harvesting attempt.")
            return recs

        if classification == "SUSPICIOUS":
            return [
                "Avoid clicking embedded links until you confirm the sender's identity through a separate official channel.",
                "Hover over any hyperlinks (without clicking) or inspect the sender domain carefully.",
                "Do not enter credentials or sensitive financial data prompted by this message.",
            ]

        return [
            "No immediate threat detected, though standard email hygiene still applies.",
            "Double-check unexpected requests involving money transfers or account changes.",
        ]

    def predict(self, subject: str = "", sender: str = "", content: str = "") -> Dict[str, Any]:
        """Run full hybrid inference + exact TreeSHAP attribution."""
        features, meta = extract_email_features(subject, sender, content)
        plain_text = str(meta["plain_text"])

        X_tfidf = self.vectorizer.transform([plain_text])
        nlp_prob = float(self.nlp_model.predict_proba(X_tfidf)[0, 1])
        features["nlp_text_probability"] = round(nlp_prob, 4)

        X_meta = np.array([[features[n] for n in META_FEATURE_NAMES]], dtype=float)
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", UserWarning)
            model_prob = float(self.calibrated_meta.predict_proba(X_meta)[0, 1])

        shap_vals, base_val = self._compute_shap(X_meta)

        shap_items: List[Dict[str, object]] = []
        for name, sv in zip(META_FEATURE_NAMES, shap_vals):
            val = float(sv)
            shap_items.append(
                {
                    "key": name,
                    "feature": FEATURE_DISPLAY_NAMES.get(name, name),
                    "value": round(float(features[name]), 3),
                    "shap_value": round(val, 4),
                    "direction": "positive" if val >= 0 else "negative",
                }
            )
        shap_items.sort(key=lambda x: abs(float(x["shap_value"])), reverse=True)

        # Count concrete corroborating phishing evidence beyond raw bag-of-words NLP score.
        has_corroborating_risk = any(
            [
                features["urgency_score"] > 0,
                features["credential_request_score"] > 0,
                features["suspicious_url_score"] >= 2.0,
                features["sender_reputation_risk"] >= 2.0,
                features["link_mismatch_flag"] > 0,
                features["threat_lure_score"] > 0,
                features["obfuscated_url_flag"] > 0,
            ]
        )
        is_trusted_inst = bool(meta.get("is_trusted_institutional"))
        nlp_only_spike = (model_prob >= THRESHOLD_SUSPICIOUS) and not has_corroborating_risk

        # Classification using calibrated dual thresholds + evidence safeguard
        if model_prob >= THRESHOLD_PHISHING and has_corroborating_risk:
            only_shortener = (
                features["obfuscated_url_flag"] > 0
                and features["urgency_score"] == 0
                and features["credential_request_score"] == 0
                and features["sender_reputation_risk"] == 0
                and features["link_mismatch_flag"] == 0
                and features["threat_lure_score"] == 0
                and features["suspicious_url_score"] < 4.5
            )
            if only_shortener:
                classification = "SUSPICIOUS"
                label = "SUSPICIOUS EMAIL"
            else:
                classification = "PHISHING"
                label = "PHISHING DETECTED"
        elif features["link_mismatch_flag"] > 0 and model_prob >= 0.45:
            classification = "PHISHING"
            label = "PHISHING DETECTED"
        elif is_trusted_inst and not has_corroborating_risk:
            classification = "LEGITIMATE"
            label = "LEGITIMATE EMAIL"
        elif nlp_only_spike:
            classification = "SUSPICIOUS"
            label = "SUSPICIOUS EMAIL"
        elif model_prob >= THRESHOLD_SUSPICIOUS or features["suspicious_url_score"] >= 3.5 or features["obfuscated_url_flag"] > 0:
            classification = "SUSPICIOUS"
            label = "SUSPICIOUS EMAIL"
        else:
            classification = "LEGITIMATE"
            label = "LEGITIMATE EMAIL"

        risk_score = self._compute_composite_risk_score(model_prob, features)
        if not has_corroborating_risk and classification == "LEGITIMATE":
            risk_score = min(risk_score, 22)
        elif nlp_only_spike and classification == "SUSPICIOUS":
            risk_score = min(risk_score, 48)

        explanation = self._build_explanation(classification, model_prob, shap_items, meta, features)
        if nlp_only_spike:
            inst_note = (
                f" Sender domain '{meta['sender_domain']}' belongs to a verified academic/government TLD."
                if is_trusted_inst
                else ""
            )
            explanation = (
                f"No concrete phishing indicators (urgency, credential requests, suspicious URLs, sender risk, "
                f"or link mismatches) were found.{inst_note} Although the bag-of-words text model scored "
                f"{model_prob * 100:.1f}% due to generic phrases common in older spam corpora, the verdict "
                f"was kept at {classification} to avoid a false positive."
            )
        recommendations = self._build_recommendations(classification, features)
        top_tokens = self._top_tokens(plain_text)

        detected_signals: List[str] = []
        if meta["urgency_hits"]:
            detected_signals.append(f"Urgency language: {', '.join(meta['urgency_hits'][:3])}")
        if meta["credential_hits"]:
            detected_signals.append(f"Credential cues: {', '.join(meta['credential_hits'][:3])}")
        if meta["href_mismatches"]:
            mm = meta["href_mismatches"][0]
            detected_signals.append(f"Link mismatch: {mm['display_domain']} → {mm['actual_domain']}")
        if meta["sender_reasons"]:
            detected_signals.extend(meta["sender_reasons"])
        if meta["keyword_hits"]:
            detected_signals.append(f"Flagged keywords: {', '.join(meta['keyword_hits'][:3])}")

        extracted_urls = [
            {"url": u["url"], "domain": u["domain"], "risk_flags": u["risk_flags"]}
            for u in meta["extracted_urls"]
        ]

        return {
            "classification": classification,
            "label": label,
            "model_probability": round(model_prob, 4),
            "risk_score": risk_score,
            "risk_score_note": (
                "Model Probability is the calibrated posterior P(Phishing | Email). "
                "Risk Score (0–100) is a separate composite severity indicator factoring in probability plus explicit threat flags (e.g., link mismatch, credential + urgency pairing)."
            ),
            "shap_base_value": round(base_val, 4),
            "shap_contributions": shap_items,
            "top_tokens": top_tokens,
            "explanation": explanation,
            "recommendations": recommendations,
            "detected_signals": detected_signals,
            "extracted_urls": extracted_urls,
            "model_backend": self.backend_label,
        }
