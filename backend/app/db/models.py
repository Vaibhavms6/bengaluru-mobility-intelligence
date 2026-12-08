from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Index, Text
)
from sqlalchemy.orm import relationship
from backend.app.db.base import Base

class RoadSegment(Base):
    __tablename__ = "road_segments"

    id = Column(Integer, primary_key=True, index=True)
    segment_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    corridor = Column(String(100), index=True, nullable=False)
    road_type = Column(String(50), default="Arterial")
    length_km = Column(Float, nullable=False)
    free_flow_speed_kmh = Column(Float, nullable=False)
    speed_limit_kmh = Column(Float, nullable=False)
    lanes = Column(Integer, default=3)
    start_lat = Column(Float, nullable=False)
    start_lng = Column(Float, nullable=False)
    end_lat = Column(Float, nullable=False)
    end_lng = Column(Float, nullable=False)
    center_lat = Column(Float, nullable=False)
    center_lng = Column(Float, nullable=False)
    description = Column(String(255), default="")

    observations = relationship("TrafficObservation", back_populates="segment", cascade="all, delete-orphan")


class TrafficObservation(Base):
    __tablename__ = "traffic_observations"

    id = Column(Integer, primary_key=True, index=True)
    segment_id = Column(String(50), ForeignKey("road_segments.segment_id"), index=True, nullable=False)
    timestamp = Column(DateTime, index=True, nullable=False)
    observed_speed_kmh = Column(Float, nullable=False)
    free_flow_speed_kmh = Column(Float, nullable=False)
    travel_time_mins = Column(Float, nullable=False)
    free_flow_time_mins = Column(Float, nullable=False)
    delay_mins = Column(Float, nullable=False)
    congestion_level = Column(String(20), index=True, nullable=False)  # LOW, MODERATE, HIGH, SEVERE
    congestion_index = Column(Float, nullable=False)  # 0 to 100 scale
    vehicle_count = Column(Integer, default=0)
    hour = Column(Integer, index=True, nullable=False)
    day_of_week = Column(Integer, index=True, nullable=False)  # 0=Monday, 6=Sunday
    is_weekend = Column(Boolean, default=False)
    is_peak_hour = Column(Boolean, default=False)
    rainfall_mm = Column(Float, default=0.0)
    temperature_c = Column(Float, default=26.0)
    weather_condition = Column(String(50), default="Clear")
    data_source = Column(String(50), default="CALIBRATED_BENCHMARK")

    segment = relationship("RoadSegment", back_populates="observations")

    __table_args__ = (
        Index("idx_segment_timestamp", "segment_id", "timestamp"),
        Index("idx_congestion_hour", "congestion_level", "hour"),
    )


class WeatherObservation(Base):
    __tablename__ = "weather_observations"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, index=True, nullable=False)
    location_area = Column(String(100), default="Bengaluru Urban")
    temperature_c = Column(Float, nullable=False)
    rainfall_mm = Column(Float, default=0.0)
    humidity_pct = Column(Float, default=65.0)
    visibility_km = Column(Float, default=10.0)
    weather_condition = Column(String(50), default="Clear")


class PredictionLog(Base):
    __tablename__ = "prediction_logs"

    id = Column(Integer, primary_key=True, index=True)
    segment_id = Column(String(50), index=True, nullable=False)
    target_timestamp = Column(DateTime, nullable=False)
    predicted_congestion_level = Column(String(20), nullable=False)
    predicted_speed_kmh = Column(Float, nullable=False)
    predicted_delay_mins = Column(Float, nullable=False)
    confidence_score = Column(Float, default=0.85)
    model_version = Column(String(50), default="rf_v1.0")
    model_type = Column(String(50), default="RandomForestClassifier")
    features_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class DataSourceMetadata(Base):
    __tablename__ = "data_source_metadata"

    id = Column(Integer, primary_key=True, index=True)
    source_name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=False)
    record_count = Column(Integer, default=0)
    date_range_start = Column(String(50), nullable=False)
    date_range_end = Column(String(50), nullable=False)
    license = Column(String(100), default="Open Data / Academic Research")
    is_synthetic = Column(Boolean, default=False)
    provenance_notes = Column(Text, default="")
