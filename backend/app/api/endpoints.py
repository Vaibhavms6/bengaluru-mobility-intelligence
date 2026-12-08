"""
FastAPI Route Handlers
======================
Comprehensive REST API layer serving analytical aggregations, predictions,
spatial road network data, mobility cost models, and data exploration.
"""

from typing import Optional, List
from fastapi import APIRouter, Depends, Query, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session
import pandas as pd
import io

from backend.app.db.base import get_db
from backend.app.db.models import RoadSegment, TrafficObservation
from backend.app.schemas.traffic import (
    RoadSegmentResponse, OverviewKPIs, HotspotItem,
    CostAnalysisRequest, CostAnalysisResponse,
    PredictionRequest, PredictionResponse,
    ModelEvaluationMetrics, DataQualityReport
)
from backend.app.analytics.engine import AnalyticsEngine
from backend.app.ml.predict import predictor
from backend.app.services.assistant import MobilityInsightsAssistant
from backend.app.services.live_traffic import live_traffic_service

router = APIRouter()

# --- 1. Health Check ---
@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        segment_count = db.query(RoadSegment).count()
        models_ready = predictor.is_ready()
        return {
            "status": "healthy",
            "database_connected": True,
            "segments_loaded": segment_count,
            "ml_models_ready": models_ready,
            "city": "Bengaluru, Karnataka, India"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Health check failed: {str(e)}")


# --- 1B. Live Traffic Tracking & Telemetry ---
@router.get("/live/status")
async def get_live_status(db: Session = Depends(get_db)):
    """Returns real-time live corridor traffic speeds, queue delays, and active alerts."""
    try:
        return await live_traffic_service.get_live_tracking_data(db, persist_to_db=False)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Live tracking error: {str(e)}")


@router.post("/live/refresh")
async def refresh_live_telemetry(db: Session = Depends(get_db)):
    """Forces an immediate live poll/refresh and records latest snapshot to database."""
    try:
        return await live_traffic_service.get_live_tracking_data(db, persist_to_db=True)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to refresh live telemetry: {str(e)}")


# --- 2. Overview Dashboard KPIs ---
@router.get("/overview", response_model=OverviewKPIs)
def get_overview(
    corridor: Optional[str] = Query(None, description="Filter by corridor name"),
    segment_id: Optional[str] = Query(None, description="Filter by segment ID"),
    db: Session = Depends(get_db)
):
    return AnalyticsEngine.get_overview_kpis(db, corridor=corridor, segment_id=segment_id)


# --- 3. Road Network Segments ---
@router.get("/segments", response_model=List[RoadSegmentResponse])
def get_road_segments(db: Session = Depends(get_db)):
    segments = db.query(RoadSegment).all()
    return segments


# --- 4. Hotspots ---
@router.get("/hotspots", response_model=List[HotspotItem])
def get_hotspots(db: Session = Depends(get_db)):
    return AnalyticsEngine.get_hotspots(db)


# --- 5. Trends ---
@router.get("/trends")
def get_trends(
    segment_id: Optional[str] = Query(None, description="Optional segment ID"),
    db: Session = Depends(get_db)
):
    return AnalyticsEngine.get_trends(db, segment_id=segment_id)


# --- 6. Weather Impact ---
@router.get("/weather-impact")
def get_weather_impact(db: Session = Depends(get_db)):
    return AnalyticsEngine.get_weather_impact(db)


# --- 7. Mobility Cost Analysis ---
@router.post("/cost-analysis", response_model=CostAnalysisResponse)
def post_cost_analysis(
    req: CostAnalysisRequest,
    db: Session = Depends(get_db)
):
    return AnalyticsEngine.calculate_mobility_cost(db, req)


# --- 8. Data Quality Report ---
@router.get("/data-quality", response_model=DataQualityReport)
def get_data_quality(db: Session = Depends(get_db)):
    return AnalyticsEngine.get_data_quality_report(db)


# --- 9. ML Model Metrics ---
@router.get("/predictions/metrics")
def get_prediction_metrics():
    if predictor.metrics:
        return predictor.metrics
    raise HTTPException(status_code=404, detail="Model metrics not found. Please train models first.")


# --- 10. Predict Future Congestion ---
@router.post("/predictions", response_model=PredictionResponse)
def predict_traffic(
    req: PredictionRequest,
    db: Session = Depends(get_db)
):
    try:
        return predictor.predict(req, db)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")


# --- 11. AI / Rule-Based Insights Assistant ---
@router.post("/insights/query")
def query_insights_assistant(
    payload: dict,
    db: Session = Depends(get_db)
):
    query_text = payload.get("query", "")
    if not query_text:
        raise HTTPException(status_code=400, detail="Query cannot be empty.")
    return MobilityInsightsAssistant.answer_query(query_text, db)


# --- 12. Traffic Observations Explorer (Pagination & CSV Export) ---
@router.get("/traffic")
def get_traffic_observations(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=1000),
    segment_id: Optional[str] = None,
    congestion_level: Optional[str] = None,
    export_format: Optional[str] = Query(None, alias="format"),
    db: Session = Depends(get_db)
):
    query = db.query(TrafficObservation)
    if segment_id:
        query = query.filter(TrafficObservation.segment_id == segment_id)
    if congestion_level:
        query = query.filter(TrafficObservation.congestion_level == congestion_level.upper())

    total_records = query.count()

    if export_format == "csv":
        # Stream CSV export up to 5000 rows
        export_records = query.limit(5000).all()
        rows = [
            {
                "Observation_ID": r.id,
                "Segment_ID": r.segment_id,
                "Timestamp": r.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
                "Observed_Speed_kmh": r.observed_speed_kmh,
                "Free_Flow_Speed_kmh": r.free_flow_speed_kmh,
                "Delay_Minutes": r.delay_mins,
                "Congestion_Level": r.congestion_level,
                "Congestion_Index": r.congestion_index,
                "Vehicle_Count": r.vehicle_count,
                "Rainfall_mm": r.rainfall_mm,
                "Weather_Condition": r.weather_condition,
                "Data_Source": r.data_source
            }
            for r in export_records
        ]
        df_export = pd.DataFrame(rows)
        csv_buffer = io.StringIO()
        df_export.to_csv(csv_buffer, index=False)
        return Response(
            content=csv_buffer.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=bengaluru_traffic_observations.csv"}
        )

    # Paginated JSON response
    observations = query.order_by(TrafficObservation.timestamp.desc()).offset(skip).limit(limit).all()
    
    data = [
        {
            "id": r.id,
            "segment_id": r.segment_id,
            "timestamp": r.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
            "observed_speed_kmh": r.observed_speed_kmh,
            "free_flow_speed_kmh": r.free_flow_speed_kmh,
            "travel_time_mins": r.travel_time_mins,
            "free_flow_time_mins": r.free_flow_time_mins,
            "delay_mins": r.delay_mins,
            "congestion_level": r.congestion_level,
            "congestion_index": r.congestion_index,
            "vehicle_count": r.vehicle_count,
            "hour": r.hour,
            "day_of_week": r.day_of_week,
            "is_weekend": r.is_weekend,
            "is_peak_hour": r.is_peak_hour,
            "rainfall_mm": r.rainfall_mm,
            "temperature_c": r.temperature_c,
            "weather_condition": r.weather_condition,
            "data_source": r.data_source
        }
        for r in observations
    ]

    return {
        "total": total_records,
        "skip": skip,
        "limit": limit,
        "items": data
    }
