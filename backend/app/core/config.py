import os
from pathlib import Path
from pydantic_settings import BaseSettings

BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent

class Settings(BaseSettings):
    PROJECT_NAME: str = "Bengaluru Mobility Intelligence"
    PROJECT_DESCRIPTION: str = "AI Traffic & Urban Mobility Analytics Platform for Bengaluru"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    # Database
    DATABASE_URL: str = f"sqlite:///{BACKEND_DIR}/traffic_mobility.db"
    
    # Paths
    BASE_DIR: Path = BASE_DIR
    DATA_RAW_DIR: Path = BASE_DIR / "data" / "raw"
    DATA_PROCESSED_DIR: Path = BASE_DIR / "data" / "processed"
    MODELS_DIR: Path = BASE_DIR / "models"
    
    # CORS
    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    
    # Fuel & Economic Parameters (Calibrated Bengaluru Defaults)
    FUEL_PRICE_INR: float = 103.00        # Average Petrol price per Liter in Bengaluru
    HOURLY_TIME_VALUE_INR: float = 180.00  # Conservative commuter economic value of time per hour
    IDLE_FUEL_RATE_4W: float = 0.80        # Liters/hr during severe congestion/idling (Car)
    IDLE_FUEL_RATE_2W: float = 0.20        # Liters/hr (Two-wheeler)
    IDLE_FUEL_RATE_BUS: float = 2.40       # Liters/hr (Bus / Heavy Commercial)

    # Optional LLM API Key (if provided by user in .env; system uses rule-based fallback if unset)
    GEMINI_API_KEY: str | None = None

    # Optional Real Live Traffic API Key (e.g. TomTom free tier; uses calibrated live telemetry if unset)
    TOMTOM_API_KEY: str | None = None

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()
