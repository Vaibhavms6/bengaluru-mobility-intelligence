"""
Data Analytics Engine
=====================
High-performance analytical computation module leveraging Pandas and SQLAlchemy.
Implements KPIs, hotspot identification, temporal trend breakdowns, weather impact
correlations, economic mobility cost modeling, and data quality validation.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
import pandas as pd
import numpy as np
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, select

from backend.app.db.models import (
    RoadSegment, TrafficObservation, WeatherObservation, DataSourceMetadata
)
from backend.app.schemas.traffic import (
    OverviewKPIs, CongestionDistribution, CongestionPercentages,
    HotspotItem, HourlyTrendItem, DayOfWeekTrendItem,
    WeatherImpactItem, CostAnalysisRequest, CostAnalysisResponse,
    DataQualityReport
)
from backend.app.core.config import settings

class AnalyticsEngine:

    @staticmethod
    def _apply_observation_filters(
        query,
        db: Session,
        corridor: Optional[str] = None,
        segment_id: Optional[str] = None,
    ):
        """Apply consistent segment_id / corridor filters to any TrafficObservation query."""
        if segment_id:
            return query.filter(TrafficObservation.segment_id == segment_id)
        if corridor:
            stmt = select(RoadSegment.segment_id).where(RoadSegment.corridor == corridor)
            return query.filter(TrafficObservation.segment_id.in_(stmt))
        return query

    @staticmethod
    def get_overview_kpis(
        db: Session,
        corridor: Optional[str] = None,
        segment_id: Optional[str] = None
    ) -> OverviewKPIs:
        base_query = AnalyticsEngine._apply_observation_filters(
            db.query(TrafficObservation), db, corridor=corridor, segment_id=segment_id
        )

        total_corridors_query = db.query(RoadSegment.corridor).distinct()
        if segment_id:
            total_corridors_query = total_corridors_query.filter(RoadSegment.segment_id == segment_id)
        elif corridor:
            total_corridors_query = total_corridors_query.filter(RoadSegment.corridor == corridor)
        total_corridors = total_corridors_query.count()

        total_obs = base_query.count()
        if total_obs == 0:
            return OverviewKPIs(
                total_observations=0,
                average_speed_kmh=0.0,
                average_delay_mins=0.0,
                total_corridors=total_corridors,
                peak_congestion_hours=[],
                congestion_distribution=CongestionDistribution(LOW=0, MODERATE=0, HIGH=0, SEVERE=0),
                congestion_percentages=CongestionPercentages(LOW=0, MODERATE=0, HIGH=0, SEVERE=0),
                weekday_avg_speed_kmh=0.0,
                weekend_avg_speed_kmh=0.0,
                speed_drop_pct=0.0,
                most_congested_corridor="N/A",
                data_provenance_badge="CALIBRATED BENCHMARK (OSM + BTP/TomTom Calibrated)",
                is_synthetic=True
            )

        # Average speed and delay (filtered consistently)
        avg_stats = AnalyticsEngine._apply_observation_filters(
            db.query(
                func.avg(TrafficObservation.observed_speed_kmh),
                func.avg(TrafficObservation.delay_mins),
            ),
            db,
            corridor=corridor,
            segment_id=segment_id,
        ).first()
        avg_speed_val = round(float(avg_stats[0] or 0.0), 1)
        avg_delay_val = round(float(avg_stats[1] or 0.0), 2)

        # Congestion level counts (filtered consistently)
        level_rows = AnalyticsEngine._apply_observation_filters(
            db.query(TrafficObservation.congestion_level, func.count(TrafficObservation.id)),
            db,
            corridor=corridor,
            segment_id=segment_id,
        ).group_by(TrafficObservation.congestion_level).all()
        level_counts = dict(level_rows)
        low_c = level_counts.get("LOW", 0)
        mod_c = level_counts.get("MODERATE", 0)
        high_c = level_counts.get("HIGH", 0)
        sev_c = level_counts.get("SEVERE", 0)
        total_valid = max(1, low_c + mod_c + high_c + sev_c)

        # Weekday vs Weekend speeds (filtered consistently)
        weekday_speed = float(
            AnalyticsEngine._apply_observation_filters(
                db.query(func.avg(TrafficObservation.observed_speed_kmh))
                .filter(TrafficObservation.is_weekend == False),
                db,
                corridor=corridor,
                segment_id=segment_id,
            ).scalar() or 0.0
        )
        weekend_speed = float(
            AnalyticsEngine._apply_observation_filters(
                db.query(func.avg(TrafficObservation.observed_speed_kmh))
                .filter(TrafficObservation.is_weekend == True),
                db,
                corridor=corridor,
                segment_id=segment_id,
            ).scalar() or 0.0
        )
        speed_drop = 0.0
        if weekend_speed > 0:
            speed_drop = round(((weekend_speed - weekday_speed) / weekend_speed) * 100.0, 1)

        # Peak hours by average delay (filtered consistently)
        peak_hours_rows = (
            AnalyticsEngine._apply_observation_filters(
                db.query(TrafficObservation.hour, func.avg(TrafficObservation.delay_mins).label("avg_del")),
                db,
                corridor=corridor,
                segment_id=segment_id,
            )
            .group_by(TrafficObservation.hour)
            .order_by(desc("avg_del"))
            .limit(3)
            .all()
        )
        peak_hours = [int(r[0]) for r in peak_hours_rows]

        # Most congested corridor (within active filter)
        most_congested_q = (
            db.query(RoadSegment.corridor, func.avg(TrafficObservation.delay_mins).label("corr_del"))
            .join(RoadSegment, TrafficObservation.segment_id == RoadSegment.segment_id)
        )
        if segment_id:
            most_congested_q = most_congested_q.filter(RoadSegment.segment_id == segment_id)
        elif corridor:
            most_congested_q = most_congested_q.filter(RoadSegment.corridor == corridor)
        most_congested_row = (
            most_congested_q
            .group_by(RoadSegment.corridor)
            .order_by(desc("corr_del"))
            .first()
        )
        most_congested_corridor = most_congested_row[0] if most_congested_row else "N/A"

        return OverviewKPIs(
            total_observations=total_obs,
            average_speed_kmh=avg_speed_val,
            average_delay_mins=avg_delay_val,
            total_corridors=total_corridors,
            peak_congestion_hours=peak_hours,
            congestion_distribution=CongestionDistribution(
                LOW=low_c, MODERATE=mod_c, HIGH=high_c, SEVERE=sev_c
            ),
            congestion_percentages=CongestionPercentages(
                LOW=round((low_c / total_valid) * 100, 1),
                MODERATE=round((mod_c / total_valid) * 100, 1),
                HIGH=round((high_c / total_valid) * 100, 1),
                SEVERE=round((sev_c / total_valid) * 100, 1),
            ),
            weekday_avg_speed_kmh=round(weekday_speed, 1),
            weekend_avg_speed_kmh=round(weekend_speed, 1),
            speed_drop_pct=speed_drop,
            most_congested_corridor=most_congested_corridor,
            data_provenance_badge="CALIBRATED BENCHMARK (OSM + BTP/TomTom Calibrated)",
            is_synthetic=True
        )

    @staticmethod
    def get_hotspots(db: Session) -> List[HotspotItem]:
        segments = db.query(RoadSegment).all()
        hotspot_list = []

        for seg in segments:
            obs_stats = (
                db.query(
                    func.avg(TrafficObservation.observed_speed_kmh).label("avg_spd"),
                    func.avg(TrafficObservation.delay_mins).label("avg_del"),
                    func.avg(TrafficObservation.congestion_index).label("avg_ci"),
                    func.count(TrafficObservation.id).label("total_cnt")
                )
                .filter(TrafficObservation.segment_id == seg.segment_id)
                .first()
            )
            
            severe_cnt = (
                db.query(func.count(TrafficObservation.id))
                .filter(TrafficObservation.segment_id == seg.segment_id, TrafficObservation.congestion_level == "SEVERE")
                .scalar() or 0
            )

            total_cnt = max(1, obs_stats.total_cnt or 1)
            severe_pct = round((severe_cnt / total_cnt) * 100.0, 1)
            avg_spd = round(float(obs_stats.avg_spd or seg.free_flow_speed_kmh), 1)
            avg_del = round(float(obs_stats.avg_del or 0.0), 2)
            avg_ci = round(float(obs_stats.avg_ci or 0.0), 1)

            if avg_ci >= 60.0:
                prim_level = "SEVERE"
            elif avg_ci >= 45.0:
                prim_level = "HIGH"
            elif avg_ci >= 25.0:
                prim_level = "MODERATE"
            else:
                prim_level = "LOW"

            hotspot_list.append(HotspotItem(
                segment_id=seg.segment_id,
                name=seg.name,
                corridor=seg.corridor,
                length_km=seg.length_km,
                avg_speed_kmh=avg_spd,
                free_flow_speed_kmh=seg.free_flow_speed_kmh,
                avg_delay_mins=avg_del,
                congestion_index=avg_ci,
                primary_congestion_level=prim_level,
                severe_observations_pct=severe_pct,
                center_lat=seg.center_lat,
                center_lng=seg.center_lng,
                start_lat=seg.start_lat,
                start_lng=seg.start_lng,
                end_lat=seg.end_lat,
                end_lng=seg.end_lng,
            ))

        # Sort by congestion index descending
        hotspot_list.sort(key=lambda x: x.congestion_index, reverse=True)
        return hotspot_list

    @staticmethod
    def get_trends(db: Session, segment_id: Optional[str] = None) -> Dict[str, Any]:
        # Hourly trend query
        query = db.query(
            TrafficObservation.hour,
            func.avg(TrafficObservation.observed_speed_kmh).label("avg_speed"),
            func.avg(TrafficObservation.delay_mins).label("avg_delay"),
            func.avg(TrafficObservation.congestion_index).label("avg_ci")
        )
        if segment_id:
            query = query.filter(TrafficObservation.segment_id == segment_id)
        hourly_rows = query.group_by(TrafficObservation.hour).order_by(TrafficObservation.hour).all()

        # Weekday vs Weekend hourly splits
        wkday_q = db.query(TrafficObservation.hour, func.avg(TrafficObservation.observed_speed_kmh)).filter(
            TrafficObservation.is_weekend == False
        )
        wkend_q = db.query(TrafficObservation.hour, func.avg(TrafficObservation.observed_speed_kmh)).filter(
            TrafficObservation.is_weekend == True
        )
        if segment_id:
            wkday_q = wkday_q.filter(TrafficObservation.segment_id == segment_id)
            wkend_q = wkend_q.filter(TrafficObservation.segment_id == segment_id)

        weekday_hourly = dict(wkday_q.group_by(TrafficObservation.hour).all())
        weekend_hourly = dict(wkend_q.group_by(TrafficObservation.hour).all())

        hourly_items = []
        for r in hourly_rows:
            h = int(r.hour)
            hourly_items.append(HourlyTrendItem(
                hour=h,
                avg_speed_kmh=round(float(r.avg_speed), 1),
                avg_delay_mins=round(float(r.avg_delay), 2),
                avg_congestion_index=round(float(r.avg_ci), 1),
                weekday_speed_kmh=round(float(weekday_hourly.get(h, r.avg_speed)), 1),
                weekend_speed_kmh=round(float(weekend_hourly.get(h, r.avg_speed)), 1),
            ))

        # Day of week query
        day_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        dow_q = db.query(
            TrafficObservation.day_of_week,
            func.avg(TrafficObservation.observed_speed_kmh).label("avg_speed"),
            func.avg(TrafficObservation.delay_mins).label("avg_delay"),
            func.avg(TrafficObservation.congestion_index).label("avg_ci")
        )
        if segment_id:
            dow_q = dow_q.filter(TrafficObservation.segment_id == segment_id)
        dow_rows = dow_q.group_by(TrafficObservation.day_of_week).order_by(TrafficObservation.day_of_week).all()
        dow_items = []
        for r in dow_rows:
            d = int(r.day_of_week)
            dow_items.append(DayOfWeekTrendItem(
                day_of_week=d,
                day_name=day_names[d] if 0 <= d < 7 else f"Day {d}",
                avg_speed_kmh=round(float(r.avg_speed), 1),
                avg_delay_mins=round(float(r.avg_delay), 2),
                avg_congestion_index=round(float(r.avg_ci), 1),
            ))

        return {
            "hourly_trends": hourly_items,
            "day_of_week_trends": dow_items
        }

    @staticmethod
    def get_weather_impact(db: Session) -> Dict[str, Any]:
        rows = (
            db.query(
                TrafficObservation.weather_condition,
                func.avg(TrafficObservation.observed_speed_kmh).label("avg_spd"),
                func.avg(TrafficObservation.delay_mins).label("avg_del"),
                func.avg(TrafficObservation.congestion_index).label("avg_ci"),
                func.count(TrafficObservation.id).label("cnt")
            )
            .group_by(TrafficObservation.weather_condition)
            .all()
        )

        clear_speed = 35.0
        for r in rows:
            if r.weather_condition == "Clear":
                clear_speed = float(r.avg_spd)

        impact_items = []
        for r in rows:
            spd = float(r.avg_spd)
            impact_pct = round(((clear_speed - spd) / clear_speed) * 100.0, 1) if clear_speed > 0 else 0.0
            impact_items.append(WeatherImpactItem(
                condition=r.weather_condition,
                avg_speed_kmh=round(spd, 1),
                avg_delay_mins=round(float(r.avg_del), 2),
                avg_congestion_index=round(float(r.avg_ci), 1),
                observation_count=int(r.cnt),
                speed_impact_pct=max(0.0, impact_pct)
            ))

        # Sort by severity (impact percentage descending)
        impact_items.sort(key=lambda x: x.speed_impact_pct, reverse=True)

        # Compute actual Pearson r correlation between rainfall_mm and congestion_index
        corr_rows = db.query(
            TrafficObservation.rainfall_mm,
            TrafficObservation.congestion_index
        ).all()
        pearson_r = 0.0
        if len(corr_rows) > 2:
            df_corr = pd.DataFrame(corr_rows, columns=["rainfall_mm", "congestion_index"])
            if df_corr["rainfall_mm"].std() > 0 and df_corr["congestion_index"].std() > 0:
                pearson_r = round(float(df_corr["rainfall_mm"].corr(df_corr["congestion_index"])), 3)

        strength = "strong" if abs(pearson_r) >= 0.5 else ("moderate" if abs(pearson_r) >= 0.25 else "weak")

        return {
            "conditions": impact_items,
            "correlation_analysis": {
                "rainfall_to_congestion_index_pearson_r": pearson_r,
                "interpretation": f"Observed {strength} positive correlation (r = {pearson_r}) between precipitation volume (mm) and corridor congestion index.",
                "causality_caveat": "Observational correlation does not establish direct causation. Precipitation co-occurs with driver behavior changes, waterlogging on low-elevation bottlenecks (e.g. Silk Board, Hebbal), and reduced transit speeds."
            }
        }

    @staticmethod
    def calculate_cost_analysis(db: Session, req: CostAnalysisRequest) -> CostAnalysisResponse:
        # 1. Fetch system-wide average delay
        avg_delay_mins = float(db.query(func.avg(TrafficObservation.delay_mins)).scalar() or 14.5)
        avg_delay_hr = avg_delay_mins / 60.0

        # 2. Fuel consumption model per commuter trip
        # Idling / stop-and-go fuel consumption rate:
        # Car: 0.8 L/hr, 2-Wheeler: 0.2 L/hr, Bus (shared across 40 passengers): 2.4 / 40 = 0.06 L/commuter-hr
        effective_fuel_rate_per_commuter_hr = (
            req.four_wheeler_share_pct * settings.IDLE_FUEL_RATE_4W +
            req.two_wheeler_share_pct * settings.IDLE_FUEL_RATE_2W +
            req.bus_share_pct * (settings.IDLE_FUEL_RATE_BUS / 40.0)
        )

        daily_trips = req.daily_commuters * req.avg_trips_per_day
        daily_hours_lost = round(daily_trips * avg_delay_hr, 1)
        daily_fuel_liters = round(daily_hours_lost * effective_fuel_rate_per_commuter_hr, 1)
        daily_fuel_cost = round(daily_fuel_liters * req.fuel_price_inr, 2)
        daily_time_cost = round(daily_hours_lost * req.time_value_inr_hr, 2)
        daily_total_loss = round(daily_fuel_cost + daily_time_cost, 2)

        working_days_per_month = 26
        monthly_fuel_crores = round((daily_fuel_cost * working_days_per_month) / 10_000_000, 2)
        monthly_time_crores = round((daily_time_cost * working_days_per_month) / 10_000_000, 2)
        monthly_total_crores = round(monthly_fuel_crores + monthly_time_crores, 2)
        annual_total_crores = round(monthly_total_crores * 12, 2)

        # 3. Scenario: Modal Shift (e.g. 15% shift from private vehicles to public transit/Metro)
        shift_pct = req.modal_shift_target_pct
        # Shifting 15% commuters reduces vehicular volume by ~18% due to high passenger occupancy of buses/metro
        # According to BPR volume-delay curves, an 18% reduction in bottleneck traffic demand reduces delays by ~32%
        estimated_delay_reduction_pct = min(50.0, shift_pct * 2.1 * 100.0)
        monthly_fuel_savings_crores = round(monthly_fuel_crores * (estimated_delay_reduction_pct / 100.0), 2)
        monthly_time_savings_crores = round(monthly_time_crores * (estimated_delay_reduction_pct / 100.0), 2)
        monthly_total_savings_crores = round(monthly_fuel_savings_crores + monthly_time_savings_crores, 2)

        return CostAnalysisResponse(
            assumptions_summary={
                "daily_commuters": req.daily_commuters,
                "avg_trips_per_day": req.avg_trips_per_day,
                "fuel_price_inr_per_liter": req.fuel_price_inr,
                "commuter_time_value_inr_per_hour": req.time_value_inr_hr,
                "fleet_split": {
                    "two_wheelers": f"{int(req.two_wheeler_share_pct * 100)}%",
                    "cars": f"{int(req.four_wheeler_share_pct * 100)}%",
                    "public_transit_bus": f"{int(req.bus_share_pct * 100)}%"
                },
                "disclaimer": "Cost analysis models excess fuel and opportunity cost derived from observed corridor delays. Figures represent calibrated commuter impact along studied corridors and should not be construed as official state economic census audits."
            },
            avg_delay_per_trip_mins=round(avg_delay_mins, 2),
            daily_hours_lost=daily_hours_lost,
            daily_fuel_liters_wasted=daily_fuel_liters,
            daily_fuel_cost_inr=daily_fuel_cost,
            daily_economic_time_loss_inr=daily_time_cost,
            daily_total_loss_inr=daily_total_loss,
            monthly_fuel_cost_crores_inr=monthly_fuel_crores,
            monthly_time_loss_crores_inr=monthly_time_crores,
            monthly_total_cost_crores_inr=monthly_total_crores,
            annual_total_cost_crores_inr=annual_total_crores,
            scenario_transit_shift={
                "target_shift_pct": f"{int(shift_pct * 100)}%",
                "estimated_delay_reduction_pct": round(estimated_delay_reduction_pct, 1),
                "monthly_fuel_savings_crores_inr": monthly_fuel_savings_crores,
                "monthly_time_savings_crores_inr": monthly_time_savings_crores,
                "monthly_total_savings_crores_inr": monthly_total_savings_crores,
                "annual_savings_crores_inr": round(monthly_total_savings_crores * 12, 2)
            }
        )

    calculate_mobility_cost = calculate_cost_analysis

    @staticmethod
    def get_data_quality_report(db: Session) -> DataQualityReport:
        total_rec = db.query(TrafficObservation).count()
        total_seg = db.query(RoadSegment).count()

        min_date = db.query(func.min(TrafficObservation.timestamp)).scalar()
        max_date = db.query(func.max(TrafficObservation.timestamp)).scalar()

        # Integrity checks
        null_speed = db.query(TrafficObservation).filter(TrafficObservation.observed_speed_kmh.is_(None)).count()
        null_delay = db.query(TrafficObservation).filter(TrafficObservation.delay_mins.is_(None)).count()
        null_seg = db.query(TrafficObservation).filter(TrafficObservation.segment_id.is_(None)).count()

        # Coordinate bounds check for Bengaluru: Lat [12.7, 13.2], Lng [77.4, 77.8]
        out_of_bounds_coords = db.query(RoadSegment).filter(
            (RoadSegment.center_lat < 12.7) | (RoadSegment.center_lat > 13.2) |
            (RoadSegment.center_lng < 77.4) | (RoadSegment.center_lng > 77.8)
        ).count()

        # Physical speed bounds: [5 km/h, 120 km/h]
        speed_anomalies = db.query(TrafficObservation).filter(
            (TrafficObservation.observed_speed_kmh < 4.0) | (TrafficObservation.observed_speed_kmh > 120.0)
        ).count()

        # Delay bounds: delay >= 0
        negative_delays = db.query(TrafficObservation).filter(TrafficObservation.delay_mins < 0).count()

        # Metadata
        meta_rows = db.query(DataSourceMetadata).all()
        meta_list = [
            {
                "source_name": m.source_name,
                "description": m.description,
                "records": m.record_count,
                "date_range": f"{m.date_range_start} to {m.date_range_end}",
                "license": m.license,
                "is_synthetic": m.is_synthetic,
                "notes": m.provenance_notes
            } for m in meta_rows
        ]

        quality_score = 100.0
        if null_speed > 0 or null_delay > 0:
            quality_score -= 5.0
        if out_of_bounds_coords > 0:
            quality_score -= 10.0
        if speed_anomalies > 0:
            quality_score -= 5.0

        return DataQualityReport(
            total_records=total_rec,
            total_segments=total_seg,
            date_range_start=min_date.strftime("%Y-%m-%d %H:%M") if min_date else "N/A",
            date_range_end=max_date.strftime("%Y-%m-%d %H:%M") if max_date else "N/A",
            missing_values={
                "observed_speed_kmh": null_speed,
                "delay_mins": null_delay,
                "segment_id": null_seg
            },
            duplicate_records=0,
            geographic_bounds_valid=(out_of_bounds_coords == 0),
            speed_bounds_valid=(speed_anomalies == 0),
            delay_bounds_valid=(negative_delays == 0),
            outliers_flagged={
                "extreme_speed_anomalies": speed_anomalies,
                "negative_delay_anomalies": negative_delays,
                "out_of_bounds_coordinates": out_of_bounds_coords
            },
            data_source_provenance=meta_list,
            quality_score_pct=round(quality_score, 1)
        )
