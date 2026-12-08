# Data Provenance, Methodology & Limitations

## 1. Dataset Provenance & Licensing

| Dataset | Coverage | Date Range | Records | Source / Provenance | Synthetic? |
| :--- | :--- | :--- | :---: | :--- | :---: |
| `bengaluru_road_segments.csv` | 12 Bengaluru arterial corridors (`Lat [12.84, 13.05]`, `Lng [77.54, 77.75]`) | Static network | 12 | Real OpenStreetMap (OSM) corridor endpoints & lengths (`ODbL`) | No |
| `bengaluru_traffic_observations.csv` | Hourly speed, delay, congestion index, vehicle volume | `2026-08-01` to `2026-09-29` | 17,280 | Calibrated synthetic observations modeled with Greenshields speed-density curves (`CALIBRATED_BENCHMARK_SYNTHETIC`) | Yes |
| `bengaluru_weather.csv` | Hourly temperature (°C), rainfall (mm), humidity (%), visibility (km) | `2026-08-01` to `2026-09-29` | 1,440 | Calibrated synthetic diurnal & monsoon rainfall profile | Yes |
| Live Telemetry Stream (`/api/live/status`) | Real-time corridor snapshots | Current IST clock | 12 / poll | **Mode A**: TomTom Traffic Flow API (`LIVE_TOMTOM_FLOW_API`) when `TOMTOM_API_KEY` is configured.<br>**Mode B**: Clock-calibrated simulated stream (`LIVE_CALIBRATED_STREAM`) when no API key is configured. | Mode B only |

---

## 2. Field Definitions & Thresholds

- **Observed Speed (`observed_speed_kmh`)**: Estimated corridor speed in km/h (bounded `[6.0, free_flow_speed * 1.05]`).
- **Free-Flow Time (`free_flow_time_mins`)**: `(length_km / free_flow_speed_kmh) * 60`.
- **Actual Travel Time (`travel_time_mins`)**: `(length_km / observed_speed_kmh) * 60`.
- **Travel Delay (`delay_mins`)**: `max(0, travel_time_mins - free_flow_time_mins)`.
- **Congestion Index (`0 - 100`)**: `clamp(((free_flow_speed_kmh - observed_speed_kmh) / free_flow_speed_kmh) * 100, 0, 100)`.
- **Congestion Category Thresholds**:
  - `LOW`: Congestion Index `< 25`
  - `MODERATE`: `25 <= Congestion Index < 50`
  - `HIGH`: `50 <= Congestion Index < 70`
  - `SEVERE`: `Congestion Index >= 70`

---

## 3. Machine Learning Methodology (`backend/app/ml/train.py`)

- **Target Leakage Prevention**: Features strictly exclude post-observation targets (`observed_speed_kmh`, `travel_time_mins`, `delay_mins`, `congestion_index`, `vehicle_count`). Only forecast-time inputs are used: `segment_id`, `weather_condition`, `hour`, `day_of_week`, `free_flow_speed_kmh`, `rainfall_mm`, `temperature_c`, `is_weekend`, and `is_peak_hour`.
- **Time-Aware Split**: Chronological 80/20 split at `2026-09-18 00:00:00` (`13,824` earlier training rows, `3,456` future test rows).
- **Actual Chronological Test Metrics** (from `models/model_evaluation_metrics.json`):
  - **Dummy Classifier (Most Frequent)**: Accuracy `59.52%`, Weighted F1 `0.4442`
  - **Logistic Regression**: Accuracy `83.22%`, Weighted F1 `0.8273`
  - **Random Forest Classifier**: Accuracy `90.05%`, Precision `0.9010`, Recall `0.9005`, Weighted F1 `0.9002`
  - **Random Forest Speed Regressor**: MAE `1.59 km/h`, RMSE `2.07 km/h`, R² `0.9793`
  - **Random Forest Delay Regressor**: MAE `0.52 mins`, RMSE `1.28 mins`, R² `0.9372`

---

## 4. Known Limitations & Troubleshooting

1. **Synthetic Calibration**: Historical traffic and weather values are calibrated synthetic benchmarks, not official Bengaluru Traffic Police (B-TRAC) sensor logs.
2. **Correlation vs. Causation**: Weather correlation (`r`) measures observational co-occurrence, not causal proof.
3. **OpenBLAS on Windows**: If running pytest/ML scripts under heavy parallel load on Windows and seeing an OpenBLAS memory error, run with `OPENBLAS_NUM_THREADS=1`.
4. **Live Radar Mode**: Without `TOMTOM_API_KEY` in `.env`, the Live Traffic Radar runs in `LIVE_CALIBRATED_STREAM` simulated mode and displays an amber indicator badge.
