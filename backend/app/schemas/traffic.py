from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field

# --- Road Segments ---
class RoadSegmentResponse(BaseModel):
    segment_id: str
    name: str
    corridor: str
    road_type: str
    length_km: float
    free_flow_speed_kmh: float
    speed_limit_kmh: float
    lanes: int
    start_lat: float
    start_lng: float
    end_lat: float
    end_lng: float
    center_lat: float
    center_lng: float
    description: str

    class Config:
        from_attributes = True


# --- Traffic Observations ---
class TrafficObservationResponse(BaseModel):
    id: int
    segment_id: str
    timestamp: datetime
    observed_speed_kmh: float
    free_flow_speed_kmh: float
    travel_time_mins: float
    free_flow_time_mins: float
    delay_mins: float
    congestion_level: str
    congestion_index: float
    vehicle_count: int
    hour: int
    day_of_week: int
    is_weekend: bool
    is_peak_hour: bool
    rainfall_mm: float
    temperature_c: float
    weather_condition: str
    data_source: str

    class Config:
        from_attributes = True


# --- Overview KPIs ---
class CongestionDistribution(BaseModel):
    LOW: int
    MODERATE: int
    HIGH: int
    SEVERE: int

class CongestionPercentages(BaseModel):
    LOW: float
    MODERATE: float
    HIGH: float
    SEVERE: float

class OverviewKPIs(BaseModel):
    total_observations: int
    average_speed_kmh: float
    average_delay_mins: float
    total_corridors: int
    peak_congestion_hours: List[int]
    congestion_distribution: CongestionDistribution
    congestion_percentages: CongestionPercentages
    weekday_avg_speed_kmh: float
    weekend_avg_speed_kmh: float
    speed_drop_pct: float
    most_congested_corridor: str
    data_provenance_badge: str
    is_synthetic: bool


# --- Hotspots ---
class HotspotItem(BaseModel):
    segment_id: str
    name: str
    corridor: str
    length_km: float
    avg_speed_kmh: float
    free_flow_speed_kmh: float
    avg_delay_mins: float
    congestion_index: float
    primary_congestion_level: str
    severe_observations_pct: float
    center_lat: float
    center_lng: float
    start_lat: float
    start_lng: float
    end_lat: float
    end_lng: float


# --- Trends ---
class HourlyTrendItem(BaseModel):
    hour: int
    avg_speed_kmh: float
    avg_delay_mins: float
    avg_congestion_index: float
    weekday_speed_kmh: float
    weekend_speed_kmh: float


class DayOfWeekTrendItem(BaseModel):
    day_of_week: int
    day_name: str
    avg_speed_kmh: float
    avg_delay_mins: float
    avg_congestion_index: float


# --- Weather Impact ---
class WeatherImpactItem(BaseModel):
    condition: str
    avg_speed_kmh: float
    avg_delay_mins: float
    avg_congestion_index: float
    observation_count: int
    speed_impact_pct: float


# --- Cost Analysis ---
class CostAnalysisRequest(BaseModel):
    daily_commuters: int = Field(default=500000, description="Estimated total daily motorized commuters along analyzed corridors", ge=1000)
    avg_trips_per_day: float = Field(default=2.0, ge=1.0, le=4.0)
    fuel_price_inr: float = Field(default=103.00, ge=50.0, le=200.0)
    time_value_inr_hr: float = Field(default=180.00, ge=50.0, le=1000.0)
    two_wheeler_share_pct: float = Field(default=0.55, ge=0.0, le=1.0)
    four_wheeler_share_pct: float = Field(default=0.35, ge=0.0, le=1.0)
    bus_share_pct: float = Field(default=0.10, ge=0.0, le=1.0)
    modal_shift_target_pct: float = Field(default=0.15, description="Simulated percentage shift from private vehicles to public transit/Metro", ge=0.0, le=0.50)


class CostAnalysisResponse(BaseModel):
    assumptions_summary: Dict[str, Any]
    avg_delay_per_trip_mins: float
    daily_hours_lost: float
    daily_fuel_liters_wasted: float
    daily_fuel_cost_inr: float
    daily_economic_time_loss_inr: float
    daily_total_loss_inr: float
    monthly_fuel_cost_crores_inr: float
    monthly_time_loss_crores_inr: float
    monthly_total_cost_crores_inr: float
    annual_total_cost_crores_inr: float
    scenario_transit_shift: Dict[str, Any]


# --- AI Prediction Studio ---
class PredictionRequest(BaseModel):
    segment_id: str
    target_date: str = Field(description="Target date in YYYY-MM-DD format")
    hour: int = Field(ge=0, le=23, description="Hour of day (0-23)")
    rainfall_mm: float = Field(default=0.0, ge=0.0, le=150.0)
    weather_condition: str = Field(default="Clear")
    temperature_c: float = Field(default=26.0, ge=10.0, le=45.0)


class PredictionResponse(BaseModel):
    segment_id: str
    segment_name: str
    corridor: str
    target_timestamp: str
    predicted_congestion_level: str  # LOW, MODERATE, HIGH, SEVERE
    predicted_speed_kmh: float
    free_flow_speed_kmh: float
    predicted_delay_mins: float
    confidence_score: float
    model_version: str
    model_name: str
    contributing_factors: List[Dict[str, Any]]
    evaluation_benchmark: Dict[str, Any]
    disclaimer: str


# --- Model Metrics ---
class ModelEvaluationMetrics(BaseModel):
    model_name: str
    model_type: str
    validation_strategy: str
    test_sample_size: int
    train_sample_size: int
    classification_metrics: Dict[str, Any]
    regression_metrics: Dict[str, Any]
    baseline_comparison: Dict[str, Any]
    feature_importances: List[Dict[str, Any]]
    confusion_matrix: Dict[str, Any]
    trained_at: str


# --- Data Quality ---
class DataQualityReport(BaseModel):
    total_records: int
    total_segments: int
    date_range_start: str
    date_range_end: str
    missing_values: Dict[str, int]
    duplicate_records: int
    geographic_bounds_valid: bool
    speed_bounds_valid: bool
    delay_bounds_valid: bool
    outliers_flagged: Dict[str, int]
    data_source_provenance: List[Dict[str, Any]]
    quality_score_pct: float
