"""PhishGuard FastAPI entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS
from app.database import get_db_dialect_label, init_db
from app.ml.explainer import PhishGuardPredictor
from app.routers import analyze, dashboard
from app.schemas import HealthResponse


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    app.state.predictor = PhishGuardPredictor()
    yield


app = FastAPI(
    title="PhishGuard API",
    description="Explainable AI-Based Phishing Detection System using Hybrid ML & SHAP.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router)
app.include_router(dashboard.router)


@app.get("/api/health", response_model=HealthResponse, tags=["system"])
def health_check() -> HealthResponse:
    predictor = getattr(app.state, "predictor", None)
    return HealthResponse(
        status="ok",
        database_backend=get_db_dialect_label(),
        model_loaded=predictor is not None,
        model_backend=predictor.backend_label if predictor else "unloaded",
        model_source=predictor.source if predictor else "unloaded",
    )
