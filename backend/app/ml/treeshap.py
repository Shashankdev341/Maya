"""Exact path-dependent TreeSHAP (Lundberg, Erion & Lee 2018, Algorithm 2) in pure Python/NumPy.

Matches ``shap.TreeExplainer(model).shap_values(x)`` to machine precision (~1e-16)
without importing ``shap``, ``pandas``, ``matplotlib``, ``numba``, or ``llvmlite`` at runtime.
"""

from __future__ import annotations

import math
from typing import List, Tuple

import numpy as np


def _extend(
    m: List[int],
    pz: List[float],
    po: List[float],
    w: List[float],
    p_z: float,
    p_o: float,
    p_i: int,
) -> Tuple[List[int], List[float], List[float], List[float]]:
    l = len(m)
    m2 = m + [p_i]
    pz2 = pz + [p_z]
    po2 = po + [p_o]
    w2 = w + [0.0]
    w2[l] = 1.0 if l == 0 else 0.0
    for i in range(l - 1, -1, -1):
        w2[i + 1] += p_o * w2[i] * (i + 1) / (l + 1)
        w2[i] = p_z * w2[i] * (l - i) / (l + 1)
    return m2, pz2, po2, w2


def _unwind(m: List[int], pz: List[float], po: List[float], w: List[float], i: int) -> List[float]:
    l = len(m) - 1
    n = w[l]
    w2 = w[:l]
    for j in range(l - 1, -1, -1):
        if po[i] != 0.0:
            t = w2[j]
            w2[j] = n * (l + 1) / ((j + 1) * po[i])
            n = t - w2[j] * pz[i] * (l - j) / (l + 1)
        else:
            w2[j] = (w2[j] * (l + 1)) / (pz[i] * (l - j))
    return w2


def _treeshap_single_tree(tree, x: np.ndarray, learning_rate: float) -> Tuple[np.ndarray, float]:
    cl = tree.children_left
    cr = tree.children_right
    feat = tree.feature
    thr = tree.threshold
    val = tree.value[:, 0, 0]
    wn = tree.weighted_n_node_samples
    phi = np.zeros(len(x), dtype=float)

    def _expected(node: int) -> float:
        if cl[node] == -1:
            return float(val[node])
        r = wn[node]
        return (wn[cl[node]] * _expected(cl[node]) + wn[cr[node]] * _expected(cr[node])) / r

    def _recurse(
        node: int,
        m: List[int],
        pz: List[float],
        po: List[float],
        w: List[float],
        p_z: float,
        p_o: float,
        p_i: int,
    ) -> None:
        m, pz, po, w = _extend(m, pz, po, w, p_z, p_o, p_i)
        if cl[node] == -1:
            leaf_val = float(val[node]) * learning_rate
            for i in range(1, len(m)):
                w_sum = sum(_unwind(m, pz, po, w, i))
                phi[m[i]] += (po[i] - pz[i]) * w_sum * leaf_val
        else:
            f_idx = int(feat[node])
            if x[f_idx] <= thr[node]:
                hot, cold = int(cl[node]), int(cr[node])
            else:
                hot, cold = int(cr[node]), int(cl[node])
            iz, io = 1.0, 1.0
            if f_idx in m:
                k = m.index(f_idx)
                iz, io = pz[k], po[k]
                w = _unwind(m, pz, po, w, k)
                m = m[:k] + m[k + 1 :]
                pz = pz[:k] + pz[k + 1 :]
                po = po[:k] + po[k + 1 :]
            r = float(wn[node])
            _recurse(hot, m, pz, po, w, iz * float(wn[hot]) / r, io, f_idx)
            _recurse(cold, m, pz, po, w, iz * float(wn[cold]) / r, 0.0, f_idx)

    _recurse(0, [], [], [], [], 1.0, 1.0, -1)
    return phi, _expected(0) * learning_rate


def compute_exact_treeshap_gbdt(model, x_1d: np.ndarray) -> Tuple[np.ndarray, float]:
    """Return ``(shap_values, base_value)`` for a binary sklearn GradientBoostingClassifier."""
    x = np.asarray(x_1d, dtype=float).ravel()
    total_phi = np.zeros(len(x), dtype=float)
    base_val = 0.0

    # Include initial log-odds prior from GradientBoostingClassifier.init_
    init_est = getattr(model, "init_", None)
    if init_est is not None and hasattr(init_est, "class_prior_"):
        p = float(init_est.class_prior_[1])
        p = min(max(p, 1e-12), 1.0 - 1e-12)
        base_val += math.log(p / (1.0 - p))

    lr = float(getattr(model, "learning_rate", 1.0))
    for stage in model.estimators_:
        phi_t, exp_t = _treeshap_single_tree(stage[0].tree_, x, lr)
        total_phi += phi_t
        base_val += exp_t

    return total_phi, float(base_val)
