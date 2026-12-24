# Maya Jaal — Explainable Multimodal Phishing Detection & Threat Intelligence Framework

**Maya Jaal** is a full-stack cybersecurity research platform and explainable AI (XAI) detection system engineered to identify phishing emails and deceptive web artifacts under domain-shift conditions. It combines **React 19 + Tailwind CSS + Recharts**, a **FastAPI** inference backend, a **Hybrid NLP + Tabular ML pipeline** (`TF-IDF` + `Gradient Boosting` / `XGBoost` with Platt probability calibration), **TreeSHAP** local feature attribution, deterministic **cross-modal consistency verification**, and **SQLAlchemy** persistence (PostgreSQL with automatic local SQLite fallback).

---

## Core Architecture & Capabilities

- **Multimodal Analyzer Suite (`backend/app/analyzers/`)**
  - **Email & `.eml` Parser (`email_analyzer.py`)**: RFC-5322 MIME parsing (`BytesParser`), linguistic urgency/credential cue extraction, and deceptive anchor-text mismatch detection.
  - **Header & Authentication Inspector (`header_analyzer.py`)**: Evaluates `From`, `Reply-To`, `Return-Path`, and `Authentication-Results` (`SPF`, `DKIM`, `DMARC`) while treating absent authentication records as neutral rather than presumptive phishing.
  - **Offline URL Intelligence (`url_analyzer.py`)**: Public Suffix List (PSL)-aware registrable domain extraction via `tldextract`, IP-literal host detection, Punycode/IDN homograph flagging, subdomain depth, and lexical token analysis without external DNS/HTTP calls.
  - **Static HTML/DOM Analyzer (`html_analyzer.py`)**: Zero-execution `HTMLParser` inspection for `<form>` elements, password inputs, cross-domain form `action` targets, hidden DOM nodes, and obfuscated inline JavaScript patterns.
  - **Screenshot / OCR Analyzer (`screenshot_analyzer.py`)**: Offline image/OCR ingestion with graceful missing-modality reporting.
- **Cross-Modal Consistency & Fusion (`backend/app/fusion/`)**
  - Standardized Pydantic v2 contracts (`ModalityResult`, `MultimodalAnalysisResult`) with explicit `available`, `calibration_applied`, and `uncertainty_state` tracking.
  - Deterministic cross-modal checks comparing sender domains, claimed brand identities, destination URLs, and credential-collection interfaces.
- **Explainability & Calibration (`backend/app/ml/`)**
  - Out-of-fold 5-fold `TF-IDF + LogisticRegression` base text probabilities fused with structured domain/header/linguistic features in a calibrated `GradientBoosting` / `XGBoost` meta-classifier.
  - Exact local attributions via `shap.TreeExplainer` and token-level NLP signal extraction.
- **Dark Cybersecurity Console (`frontend/src/pages/`)**
  - **Multimodal Threat Workspace (`/analyze`)**: Floating pill navigation across `Email`, `URL`, `Headers`, and `HTML` modalities, `.eml` upload, session coverage datastore, combined multimodal fusion, SHAP attribution charts, and structured evidence tables.
  - **Telemetry Dashboard (`/dashboard`)**: Live analytics derived from persisted database records, temporal detection area charts, threat distribution bars, segmented telemetry datastore, and searchable/filterable history with inspection modals.
  - **Editorial Overview (`/`)**: System architecture and workflow overview.

---

## Local Development Setup

### 1. Backend (FastAPI + Hybrid ML + SHAP)

```powershell
cd backend
python -m pip install -r requirements.txt
python -m app.ml.train
python -m uvicorn app.main:app --reload --port 8000
```

- **Database Configuration**: Set `DATABASE_URL=postgresql+psycopg2://user:pass@localhost:5432/mayajaal` to connect to PostgreSQL. When unset, SQLAlchemy automatically provisions a local SQLite database at `backend/phishguard.db`.
- **API Endpoints**:
  - `POST /api/analyze` — Hybrid ML + TreeSHAP email classification and persistence.
  - `POST /api/analyze/multimodal` — Unified multimodal inference across email, URL, headers, and HTML.
  - `POST /api/analyze/eml` — Multipart `.eml` ingestion and multimodal evaluation.
  - `GET /api/dashboard/stats`, `GET /api/analyses`, `GET /api/experiments`, `GET /api/health`.

### 2. Frontend (React + Vite + Tailwind CSS)

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

### 3. Automated Test Suite

```powershell
cd backend
python -m pytest -v
```

---

## Training & Domain-Shift Evaluation

Drop curated benchmark CSVs (`CEAS_08.csv`, `Enron.csv`, `Nazario.csv`, `SpamAssasin.csv`, or any `*email*.csv` containing `body`/`content` and `label` columns) into `backend/data/raw/`:

```powershell
cd backend
python -m app.ml.train
python -m scripts.run_experiments
```

- `app.ml.train` fits and calibrates the hybrid model bundle (`backend/models/phishguard_bundle.joblib`) and writes evaluation metrics (`backend/models/metrics.json`).
- `scripts.run_experiments` executes a **domain-separated evaluation** (`GroupShuffleSplit` by registrable sender domain) and exports Precision, Recall, Macro-F1, ROC-AUC, PR-AUC, Brier Score, and Expected Calibration Error (ECE) to `experiments/domain_shift_results.csv`.
