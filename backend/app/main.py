"""
Bengaluru Mobility Intelligence — Backend Application Entrypoint
===============================================================
Production-grade FastAPI application serving urban traffic intelligence.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from backend.app.core.config import settings
from backend.app.api.endpoints import router as api_router
from backend.app.ml.predict import predictor

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure ML models are loaded
    print(f"Starting {settings.PROJECT_NAME} v{settings.VERSION}...")
    predictor._load_models()
    print(f"ML Models loaded: {predictor.is_ready()}")
    yield
    print("Shutting down application...")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description=settings.PROJECT_DESCRIPTION,
    version=settings.VERSION,
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API router
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "docs_url": "/docs",
        "api_v1": settings.API_V1_STR,
        "message": "Welcome to Bengaluru Mobility Intelligence API"
    }

if __name__ == "__main__":
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
