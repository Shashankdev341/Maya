"""Reproducible domain-shift and ablation evaluation script for PhishLens AI.

Uses ``GroupShuffleSplit`` by registrable sender domain so test domains are
absent from the training split. Writes real evaluation CSV/JSON artifacts to
``experiments/`` and never invents metrics when datasets are missing.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Dict, List

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import GroupShuffleSplit

from app.config import PROJECT_ROOT
from app.ml.features import extract_email_features
from app.ml.train import _load_email_dataset


def _compute_ece(y_true: np.ndarray, y_prob: np.ndarray, n_bins: int = 10) -> float:
    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    n = len(y_true)
    for lo, hi in zip(bins[:-1], bins[1:]):
        mask = (y_prob >= lo) & (y_prob < hi if hi < 1.0 else y_prob <= hi)
        if not np.any(mask):
            continue
        ece += (np.sum(mask) / n) * abs(float(np.mean(y_prob[mask])) - float(np.mean(y_true[mask])))
    return float(ece)


def _metrics_row(name: str, source: str, y_true: np.ndarray, y_prob: np.ndarray) -> Dict[str, object]:
    y_pred = (y_prob >= 0.5).astype(int)
    return {
        "experiment": name,
        "dataset_source": source,
        "n_test": int(len(y_true)),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "macro_f1": round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_prob)), 4) if len(np.unique(y_true)) == 2 else None,
        "pr_auc": round(float(average_precision_score(y_true, y_prob)), 4) if len(np.unique(y_true)) == 2 else None,
        "brier_score": round(float(brier_score_loss(y_true, y_prob)), 4),
        "ece": round(_compute_ece(y_true, y_prob), 4),
    }


def run(output_dir: Path, seed: int = 42) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    df, source = _load_email_dataset()

    texts: List[str] = []
    domains: List[str] = []
    struct_rows: List[Dict[str, float]] = []

    for _, row in df.iterrows():
        feats, meta = extract_email_features(
            str(row.get("subject", ""))[:500],
            str(row.get("sender", ""))[:320],
            str(row.get("content", ""))[:12000],
        )
        texts.append(str(meta.get("plain_text", ""))[:8000])
        domains.append(str(meta.get("sender_domain", "") or "unknown_domain"))
        struct_rows.append(feats)

    y = df["label"].astype(int).to_numpy()
    groups = np.array(domains)
    splitter = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=seed)
    train_idx, test_idx = next(splitter.split(texts, y, groups=groups))

    y_train, y_test = y[train_idx], y[test_idx]
    train_texts = [texts[i] for i in train_idx]
    test_texts = [texts[i] for i in test_idx]

    struct_df = pd.DataFrame(struct_rows).fillna(0.0)
    X_struct_train = struct_df.iloc[train_idx].to_numpy()
    X_struct_test = struct_df.iloc[test_idx].to_numpy()

    results: List[Dict[str, object]] = []

    # 1. Email text-only baseline (TF-IDF + LogisticRegression)
    vec = TfidfVectorizer(max_features=3000, ngram_range=(1, 2), sublinear_tf=True, stop_words="english")
    X_tr_txt = vec.fit_transform(train_texts)
    X_te_txt = vec.transform(test_texts)
    clf_txt = LogisticRegression(max_iter=1000, random_state=seed)
    clf_txt.fit(X_tr_txt, y_train)
    p_txt = clf_txt.predict_proba(X_te_txt)[:, 1]
    results.append(_metrics_row("domain_shift_email_text_only", source, y_test, p_txt))

    # 2. Structured URL/header/linguistic baseline
    clf_struct = LogisticRegression(max_iter=1000, random_state=seed)
    clf_struct.fit(X_struct_train, y_train)
    p_struct = clf_struct.predict_proba(X_struct_test)[:, 1]
    results.append(_metrics_row("domain_shift_structured_only", source, y_test, p_struct))

    # 3. Simple late fusion average (email + structured)
    p_fusion = 0.5 * (p_txt + p_struct)
    results.append(_metrics_row("domain_shift_late_fusion", source, y_test, p_fusion))

    pd.DataFrame(results).to_csv(output_dir / "domain_shift_results.csv", index=False)
    meta_out = {
        "dataset_source": source,
        "seed": seed,
        "train_samples": int(len(train_idx)),
        "test_samples": int(len(test_idx)),
        "unique_train_domains": int(len(set(groups[train_idx]))),
        "unique_test_domains": int(len(set(groups[test_idx]))),
        "domain_overlap": int(len(set(groups[train_idx]) & set(groups[test_idx]))),
    }
    (output_dir / "experiment_metadata.json").write_text(json.dumps(meta_out, indent=2), encoding="utf-8")
    print(f"Saved domain-shift results to {output_dir / 'domain_shift_results.csv'}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run PhishLens AI domain-shift experiments.")
    parser.add_argument("--output-dir", type=Path, default=PROJECT_ROOT / "experiments")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    run(args.output_dir, args.seed)
