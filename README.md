# PhishGuard — Explainable AI-Based Phishing Detection System

A full-stack cybersecurity research web application combining **React + Tailwind CSS + Recharts**, **FastAPI**, **Hybrid Machine Learning (TF-IDF + Gradient Boosting / XGBoost)**, **SHAP explainability**, and **PostgreSQL** (with zero-friction local SQLite fallback via SQLAlchemy).

## Pages
1. **Landing Page (`/`)** — Warm ivory editorial homepage detailing features, workflow, and research architecture.
2. **Email Analysis (`/analyze`)** — Submit email subject, sender, and content to the live FastAPI ML backend and inspect the verdict, composite risk score vs. calibrated model probability, real **SHAP** horizontal bar chart, human-readable explanation, and safety recommendations.
3. **Dashboard (`/dashboard`)** — Live analytics derived exclusively from stored analysis records (clean empty state when empty), daily detection activity line chart, threat distribution donut chart, and searchable/filterable history table with detail modal.

## Running Locally

### 1. Backend (FastAPI + ML + SHAP)
```bash
cd backend
python -m app.ml.train
python -m uvicorn app.main:app --reload --port 8000
```
*Database:* Set `DATABASE_URL=postgresql+psycopg2://user:pass@localhost:5432/phishguard` to use PostgreSQL directly. Otherwise SQLAlchemy creates `backend/phishguard.db` automatically.

### 2. Frontend (React + Vite + Tailwind)
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. Vite proxies `/api/*` directly to `http://127.0.0.1:8000`.

### 3. Tests
```bash
cd backend
python -m pytest -v
```

## Training on Real Benchmark Datasets
Drop curated CSVs (`CEAS_08.csv`, `Enron.csv`, `Nazario.csv`, `SpamAssasin.csv`, or any `*email*.csv` with `body`/`content` + `label`) into `backend/data/raw/` and run `python -m app.ml.train`.
