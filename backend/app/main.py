"""PhishGuard FastAPI entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS
from app.database import get_db_dialect_label, init_db
from app.ml.explainer import PhishGuardPredictor
from app.routers import analyze, dashboard, multimodal
from app.schemas import HealthResponse


def ensure_initialized(app: FastAPI) -> PhishGuardPredictor:
    """Ensure DB tables and predictor are ready (supports both lifespan & serverless cold starts)."""
    if not getattr(app.state, "db_initialized", False):
        init_db()
        app.state.db_initialized = True
    predictor = getattr(app.state, "predictor", None)
    if predictor is None:
        predictor = PhishGuardPredictor()
        app.state.predictor = predictor
    return predictor


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_initialized(app)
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
app.include_router(multimodal.router)


@app.get("/api/health", response_model=HealthResponse, tags=["system"])
def health_check() -> HealthResponse:
    try:
        predictor = ensure_initialized(app)
        return HealthResponse(
            status="ok",
            database_backend=get_db_dialect_label(),
            model_loaded=predictor is not None,
            model_backend=predictor.backend_label if predictor else "unloaded",
            model_source=predictor.source if predictor else "unloaded",
        )
    except Exception as exc:
        return HealthResponse(
            status=f"degraded: {type(exc).__name__}",
            database_backend=get_db_dialect_label(),
            model_loaded=getattr(app.state, "predictor", None) is not None,
            model_backend="unavailable",
            model_source="unavailable",
        )
