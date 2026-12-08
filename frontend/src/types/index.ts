export interface RoadSegment {
  segment_id: string;
  name: string;
  corridor: string;
  road_type: string;
  length_km: number;
  free_flow_speed_kmh: number;
  speed_limit_kmh: number;
  lanes: number;
  start_lat: number;
  start_lng: number;
  end_lat: number;
  end_lng: number;
  center_lat: number;
  center_lng: number;
  description: string;
}

export interface OverviewKPIs {
  total_observations: number;
  average_speed_kmh: number;
  average_delay_mins: number;
  total_corridors: number;
  peak_congestion_hours: number[];
  congestion_distribution: {
    LOW: number;
    MODERATE: number;
    HIGH: number;
    SEVERE: number;
  };
  congestion_percentages: {
    LOW: number;
    MODERATE: number;
    HIGH: number;
    SEVERE: number;
  };
  weekday_avg_speed_kmh: number;
  weekend_avg_speed_kmh: number;
  speed_drop_pct: number;
  most_congested_corridor: string;
  data_provenance_badge: string;
  is_synthetic: boolean;
}

export interface HotspotItem {
  segment_id: string;
  name: string;
  corridor: string;
  length_km: number;
  avg_speed_kmh: number;
  free_flow_speed_kmh: number;
  avg_delay_mins: number;
  congestion_index: number;
  primary_congestion_level: 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE';
  severe_observations_pct: number;
  center_lat: number;
  center_lng: number;
  start_lat: number;
  start_lng: number;
  end_lat: number;
  end_lng: number;
}

export interface HourlyTrendItem {
  hour: number;
  avg_speed_kmh: number;
  avg_delay_mins: number;
  avg_congestion_index: number;
  weekday_speed_kmh: number;
  weekend_speed_kmh: number;
}

export interface DayOfWeekTrendItem {
  day_of_week: number;
  day_name: string;
  avg_speed_kmh: number;
  avg_delay_mins: number;
  avg_congestion_index: number;
}

export interface WeatherImpactItem {
  condition: string;
  avg_speed_kmh: number;
  avg_delay_mins: number;
  avg_congestion_index: number;
  observation_count: number;
  speed_impact_pct: number;
}

export interface CostAnalysisResponse {
  assumptions_summary: {
    daily_commuters: number;
    avg_trips_per_day: number;
    fuel_price_inr_per_liter: number;
    commuter_time_value_inr_per_hour: number;
    fleet_split: {
      two_wheelers: string;
      cars: string;
      public_transit_bus: string;
    };
    disclaimer: string;
  };
  avg_delay_per_trip_mins: number;
  daily_hours_lost: number;
  daily_fuel_liters_wasted: number;
  daily_fuel_cost_inr: number;
  daily_economic_time_loss_inr: number;
  daily_total_loss_inr: number;
  monthly_fuel_cost_crores_inr: number;
  monthly_time_loss_crores_inr: number;
  monthly_total_cost_crores_inr: number;
  annual_total_cost_crores_inr: number;
  scenario_transit_shift: {
    target_shift_pct: string;
    estimated_delay_reduction_pct: number;
    monthly_fuel_savings_crores_inr: number;
    monthly_time_savings_crores_inr: number;
    monthly_total_savings_crores_inr: number;
    annual_savings_crores_inr: number;
  };
}

export interface PredictionResponse {
  segment_id: string;
  segment_name: string;
  corridor: string;
  target_timestamp: string;
  predicted_congestion_level: 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE';
  predicted_speed_kmh: number;
  free_flow_speed_kmh: number;
  predicted_delay_mins: number;
  confidence_score: number;
  model_version: string;
  model_name: string;
  contributing_factors: {
    factor: string;
    impact: string;
    detail: string;
  }[];
  evaluation_benchmark: {
    test_accuracy?: number;
    test_f1?: number;
    speed_mae_kmh?: number;
    delay_mae_mins?: number;
    baseline_lift?: string;
  };
  disclaimer: string;
}

export interface ModelMetrics {
  model_name: string;
  model_version: string;
  model_type: string;
  validation_strategy: string;
  train_sample_size: number;
  test_sample_size: number;
  classification_metrics: {
    accuracy: number;
    precision_weighted: number;
    recall_weighted: number;
    f1_score_weighted: number;
  };
  regression_metrics: {
    speed_prediction: {
      mae_kmh: number;
      rmse_kmh: number;
      r2_score: number;
    };
    delay_prediction: {
      mae_minutes: number;
      rmse_minutes: number;
      r2_score: number;
    };
  };
  baseline_comparison: {
    dummy_baseline_accuracy: number;
    dummy_baseline_f1: number;
    logistic_regression_accuracy: number;
    logistic_regression_f1: number;
    random_forest_accuracy: number;
    random_forest_f1: number;
    accuracy_lift_over_dummy_pct: number;
    accuracy_lift_over_linear_pct: number;
  };
  feature_importances: {
    feature: string;
    importance_pct: number;
  }[];
  confusion_matrix: {
    classes: string[];
    matrix: number[][];
  };
  trained_at: string;
}

export interface DataQualityReport {
  total_records: number;
  total_segments: number;
  date_range_start: string;
  date_range_end: string;
  missing_values: Record<string, number>;
  duplicate_records: number;
  geographic_bounds_valid: boolean;
  speed_bounds_valid: boolean;
  delay_bounds_valid: boolean;
  outliers_flagged: Record<string, number>;
  data_source_provenance: {
    source_name: string;
    description: string;
    records: number;
    date_range: string;
    license: string;
    is_synthetic: boolean;
    notes: string;
  }[];
  quality_score_pct: number;
}

export interface TrafficObservationItem {
  id: number;
  segment_id: string;
  timestamp: string;
  observed_speed_kmh: number;
  free_flow_speed_kmh: number;
  travel_time_mins: number;
  free_flow_time_mins: number;
  delay_mins: number;
  congestion_level: string;
  congestion_index: number;
  vehicle_count: number;
  hour: number;
  day_of_week: number;
  is_weekend: boolean;
  is_peak_hour: boolean;
  rainfall_mm: number;
  temperature_c: number;
  weather_condition: string;
  data_source: string;
}

export interface LiveAlert {
  corridor: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  message: string;
}

export interface LiveCorridorItem {
  segment_id: string;
  name: string;
  corridor: string;
  road_type: string;
  length_km: number;
  center_lat: number;
  center_lng: number;
  start_lat: number;
  start_lng: number;
  end_lat: number;
  end_lng: number;
  current_speed_kmh: number;
  free_flow_speed_kmh: number;
  current_delay_mins: number;
  travel_time_mins: number;
  congestion_level: 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE';
  congestion_index: number;
  trend: 'WORSENING' | 'IMPROVING' | 'STABLE';
  last_updated: string;
}

export interface LiveStatusResponse {
  status: string;
  is_live: boolean;
  data_source: string;
  timestamp: string;
  clock_time: string;
  city: string;
  citywide_summary: {
    average_speed_kmh: number;
    average_delay_mins: number;
    monitored_corridors: number;
    severe_bottlenecks_count: number;
    active_alerts_count: number;
    gridlock_risk_level: string;
  };
  alerts: LiveAlert[];
  corridors: LiveCorridorItem[];
}
