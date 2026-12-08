"""
Automated Test Suite for Bengaluru Mobility Intelligence Backend
===============================================================
Tests data ingestion, analytics calculations, ML prediction service,
and FastAPI REST endpoints.
"""

import sys
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.main import app
from backend.app.db.base import SessionLocal
from backend.app.db.models import RoadSegment, TrafficObservation
from backend.app.analytics.engine import AnalyticsEngine
from backend.app.schemas.traffic import CostAnalysisRequest, PredictionRequest
from backend.app.ml.predict import predictor

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    db = SessionLocal()
    yield db
    db.close()

# --- 1. Database Model & Ingestion Tests ---
def test_database_has_segments(db_session):
    segments = db_session.query(RoadSegment).all()
    assert len(segments) >= 12, "Expected at least 12 Bengaluru road corridors"
    sample = segments[0]
    assert sample.segment_id is not None
    assert sample.start_lat > 12.0 and sample.start_lat < 14.0, "Latitude should be within Bengaluru region"
    assert sample.start_lng > 77.0 and sample.start_lng < 78.5, "Longitude should be within Bengaluru region"

def test_database_has_observations(db_session):
    obs_count = db_session.query(TrafficObservation).count()
    assert obs_count > 1000, f"Expected thousands of observations, got {obs_count}"

# --- 2. Analytics Engine Tests ---
def test_overview_kpis(db_session):
    kpis = AnalyticsEngine.get_overview_kpis(db_session)
    assert kpis.total_observations > 0
    assert kpis.average_speed_kmh > 0.0
    assert kpis.average_delay_mins >= 0.0
    assert len(kpis.peak_congestion_hours) > 0
    assert kpis.congestion_percentages.LOW + kpis.congestion_percentages.MODERATE + \
           kpis.congestion_percentages.HIGH + kpis.congestion_percentages.SEVERE == pytest.approx(100.0, abs=1.0)

def test_hotspots_ranking(db_session):
    hotspots = AnalyticsEngine.get_hotspots(db_session)
    assert len(hotspots) >= 12
    # Verify sorted descending by congestion index
    for i in range(len(hotspots) - 1):
        assert hotspots[i].congestion_index >= hotspots[i + 1].congestion_index

def test_trends_computation(db_session):
    trends = AnalyticsEngine.get_trends(db_session)
    assert "hourly_trends" in trends
    assert len(trends["hourly_trends"]) == 24
    assert "day_of_week_trends" in trends
    assert len(trends["day_of_week_trends"]) == 7

def test_mobility_cost_calculation(db_session):
    req = CostAnalysisRequest(
        daily_commuters=500000,
        fuel_price_inr=103.0,
        time_value_inr_hr=180.0,
        modal_shift_target_pct=0.15
    )
    res = AnalyticsEngine.calculate_mobility_cost(db_session, req)
    assert res.daily_fuel_liters_wasted > 0
    assert res.monthly_fuel_cost_crores_inr > 0
    assert res.monthly_total_cost_crores_inr > 0
    assert res.scenario_transit_shift["monthly_total_savings_crores_inr"] > 0

# --- 3. Machine Learning Prediction Tests ---
def test_ml_models_ready():
    assert predictor.is_ready() is True

def test_ml_prediction_valid_request(db_session):
    pred_req = PredictionRequest(
        segment_id="BLR_ORR_BELLANDUR",
        target_date="2026-10-25",
        hour=9,
        rainfall_mm=12.5,
        weather_condition="Rain",
        temperature_c=24.0
    )
    result = predictor.predict(pred_req, db_session)
    assert result.predicted_congestion_level in ["LOW", "MODERATE", "HIGH", "SEVERE"]
    assert result.predicted_speed_kmh > 0
    assert result.predicted_delay_mins >= 0
    assert result.confidence_score >= 0.0 and result.confidence_score <= 1.0
    assert len(result.contributing_factors) > 0

def test_ml_prediction_invalid_segment(db_session):
    invalid_req = PredictionRequest(
        segment_id="NON_EXISTENT_SEGMENT_123",
        target_date="2026-10-25",
        hour=9
    )
    with pytest.raises(ValueError):
        predictor.predict(invalid_req, db_session)

# --- 4. FastAPI REST Endpoints Tests ---
def test_api_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database_connected"] is True
    assert data["ml_models_ready"] is True

def test_api_overview():
    response = client.get("/api/overview")
    assert response.status_code == 200
    data = response.json()
    assert "total_observations" in data
    assert "average_speed_kmh" in data
    assert "congestion_distribution" in data

def test_api_segments():
    response = client.get("/api/segments")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 12

def test_api_hotspots():
    response = client.get("/api/hotspots")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 12

def test_api_trends():
    response = client.get("/api/trends")
    assert response.status_code == 200
    data = response.json()
    assert "hourly_trends" in data
    assert len(data["hourly_trends"]) == 24

