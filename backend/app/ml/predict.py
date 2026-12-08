"""
Inference & Prediction Service
==============================
Loads serialized models and performs validated traffic congestion and speed/delay predictions.
Provides feature attribution explanations and transparent benchmarks.
"""

import json
from pathlib import Path
from datetime import datetime
import pandas as pd
import numpy as np
import joblib
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.db.models import RoadSegment, PredictionLog
from backend.app.schemas.traffic import PredictionRequest, PredictionResponse

class PredictorService:
    def __init__(self):
        self.clf = None
        self.reg_speed = None
        self.reg_delay = None
        self.metrics = None
        self._load_models()

    def _load_models(self):
        clf_path = settings.MODELS_DIR / "congestion_classifier_rf.joblib"
        speed_path = settings.MODELS_DIR / "speed_regressor_rf.joblib"
        delay_path = settings.MODELS_DIR / "delay_regressor_rf.joblib"
        metrics_path = settings.MODELS_DIR / "model_evaluation_metrics.json"

        if clf_path.exists():
            self.clf = joblib.load(clf_path)
        if speed_path.exists():
            self.reg_speed = joblib.load(speed_path)
        if delay_path.exists():
            self.reg_delay = joblib.load(delay_path)
        if metrics_path.exists():
            with open(metrics_path, "r") as f:
                self.metrics = json.load(f)

    def is_ready(self) -> bool:
        return self.clf is not None and self.reg_speed is not None and self.reg_delay is not None

    def predict(self, req: PredictionRequest, db: Session) -> PredictionResponse:
        if not self.is_ready():
            self._load_models()
            if not self.is_ready():
                raise RuntimeError("Models are not trained yet. Run train.py first.")

        # Look up road segment
        segment = db.query(RoadSegment).filter(RoadSegment.segment_id == req.segment_id).first()
        if not segment:
            raise ValueError(f"Unknown segment ID '{req.segment_id}'. Please select a valid Bengaluru corridor.")

        # Parse target timestamp
        target_dt = datetime.strptime(f"{req.target_date} {req.hour:02d}:00:00", "%Y-%m-%d %H:%M:%S")
        day_of_week = target_dt.weekday()
        is_weekend = day_of_week >= 5
        is_peak = (8 <= req.hour <= 11) or (17 <= req.hour <= 21)

        # Prepare input DataFrame for pipeline
        input_data = pd.DataFrame([{
            "segment_id": req.segment_id,
            "weather_condition": req.weather_condition,
            "hour": req.hour,
            "day_of_week": day_of_week,
            "free_flow_speed_kmh": segment.free_flow_speed_kmh,
            "rainfall_mm": req.rainfall_mm,
            "temperature_c": req.temperature_c,
            "is_weekend": is_weekend,
            "is_peak_hour": is_peak
        }])

        # Predict class & confidence
        pred_class = self.clf.predict(input_data)[0]
        pred_probs = self.clf.predict_proba(input_data)[0]
        confidence = float(np.max(pred_probs))

        # Predict continuous speed & delay
        pred_speed = max(6.0, float(self.reg_speed.predict(input_data)[0]))
        pred_delay = max(0.0, float(self.reg_delay.predict(input_data)[0]))

        # Synthesize explainability / contributing factors
        factors = []
        if is_peak:
            factors.append({
                "factor": "Peak Rush Hour Window",
                "impact": "High Negative Impact on Speed",
                "detail": f"{req.hour:02d}:00 falls within Bengaluru's peak vehicular commute period (8-11 AM / 5-9 PM)."
            })
        if req.rainfall_mm > 5.0:
            factors.append({
                "factor": f"Precipitation ({req.rainfall_mm} mm)",
                "impact": "Substantial Delay Multiplier",
                "detail": f"Rainfall induces reduced braking visibility and localized waterlogging risk along {segment.corridor}."
            })
        if is_weekend:
            factors.append({
                "factor": "Weekend Traffic Profile",
                "impact": "Positive for IT Corridors / Congestion in Commercial Zones",
                "detail": "Tech park arterial volumes recede significantly on weekends compared to weekday surges."
            })
        factors.append({
            "factor": "Corridor Geometry & Baseline Capacity",
            "impact": "Structural Baseline",
            "detail": f"{segment.name} spans {segment.length_km} km with a {segment.free_flow_speed_kmh} km/h free-flow threshold."
        })

        # Log prediction to database for observability
        log_entry = PredictionLog(
            segment_id=req.segment_id,
            target_timestamp=target_dt,
            predicted_congestion_level=pred_class,
            predicted_speed_kmh=round(pred_speed, 1),
            predicted_delay_mins=round(pred_delay, 2),
            confidence_score=round(confidence, 3),
            model_version=self.metrics.get("model_version", "v1.0.0") if self.metrics else "v1.0.0",
            model_type="RandomForestClassifier + Regressor",
            features_json=input_data.to_json(orient="records")
        )
        db.add(log_entry)
        db.commit()

        eval_summary = {}
        if self.metrics:
            eval_summary = {
                "test_accuracy": self.metrics["classification_metrics"]["accuracy"],
                "test_f1": self.metrics["classification_metrics"]["f1_score_weighted"],
                "speed_mae_kmh": self.metrics["regression_metrics"]["speed_prediction"]["mae_kmh"],
                "delay_mae_mins": self.metrics["regression_metrics"]["delay_prediction"]["mae_minutes"],
                "baseline_lift": f"+{self.metrics['baseline_comparison']['accuracy_lift_over_dummy_pct']}% over dummy baseline"
            }

        return PredictionResponse(
            segment_id=segment.segment_id,
            segment_name=segment.name,
            corridor=segment.corridor,
            target_timestamp=target_dt.strftime("%Y-%m-%d %H:%M"),
            predicted_congestion_level=pred_class,
            predicted_speed_kmh=round(pred_speed, 1),
            free_flow_speed_kmh=segment.free_flow_speed_kmh,
            predicted_delay_mins=round(pred_delay, 2),
            confidence_score=round(confidence, 2),
            model_version=self.metrics.get("model_version", "v1.0.0") if self.metrics else "v1.0.0",
            model_name="Random Forest Classifier & Regressor",
            contributing_factors=factors,
            evaluation_benchmark=eval_summary,
            disclaimer="Forecast is an AI-generated statistical estimation based on historical corridor benchmarks and weather conditions. Real-time traffic may vary due to unscheduled roadworks, accidents, or local diversions."
        )

predictor = PredictorService()
