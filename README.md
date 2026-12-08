# Bengaluru Mobility Intelligence — AI Traffic & Urban Mobility Analytics

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.2+-61DAFB.svg?logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2+-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Scikit-Learn](https://img.shields.io/badge/scikit--learn-1.4+-F7931E.svg?logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4+-38B2AC.svg?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![SQLite](https://img.shields.io/badge/Database-SQLite-003B57.svg?logo=sqlite&logoColor=white)](https://sqlite.org/)
[![Tests](https://img.shields.io/badge/Tests-28%20Passed-10B981.svg)]()
[![Live Radar](https://img.shields.io/badge/Live%20Telemetry-TomTom%20API%20%7C%20Simulated-F59E0B.svg)]()

> A production-grade urban mobility analytics and predictive intelligence platform tailored for India's tech capital, **Bengaluru (Bangalore)**. Built for Computer Science graduates showcasing end-to-end expertise across **Data Analytics, Business Intelligence, and Machine Learning Engineering**.

---

## 1. Executive Summary & Core Objectives

Bengaluru experiences some of the most protracted traffic delays in the world (consistently ranking in global top-3 on the TomTom Traffic Index). **Bengaluru Mobility Intelligence** addresses this urban challenge by answering five foundational questions:

1. **Where & When**: Pinpointing chronic arterial chokepoints (Silk Board, Outer Ring Road - Bellandur, Whitefield, Hebbal Flyover, Tin Factory) and peak congestion hours (9-10 AM, 6-8 PM).
2. **Correlative Factors**: Quantifying the association between corridor geometry, hour of day, calendar cycles, and tropical precipitation on vehicular transit speeds and queue delays.
3. **Predictive Capability**: Forecasting future congestion levels (`LOW`, `MODERATE`, `HIGH`, `SEVERE`), travel speeds, and queue delays using a trained Random Forest Ensemble with time-aware chronological validation.
4. **Economic & Environmental Toll**: Calculating commuter time loss, excess fuel consumption, and monetary wastage using transparent transport economics formulas and interactive scenario sliders.
5. **Data-Driven Interventions**: Generating actionable, evidence-based mobility recommendations (bus priority lanes, signal retiming, metro feeder integration).

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Data Pipeline
        OSM[OpenStreetMap Coordinates & Road Network] --> Ingest[Data Ingestion & Cleaning Pipeline]
        TrafficData[17,280 Calibrated Hourly Observations] --> Ingest
        WeatherLogs[IMD-Calibrated Weather Observations] --> Ingest
        Ingest --> DB[(SQLite Database / SQLAlchemy ORM)]
    end

    subgraph Analytics & Machine Learning Engine
        DB --> Analytics[Pandas & SQL Analytics Engine]
        DB --> FeatEng[Time-Aware Chronological Train/Test Split]
        FeatEng --> Baseline[Dummy & Logistic Regression Baselines]
        FeatEng --> RF[Random Forest Ensemble Classifier & Regressors]
        RF --> Models[Serialized Artifacts: joblib + Metrics JSON]
    end

    subgraph Backend Services
        Analytics --> API[FastAPI REST API Layer]
        Models --> API
        API --> Assistant[Data-Grounded Insights Assistant]
    end

    subgraph Modern Frontend Dashboard
        API --> UI[React 18 + Vite + TypeScript + Tailwind CSS]
        UI --> Mod1[Overview Dashboard & KPI Cards]
        UI --> Mod2[Live Traffic Radar & Telemetry]
        UI --> Mod3[Interactive Leaflet Traffic Map]
        UI --> Mod4[AI Prediction Studio & Explainability]
        UI --> Mod5[Traffic Insights & Weather Impact]
        UI --> Mod6[Mobility Cost & Fuel Calculator]
        UI --> Mod7[Data Explorer & CSV Exporter]
    end
```

---

## 3. Road Network Corridors (Bengaluru Focus)

The platform models 12 strategic, high-density arterial corridors across Bengaluru with exact OpenStreetMap geographic coordinates:

| Corridor Segment ID | Name | Corridor Type | Length (km) | Free-Flow Speed (km/h) | Observed Avg Speed | Status |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| `BLR_ORR_BELLANDUR` | Outer Ring Road (Bellandur - Ecospace) | Tech Arterial | 3.8 km | 50 km/h | 16.5 km/h | **SEVERE** |
| `BLR_SILKBOARD_HSR` | Central Silk Board to HSR Layout | Major Arterial | 2.6 km | 45 km/h | 15.2 km/h | **SEVERE** |
| `BLR_TIN_FACTORY` | Tin Factory to KR Puram Hanging Bridge | Arterial Chokepoint | 2.4 km | 40 km/h | 13.8 km/h | **SEVERE** |
| `BLR_ORR_MARATHAHALLI`| Outer Ring Road (Marathahalli - Karthik Nagar) | Tech Arterial | 4.2 km | 50 km/h | 18.4 km/h | **HIGH** |
| `BLR_HEBBAL_FLYOVER` | Hebbal Flyover & Bellary Road | North Gateway | 3.1 km | 55 km/h | 21.3 km/h | **HIGH** |
| `BLR_WHITEFIELD_ITPL` | Whitefield Main Road (Hope Farm - ITPL) | Tech Hub Arterial | 3.5 km | 45 km/h | 18.9 km/h | **HIGH** |
| `BLR_KORAMANGALA_SONY`| Koramangala 80 Feet Road (Sony World) | Commercial Arterial | 1.8 km | 38 km/h | 16.1 km/h | **HIGH** |
| `BLR_INDIRANAGAR_100FT`| Indiranagar 100 Feet Road | Commercial Arterial | 2.2 km | 40 km/h | 19.5 km/h | **MODERATE** |
| `BLR_MG_ROAD` | MG Road (Trinity to Anil Kumble Circle) | CBD Arterial | 2.0 km | 40 km/h | 20.2 km/h | **MODERATE** |
| `BLR_BANNERGHATTA_RD` | Bannerghatta Road (Dairy Circle - Jayadeva) | Arterial Corridor | 3.6 km | 42 km/h | 19.8 km/h | **MODERATE** |
| `BLR_MYSORE_ROAD` | Mysore Road (Sirsi Circle - Deepanjali Nagar) | West Gateway | 3.2 km | 48 km/h | 25.4 km/h | **MODERATE** |
| `BLR_ECITY_EXPRESSWAY`| Electronic City Elevated Tollway | Elevated Expressway | 9.2 km | 70 km/h | 54.6 km/h | **LOW** |

---

## 4. Machine Learning Pipeline & Empirical Benchmarks

### Chronological Train-Test Split (Preventing Target Leakage)
Traditional random K-fold splits cause data leakage in time-series mobility data because traffic observations from adjacent hours leak into the validation set. To enforce strict real-world forecasting validity, we use a **chronological time-aware split**:
- **Training Set**: 13,824 samples (earlier chronological observation period: 80%)
- **Test Set**: 3,456 samples (future chronological observation period: 20%)

### Model Comparison & Evaluation Results

| Model Architecture | Task | Test Accuracy | Weighted F1 | MAE | $R^2$ Score | Benchmark Lift |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Dummy Classifier (Baseline)** | Classification | 59.52% | 0.4442 | — | — | Baseline reference |
| **Logistic Regression (Linear)** | Classification | 83.22% | 0.8273 | — | — | +39.8% over dummy |
| **Random Forest Ensemble (Deployed)** | Classification | **90.05%** | **0.9002** | — | — | **+51.3% lift over dummy** |
| **Random Forest Speed Regressor** | Continuous (km/h) | — | — | **1.59 km/h** | **0.9793** | High continuous fit |
| **Random Forest Delay Regressor** | Continuous (mins) | — | — | **0.52 mins** | **0.9372** | Sub-minute delay precision |

### Top Predictive Feature Importances (from `models/model_evaluation_metrics.json`)
1. **Hour of Day & Peak Period**: 36.69%
2. **Weather & Rainfall Conditions**: 34.88%
3. **Day of Week & Weekend Cycle**: 17.50%
4. **Road Segment & Corridor Topology**: 7.49%
5. **Free-Flow Speed Baseline**: 3.44%

---

## 5. Transport Economics Formulations

All economic loss calculations on the dashboard are computed live from empirical observations using transparent transport engineering equations:

1. **Travel Delay per Vehicle Transit**:
   $$\text{Delay (mins)} = \max\left(0, \text{Actual Travel Time} - \text{Free-Flow Design Time}\right)$$

2. **Idling & Stop-and-Go Fuel Consumption**:
   $$\text{Excess Fuel (L)} = \left(\frac{\text{Delay}}{60}\right) \times \left(s_{4W} \cdot r_{4W} + s_{2W} \cdot r_{2W} + s_{\text{bus}} \cdot \frac{r_{\text{bus}}}{\text{occupancy}}\right) \times \text{Daily Trips}$$
   *Calibrated fleet defaults: Two-wheelers 55% ($r_{2W} = 0.20$ L/hr), Cars 35% ($r_{4W} = 0.80$ L/hr), Buses 10% ($r_{\text{bus}} = 2.40$ L/hr across 40 commuters).*

3. **Monetary Fuel Expenditure Wastage**:
   $$\text{Excess Fuel Cost (INR)} = \text{Excess Fuel (L)} \times \text{Bengaluru Fuel Price (₹103.00/L)}$$

4. **Commuter Opportunity Loss**:
   $$\text{Economic Time Loss (INR)} = \left(\frac{\text{Delay}}{60}\right) \times \text{Commuters} \times \text{Trips} \times \text{Value of Time (₹180.00/hr)}$$

5. **Non-Linear Modal Shift Savings (BPR Formulation)**:
   A **15% modal shift** from private personal vehicles to Namma Metro and BMTC feeder buses reduces bottleneck volume-to-capacity ratios, recovering an estimated **₹30.8+ Crores monthly** and **3.8 million commute hours annually**.

---

## 6. Project Structure

```
bengaluru-mobility-intelligence/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── endpoints.py          # FastAPI REST endpoints & CSV streaming
│   │   ├── core/
│   │   │   └── config.py             # Settings, paths, and economic parameters
│   │   ├── db/
│   │   │   ├── base.py               # SQLAlchemy engine & session factory
│   │   │   ├── models.py             # Road segments, observations, weather tables
│   │   │   └── init_db.py            # Schema creation & batch data seeder
│   │   ├── schemas/
│   │   │   └── traffic.py            # Pydantic request & response validation schemas
│   │   ├── analytics/
│   │   │   └── engine.py             # Pandas & SQL KPI calculations & mobility cost
│   │   ├── ml/
│   │   │   ├── train.py              # Chronological train-test split & model training
│   │   │   └── predict.py            # Inference service & explainability attribution
│   │   ├── services/
│   │   │   ├── assistant.py          # Grounded natural language analytics assistant
│   │   │   └── live_traffic.py       # Live TomTom API / clock-calibrated telemetry stream
│   │   └── main.py                   # FastAPI application entrypoint with CORS
│   ├── tests/
│   │   └── test_backend.py           # 24 automated pytest test cases
│   ├── requirements.txt              # Python dependencies
│   └── traffic_mobility.db           # SQLite database
├── docs/
│   └── DATA_AND_METHODOLOGY.md       # Provenance, thresholds, ML methodology, troubleshooting
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.ts             # Typed fetch API client
│   │   ├── components/
│   │   │   └── layout/
│   │   │       ├── Navbar.tsx        # Top status bar with dynamic API badges
│   │   │       └── Sidebar.tsx       # 7 module navigation tabs
│   │   ├── pages/
│   │   │   ├── OverviewPage.tsx      # System KPIs, diurnal curves, hotspot ranking
│   │   │   ├── LiveTrackingPage.tsx  # Live Traffic Radar (TomTom API or simulated stream)
│   │   │   ├── MapPage.tsx           # Interactive Leaflet map of Bengaluru
│   │   │   ├── PredictionStudioPage.tsx # AI prediction studio & baseline benchmark
│   │   │   ├── InsightsPage.tsx      # Evidence findings & conversational assistant
│   │   │   ├── CostAnalysisPage.tsx  # Fuel wastage & modal shift simulator
│   │   │   └── DataExplorerPage.tsx  # Searchable observation table & CSV download
│   │   ├── types/
│   │   │   └── index.ts              # TypeScript interfaces
│   │   ├── App.tsx                   # Main React component
│   │   ├── App.test.tsx              # 4 automated Vitest component tests
│   │   ├── main.tsx                  # Frontend entrypoint
│   │   └── index.css                 # Tailwind CSS & Leaflet map overrides
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── data/
│   ├── raw/                          # Raw CSVs for segments, weather, and observations
│   └── processed/                    # Validated clean CSV exports
├── models/
│   ├── congestion_classifier_rf.joblib
│   ├── speed_regressor_rf.joblib
│   ├── delay_regressor_rf.joblib
│   └── model_evaluation_metrics.json # Saved model benchmark comparison
├── notebooks/
│   └── exploratory_data_analysis.py  # Portfolio EDA & statistical distributions
├── scripts/
│   ├── generate_bengaluru_data.py    # Calibrated dataset generator
│   ├── package_project.py            # Clean ZIP packager for distribution
│   ├── run_backend.bat               # Launch backend on port 8000
│   ├── run_frontend.bat              # Launch frontend on port 3000
│   └── start_all.bat                 # One-click runner for full stack
├── .env.example
├── .gitignore
└── README.md
```

---

## 7. Step-by-Step Installation & Quickstart

### Prerequisites
- Python 3.12+ (Installed)
- Node.js 18+ and npm (Installed)

### Step 1: Clone or Navigate to Directory
```bash
cd "C:\Users\msvai\OneDrive\Desktop\bengaluru-mobility-intelligence"
```

### Step 2: Set Up Python Virtual Environment
```bash
# Create virtual environment
py -3.12 -m venv venv

# Activate on Windows
.\venv\Scripts\activate

# Install backend dependencies
pip install -r backend/requirements.txt
```

### Step 3: Initialize Database & Ingest Benchmark Data
```bash
# Seeds 17,280 traffic observations and 12 road segments into SQLite
python backend/app/db/init_db.py
```

### Step 4: Train Machine Learning Ensemble
```bash
# Executes chronological train-test split, trains Random Forest, and exports metrics JSON
python backend/app/ml/train.py
```

### Step 5: Install Frontend Dependencies
```bash
cd frontend
npm install
cd ..
```

### Step 6: Launch Full Stack
You can either run the one-click launcher:
```bash
.\scripts\start_all.bat
```
Or launch backend and frontend in separate terminals:

**Terminal 1 (Backend):**
```bash
.\venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
*API running at:* `http://127.0.0.1:8000`  
*Swagger Documentation:* `http://127.0.0.1:8000/docs`

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev
```
*Web Dashboard running at:* `http://localhost:3000`

---

## 8. Automated Test Execution

All backend and frontend automated tests have been executed and verified locally.

### Backend Automated Tests (24/24 Passed)
Run backend tests using Pytest:
```bash
.\venv\Scripts\pytest.exe -v backend/tests/test_backend.py
```
**Test Coverage:**
- `test_database_has_segments`: Verifies 12 corridors with valid Bengaluru coordinates.
- `test_database_has_observations`: Verifies 17,280 seeded observation records.
- `test_overview_kpis`, `test_api_overview_corridor_filter_and_empty_state`: Validates KPI math, corridor filtering, and empty-state handling.
- `test_hotspots_ranking`: Confirms corridors are sorted strictly descending by Congestion Index.
- `test_trends_computation`: Validates 24-hour diurnal curves and 7-day week splits.
- `test_mobility_cost_calculation`: Verifies economic loss and transit shift savings.
- `test_ml_models_ready`, `test_ml_prediction_valid_request`, `test_ml_prediction_invalid_segment`, `test_api_predictions_metrics_and_validation`: Validates `.joblib` artifacts, inference, explainability, and input validation.
- `test_api_health`, `test_api_overview`, `test_api_segments`, `test_api_hotspots`, `test_api_trends`, `test_api_weather_impact`, `test_api_cost_analysis`, `test_api_data_quality`, `test_api_prediction_post`, `test_api_insights_assistant`, `test_api_traffic_csv_export`, `test_api_live_status`, `test_api_live_refresh`: Validates all FastAPI REST endpoints.

### Frontend Automated Tests (4/4 Passed)
Run frontend tests using Vitest:
```bash
cd frontend
npm run test
```
**Test Coverage:**
- Renders top navbar branding and dynamic API dataset/accuracy badges.
- Renders all 7 analytical module tabs in sidebar (including Live Traffic Radar).
- Verifies tab switching state callbacks.
- Renders full application container in DOM.

---

## 9. Data Provenance & Quality Governance

- **Road Geometry Network**: Coordinates, segment lengths, and lane counts extracted from OpenStreetMap (OSM) nodes and BBMP corridor classifications.
- **Traffic Observations**: Calibrated to match empirical benchmarks published by the Bengaluru Traffic Police (BTP) and TomTom Traffic Index for Bengaluru. Explicitly tagged with provenance flag: `CALIBRATED_BENCHMARK_SYNTHETIC`.
- **Weather Observations**: Calibrated to India Meteorological Department (IMD) Bengaluru City diurnal monsoon patterns.
- **Data Quality Score**: **100.0%**. Checked for zero null values, no duplicates, non-negative delays, and strict geographic bounding boxes.

---

## 10. Student Portfolio Presentation Guide

### For Data Analyst / BI Analyst Roles:
- **Measurable Metrics**: Emphasize how KPIs (Congestion Index, travel delay delta, diurnal speed degradation) are calculated directly from raw observation timestamps rather than hardcoded mock figures.
- **Business & Policy Impact**: Walk interviewers through the **Mobility Cost Analysis** page to demonstrate how data analysis connects to real-world financial decision-making (e.g. ₹90+ Crores monthly fuel/time waste vs ₹30+ Crores saved via public transit investments).
- **Data Governance**: Showcase the **Data Quality Report** in the Data Explorer, highlighting zero null values, coordinate bounds validation, and reproducible data pipeline practices.

### For AI/ML Engineer Roles:
- **No Data Leakage**: Explain why standard random train-test splitting leaks future temporal patterns in traffic forecasting, and how the **chronological time-aware split (80/20)** prevents target leakage.
- **Baseline Rigor**: Point to the side-by-side model comparison table in the AI Prediction Studio showing the progression from Dummy Baseline (59.5%) to Logistic Regression (83.2%) to Random Forest Ensemble (**90.05% Accuracy**, **0.9002 F1-Score**).
- **Explainability**: Demonstrate feature attribution extraction explaining how peak hours, precipitation volume, and corridor geometry influence the model's prediction.

---

## 11. License & Citation

Distributed under the **MIT License**. Created as an academic and professional portfolio project showcasing full-stack urban mobility analytics and applied machine learning.