def test_api_weather_impact():
    response = client.get("/api/weather-impact")
    assert response.status_code == 200
    data = response.json()
    assert "conditions" in data
    assert "correlation_analysis" in data

def test_api_cost_analysis():
    payload = {
        "daily_commuters": 400000,
        "fuel_price_inr": 103.0,
        "time_value_inr_hr": 180.0,
        "modal_shift_target_pct": 0.20
    }
    response = client.post("/api/cost-analysis", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "daily_fuel_liters_wasted" in data
    assert "monthly_total_cost_crores_inr" in data

def test_api_data_quality():
    response = client.get("/api/data-quality")
    assert response.status_code == 200
    data = response.json()
    assert data["total_records"] > 0
    assert data["geographic_bounds_valid"] is True
    assert data["quality_score_pct"] >= 90.0

def test_api_prediction_post():
    payload = {
        "segment_id": "BLR_SILKBOARD_HSR",
        "target_date": "2026-10-22",
        "hour": 18,
        "rainfall_mm": 5.0,
        "weather_condition": "Rain"
    }
    response = client.post("/api/predictions", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["segment_id"] == "BLR_SILKBOARD_HSR"
    assert data["predicted_congestion_level"] in ["LOW", "MODERATE", "HIGH", "SEVERE"]
    assert "contributing_factors" in data

def test_api_insights_assistant():
    payload = {"query": "Which corridor has the highest traffic congestion?"}
    response = client.post("/api/insights/query", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data
    assert len(data["answer"]) > 50

def test_api_traffic_csv_export():
    response = client.get("/api/traffic?format=csv")
    assert response.status_code == 200
    assert response.headers["content-type"] == "text/csv; charset=utf-8"
    assert "Observation_ID" in response.text

def test_api_live_status():
    response = client.get("/api/live/status")
    assert response.status_code == 200
    data = response.json()
    assert data["is_live"] is True
    assert data["data_source"] in ["LIVE_CALIBRATED_STREAM", "LIVE_TOMTOM_FLOW_API"]
    assert "citywide_summary" in data
    assert "corridors" in data
    assert len(data["corridors"]) >= 12
    assert "average_speed_kmh" in data["citywide_summary"]

def test_api_live_refresh(db_session):
    before_ids = {
        r[0] for r in db_session.query(TrafficObservation.id).filter(TrafficObservation.data_source == "LIVE_STREAM").all()
    }
    response = client.post("/api/live/refresh")
    assert response.status_code == 200
    data = response.json()
    assert data["is_live"] is True
    assert len(data["corridors"]) >= 12

    # Clean up test-inserted LIVE_STREAM rows so the portfolio DB stays pristine
    cleanup_q = db_session.query(TrafficObservation).filter(
        TrafficObservation.data_source == "LIVE_STREAM"
    )
    if before_ids:
        cleanup_q = cleanup_q.filter(~TrafficObservation.id.in_(before_ids))
    cleanup_q.delete(synchronize_session=False)
    db_session.commit()

def test_api_overview_corridor_filter_and_empty_state():
    full_resp = client.get("/api/overview")
    assert full_resp.status_code == 200
    full_data = full_resp.json()

    corr_resp = client.get("/api/overview", params={"corridor": "Outer Ring Road IT Corridor"})
    assert corr_resp.status_code == 200
    corr_data = corr_resp.json()
    assert 0 < corr_data["total_observations"] < full_data["total_observations"]
    assert corr_data["total_corridors"] == 1
    assert corr_data["most_congested_corridor"] == "Outer Ring Road IT Corridor"
    dist = corr_data["congestion_distribution"]
    assert dist["LOW"] + dist["MODERATE"] + dist["HIGH"] + dist["SEVERE"] == corr_data["total_observations"]

    empty_resp = client.get("/api/overview", params={"corridor": "NonExistentCorridor"})
    assert empty_resp.status_code == 200
    empty_data = empty_resp.json()
    assert empty_data["total_observations"] == 0
    assert empty_data["average_speed_kmh"] == 0.0

def test_api_predictions_metrics_and_validation():
    metrics_resp = client.get("/api/predictions/metrics")
    assert metrics_resp.status_code == 200
    m = metrics_resp.json()
    assert "classification_metrics" in m
    assert "regression_metrics" in m
    assert "baseline_comparison" in m

    bad_hour = client.post("/api/predictions", json={
        "segment_id": "BLR_SILKBOARD_HSR",
        "target_date": "2026-12-10",
        "hour": 25
    })
    assert bad_hour.status_code == 422

    bad_seg = client.post("/api/predictions", json={
        "segment_id": "UNKNOWN_SEG",
        "target_date": "2026-12-10",
        "hour": 9
    })
    assert bad_seg.status_code == 400
