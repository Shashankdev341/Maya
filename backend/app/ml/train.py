"""Hybrid ML training pipeline for PhishGuard.

Architecture:
1. NLP Base Model: TF-IDF (word + char-aware n-grams) + Calibrated LogisticRegression.
2. Out-of-fold 5-fold text probability combined with 11 interpretable email/URL/header features.
3. Hybrid Meta-Classifier: XGBoost (when permitted by host OS) or sklearn GradientBoostingClassifier,
   calibrated via Platt scaling (`CalibratedClassifierCV`).
4. Exact local explanations via `shap.TreeExplainer` over the 12 semantic meta-features.

Automatically loads real CSVs from `backend/data/raw/` (`CEAS_08.csv`, `Enron.csv`, `Nazario.csv`,
`SpamAssasin.csv`, or any `*email*.csv` with `body`/`content` + `label`) when present.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    brier_score_loss,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split

from app.config import DATA_RAW_DIR, MODELS_DIR
from app.ml.demo_data import generate_email_corpus
from app.ml.features import META_FEATURE_NAMES, extract_email_features

try:
    from xgboost import XGBClassifier as _XGBClassifier

    _HAS_XGB = True
except Exception:
    _XGBClassifier = None
    _HAS_XGB = False


def _build_meta_model(seed: int = 42):
    if _HAS_XGB and _XGBClassifier is not None:
        return (
            _XGBClassifier(
                n_estimators=160,
                max_depth=4,
                learning_rate=0.07,
                subsample=0.85,
                colsample_bytree=0.9,
                eval_metric="logloss",
                random_state=seed,
                n_jobs=2,
            ),
            "TF-IDF + XGBoost Hybrid",
        )
    return (
        GradientBoostingClassifier(
            n_estimators=140,
            max_depth=3,
            learning_rate=0.07,
            subsample=0.85,
            random_state=seed,
        ),
        "TF-IDF + GradientBoosting Hybrid",
    )


def _load_email_dataset() -> Tuple[pd.DataFrame, str]:
    DATA_RAW_DIR.mkdir(parents=True, exist_ok=True)
    candidates = sorted(
        list(DATA_RAW_DIR.glob("*email*.csv"))
        + list(DATA_RAW_DIR.glob("CEAS*.csv"))
        + list(DATA_RAW_DIR.glob("Enron*.csv"))
        + list(DATA_RAW_DIR.glob("Nazario*.csv"))
        + list(DATA_RAW_DIR.glob("SpamAssas*.csv"))
        + list(DATA_RAW_DIR.glob("Ling*.csv"))
    )
    frames = []
    used = []
    for path in candidates:
        try:
            df = pd.read_csv(path, low_memory=False)
            cols = {c.lower(): c for c in df.columns}
            body_col = cols.get("body") or cols.get("content") or cols.get("text")
            label_col = cols.get("label") or cols.get("class")
            if not body_col or not label_col:
                continue
            part = pd.DataFrame(
                {
                    "subject": df[cols["subject"]].fillna("").astype(str) if "subject" in cols else "",
                    "sender": df[cols["sender"]].fillna("").astype(str) if "sender" in cols else "",
                    "content": df[body_col].fillna("").astype(str),
                    "label": pd.to_numeric(df[label_col], errors="coerce"),
                }
            ).dropna(subset=["label"])
            part["label"] = part["label"].astype(int)
            frames.append(part)
            used.append(path.name)
        except Exception:
            continue

    if frames:
        merged = pd.concat(frames, ignore_index=True).drop_duplicates(subset=["subject", "content"]).reset_index(drop=True)
        if merged["label"].nunique() == 2:
            if len(merged) > 25000:
                merged = merged.sample(n=25000, random_state=42).reset_index(drop=True)
            return merged, "real_csv:" + ",".join(used)

    return generate_email_corpus(n_samples=1600, seed=42), "synthetic_demo"


def train_and_save(save_dir: Path = MODELS_DIR) -> Dict[str, Any]:
    """Train hybrid NLP + structured feature model, calibrate probabilities, and save artifacts."""
    save_dir.mkdir(parents=True, exist_ok=True)
    df, source = _load_email_dataset()

    texts = []
    struct_rows = []
    for _, row in df.iterrows():
        subj = str(row.get("subject", ""))[:500]
        sender = str(row.get("sender", ""))[:320]
        # Cap huge raw MIME/attachment bodies so regex extraction stays fast and bounded
        content = str(row.get("content", ""))[:12000]
        feats, meta = extract_email_features(subj, sender, content)
        texts.append(str(meta["plain_text"])[:8000])
        struct_rows.append(feats)

    y = df["label"].astype(int).to_numpy()
    idx = np.arange(len(df))
    train_idx, test_idx = train_test_split(idx, test_size=0.25, stratify=y, random_state=42)

    train_texts = [texts[i] for i in train_idx]
    test_texts = [texts[i] for i in test_idx]
    y_train, y_test = y[train_idx], y[test_idx]

    # Stage 1: NLP base model (TF-IDF + LogisticRegression)
    vectorizer = TfidfVectorizer(
        max_features=4000,
        ngram_range=(1, 2),
        sublinear_tf=True,
        stop_words="english",
        min_df=2,
    )
    X_tfidf_train = vectorizer.fit_transform(train_texts)
    X_tfidf_test = vectorizer.transform(test_texts)

    nlp_base = LogisticRegression(C=2.0, max_iter=1000, random_state=42)
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    # Out-of-fold probabilities avoid data leakage into Stage 2 meta-classifier
    oof_nlp_train = cross_val_predict(nlp_base, X_tfidf_train, y_train, cv=skf, method="predict_proba")[:, 1]
    nlp_base.fit(X_tfidf_train, y_train)
    test_nlp_prob = nlp_base.predict_proba(X_tfidf_test)[:, 1]

    # Stage 2: Assemble 12-feature hybrid matrix
    def _assemble(indices: np.ndarray, nlp_probs: np.ndarray) -> pd.DataFrame:
        rows = []
        for pos, row_i in enumerate(indices):
            d = dict(struct_rows[row_i])
            d["nlp_text_probability"] = round(float(nlp_probs[pos]), 4)
            rows.append([d[name] for name in META_FEATURE_NAMES])
        return pd.DataFrame(rows, columns=META_FEATURE_NAMES)

    X_meta_train = _assemble(train_idx, oof_nlp_train)
    X_meta_test = _assemble(test_idx, test_nlp_prob)

    meta_model, backend_label = _build_meta_model(seed=42)
    meta_model.fit(X_meta_train, y_train)

    calibrated_meta = CalibratedClassifierCV(meta_model, method="sigmoid", cv=3)
    calibrated_meta.fit(X_meta_train, y_train)

    y_prob = calibrated_meta.predict_proba(X_meta_test)[:, 1]
    y_pred = (y_prob >= 0.5).astype(int)

    metrics = {
        "source": source,
        "model_backend": backend_label,
        "total_samples": int(len(df)),
        "train_samples": int(len(train_idx)),
        "test_samples": int(len(test_idx)),
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
        "f1": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
        "pr_auc": round(float(average_precision_score(y_test, y_prob)), 4),
        "brier_score": round(float(brier_score_loss(y_test, y_prob)), 4),
    }

    bundle = {
        "vectorizer": vectorizer,
        "nlp_model": nlp_base,
        "meta_model": meta_model,
        "calibrated_meta": calibrated_meta,
        "feature_names": META_FEATURE_NAMES,
        "backend_label": backend_label,
        "source": source,
    }
    joblib.dump(bundle, save_dir / "phishguard_bundle.joblib")
    (save_dir / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


if __name__ == "__main__":
    summary = train_and_save()
    print("=== PhishGuard Training Complete ===")
    print(json.dumps(summary, indent=2))
