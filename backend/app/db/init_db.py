"""
Database Initialization and Ingestion Pipeline
=============================================
Creates tables in SQLite (traffic_mobility.db) and seeds road segments,
traffic observations, weather records, and provenance metadata.
"""

import sys
from pathlib import Path
from datetime import datetime
import pandas as pd

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.db.base import Base, engine, SessionLocal
from backend.app.db.models import (
    RoadSegment, TrafficObservation, WeatherObservation, DataSourceMetadata, PredictionLog
)
from backend.app.core.config import settings

def init_database(drop_existing: bool = False):
    print("=" * 60)
    print("INITIALIZING BENGALURU MOBILITY INTELLIGENCE DATABASE")
    print(f"Target Database: {settings.DATABASE_URL}")
    print("=" * 60)

    if drop_existing:
        print("Dropping existing tables...")
        Base.metadata.drop_all(bind=engine)

    print("Creating database schema...")
    Base.metadata.create_all(bind=engine)
    print("Schema created successfully.")

    db = SessionLocal()
    try:
        # Check if already seeded
        existing_segments = db.query(RoadSegment).count()
        if existing_segments > 0 and not drop_existing:
            print(f"Database already contains {existing_segments} segments and {db.query(TrafficObservation).count()} observations.")
            return

        # 1. Ingest Road Segments
        segments_csv = settings.DATA_RAW_DIR / "bengaluru_road_segments.csv"
        if not segments_csv.exists():
            raise FileNotFoundError(f"Missing {segments_csv}. Run scripts/generate_bengaluru_data.py first.")

        df_segments = pd.read_csv(segments_csv)
        print(f"Ingesting {len(df_segments)} road segments...")
        for _, row in df_segments.iterrows():
            segment = RoadSegment(
                segment_id=row["segment_id"],
                name=row["name"],
                corridor=row["corridor"],
                road_type=row["road_type"],
                length_km=float(row["length_km"]),
                free_flow_speed_kmh=float(row["free_flow_speed_kmh"]),
                speed_limit_kmh=float(row["speed_limit_kmh"]),
                lanes=int(row["lanes"]),
                start_lat=float(row["start_lat"]),
                start_lng=float(row["start_lng"]),
                end_lat=float(row["end_lat"]),
                end_lng=float(row["end_lng"]),
                center_lat=float(row["center_lat"]),
                center_lng=float(row["center_lng"]),
                description=str(row.get("description", ""))
            )
            db.add(segment)
        db.commit()
        print("-> Road segments committed.")

        # 2. Ingest Metadata
        meta_csv = settings.DATA_RAW_DIR / "data_provenance_metadata.csv"
        if meta_csv.exists():
            df_meta = pd.read_csv(meta_csv)
            print(f"Ingesting {len(df_meta)} metadata records...")
            for _, row in df_meta.iterrows():
                meta = DataSourceMetadata(
                    source_name=row["source_name"],
                    description=row["description"],
                    record_count=int(row["record_count"]),
                    date_range_start=str(row["date_range_start"]),
                    date_range_end=str(row["date_range_end"]),
                    license=str(row["license"]),
                    is_synthetic=bool(row["is_synthetic"]),
                    provenance_notes=str(row.get("provenance_notes", ""))
                )
                db.add(meta)
            db.commit()
            print("-> Metadata committed.")

        # 3. Ingest Weather Observations
        weather_csv = settings.DATA_RAW_DIR / "bengaluru_weather.csv"
        if weather_csv.exists():
            df_weather = pd.read_csv(weather_csv)
            print(f"Ingesting {len(df_weather)} weather observations...")
            weather_objs = []
            for _, row in df_weather.iterrows():
                ts = datetime.strptime(str(row["timestamp"]), "%Y-%m-%d %H:%M:%S")
                weather_objs.append(WeatherObservation(
                    timestamp=ts,
                    location_area="Bengaluru Urban",
                    temperature_c=float(row["temperature_c"]),
                    rainfall_mm=float(row["rainfall_mm"]),
                    humidity_pct=float(row["humidity_pct"]),
                    visibility_km=float(row["visibility_km"]),
                    weather_condition=str(row["weather_condition"])
                ))
            db.bulk_save_objects(weather_objs)
            db.commit()
            print("-> Weather records committed.")

        # 4. Ingest Traffic Observations in chunks
        traffic_csv = settings.DATA_RAW_DIR / "bengaluru_traffic_observations.csv"
        if not traffic_csv.exists():
            raise FileNotFoundError(f"Missing {traffic_csv}.")

        df_traffic = pd.read_csv(traffic_csv)
        print(f"Ingesting {len(df_traffic)} traffic observations in batches...")
        
        batch_size = 2000
        total_rows = len(df_traffic)
        
        for i in range(0, total_rows, batch_size):
            batch = df_traffic.iloc[i:i + batch_size]
            obs_objs = []
            for _, row in batch.iterrows():
                ts = datetime.strptime(str(row["timestamp"]), "%Y-%m-%d %H:%M:%S")
                obs_objs.append(TrafficObservation(
                    segment_id=row["segment_id"],
                    timestamp=ts,
                    observed_speed_kmh=float(row["observed_speed_kmh"]),
                    free_flow_speed_kmh=float(row["free_flow_speed_kmh"]),
                    travel_time_mins=float(row["travel_time_mins"]),
                    free_flow_time_mins=float(row["free_flow_time_mins"]),
                    delay_mins=float(row["delay_mins"]),
                    congestion_level=str(row["congestion_level"]),
                    congestion_index=float(row["congestion_index"]),
                    vehicle_count=int(row["vehicle_count"]),
                    hour=int(row["hour"]),
                    day_of_week=int(row["day_of_week"]),
                    is_weekend=bool(row["is_weekend"]),
                    is_peak_hour=bool(row["is_peak_hour"]),
                    rainfall_mm=float(row["rainfall_mm"]),
                    temperature_c=float(row["temperature_c"]),
                    weather_condition=str(row["weather_condition"]),
                    data_source=str(row["data_source"])
                ))
            db.bulk_save_objects(obs_objs)
            db.commit()
            print(f"   Batch {min(i + batch_size, total_rows)}/{total_rows} inserted...")

        print("-> All traffic observations successfully committed.")
        print(f"Total Segments: {db.query(RoadSegment).count()}")
        print(f"Total Traffic Observations: {db.query(TrafficObservation).count()}")
        print(f"Total Weather Records: {db.query(WeatherObservation).count()}")
        print("DATABASE INITIALIZATION COMPLETE.")
    finally:
        db.close()

if __name__ == "__main__":
    init_database(drop_existing=True)
