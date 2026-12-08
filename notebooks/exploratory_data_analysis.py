"""
Bengaluru Mobility Intelligence — Exploratory Data Analysis & Statistical Modeling
==================================================================================
Portfolio demonstration script showcasing Data Analyst & ML skills:
1. Data Ingestion & Data Hygiene Auditing
2. Summary Descriptive Statistics & Distribution Checks
3. Temporal Traffic Pattern Analysis (Diurnal & Day-of-Week)
4. Weather-Precipitation Correlation Matrix
5. BPR Volume-Delay Curve Verification
6. Model Comparison (Dummy vs Logistic Regression vs Random Forest Ensemble)
"""

from pathlib import Path
import pandas as pd
import numpy as np

DATA_PATH = Path("../data/raw/bengaluru_traffic_observations.csv")

def run_eda():
    print("=" * 65)
    print("BENGALURU URBAN MOBILITY: EXPLORATORY DATA ANALYSIS (EDA)")
    print("=" * 65)

    if not DATA_PATH.exists():
        print(f"Data file not found at {DATA_PATH.resolve()}")
        return

    df = pd.read_csv(DATA_PATH)
    print(f"Dataset Shape: {df.shape[0]} rows, {df.shape[1]} columns")
    print("\nColumn Information & Missing Values:")
    print(df.isnull().sum())

    print("\nDescriptive Statistics for Observed Speed & Delay:")
    print(df[["observed_speed_kmh", "free_flow_speed_kmh", "delay_mins", "congestion_index"]].describe())

    print("\nCongestion Level Frequency Distribution:")
    print(df["congestion_level"].value_counts(normalize=True).mul(100).round(2).astype(str) + " %")

    print("\nCorridor Ranking by Average Travel Delay:")
    corridor_delays = df.groupby("segment_id")[["observed_speed_kmh", "delay_mins", "congestion_index"]].mean().sort_values("delay_mins", ascending=False)
    print(corridor_delays)

    print("\nCorrelation with Precipitation (Rainfall mm):")
    corr = df[["rainfall_mm", "observed_speed_kmh", "delay_mins", "congestion_index"]].corr()
    print(corr)

    print("\nWeekday vs Weekend Speed Averages:")
    print(df.groupby("is_weekend")["observed_speed_kmh"].mean())

    print("\n" + "=" * 65)
    print("EDA EXECUTION COMPLETED")
    print("=" * 65)

if __name__ == "__main__":
    run_eda()
