"""
Machine Learning Training Pipeline
=================================
Trains baseline and candidate models to predict traffic congestion level and speed/delay.
Uses chronological (time-aware) train-test split to strictly prevent data leakage.
Computes comprehensive evaluation metrics:
- Classification: Accuracy, Precision, Recall, F1, Confusion Matrix
- Regression: MAE, RMSE, R2
Saves model artifacts and evaluation metrics to `models/` directory.
"""

import os
import sys
import json
from pathlib import Path
from datetime import datetime
import pandas as pd
import numpy as np
import joblib

from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, mean_absolute_error, mean_squared_error, r2_score
)

# Project paths
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.core.config import settings

def train_and_evaluate_models():
    print("=" * 65)
    print("BENGALURU MOBILITY INTELLIGENCE - ML MODEL TRAINING PIPELINE")
    print("=" * 65)

    data_path = settings.DATA_RAW_DIR / "bengaluru_traffic_observations.csv"
    if not data_path.exists():
        raise FileNotFoundError(f"Missing {data_path}. Run generate_bengaluru_data.py first.")

    df = pd.read_csv(data_path)
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    # Sort chronologically to enforce strict chronological time-aware split
    df = df.sort_values("timestamp").reset_index(drop=True)
    print(f"Total observation dataset: {len(df)} rows across {df['timestamp'].min()} to {df['timestamp'].max()}")

    # Define Feature Sets (strictly avoiding target leakage)
    categorical_features = ["segment_id", "weather_condition"]
    numerical_features = [
        "hour", "day_of_week", "free_flow_speed_kmh",
        "rainfall_mm", "temperature_c"
    ]
    boolean_features = ["is_weekend", "is_peak_hour"]

    all_features = categorical_features + numerical_features + boolean_features
    X = df[all_features].copy()
    y_class = df["congestion_level"].copy()
    y_speed = df["observed_speed_kmh"].copy()
    y_delay = df["delay_mins"].copy()

    # Chronological Train-Test Split (80% train, 20% test on subsequent chronological dates)
    split_idx = int(len(df) * 0.80)
    split_timestamp = df.loc[split_idx, "timestamp"]
    print(f"Chronological split at: {split_timestamp}")
    print(f"Train samples: {split_idx} (earlier dates)")
    print(f"Test samples:  {len(df) - split_idx} (future dates for forecasting evaluation)")

    X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
    y_train_class, y_test_class = y_class.iloc[:split_idx], y_class.iloc[split_idx:]
    y_train_speed, y_test_speed = y_speed.iloc[:split_idx], y_speed.iloc[split_idx:]
    y_train_delay, y_test_delay = y_delay.iloc[:split_idx], y_delay.iloc[split_idx:]

    # Preprocessing Pipeline
    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), categorical_features),
            ("num", StandardScaler(), numerical_features),
            ("passthrough", "passthrough", boolean_features)
        ]
    )

    # 1. Baseline Model (Dummy Most-Frequent Baseline)
    print("\n--- Training Baseline Model (Most Frequent Classifier) ---")
    baseline_clf = Pipeline(steps=[
        ("preprocessor", preprocessor),
        ("classifier", DummyClassifier(strategy="most_frequent"))
    ])
    baseline_clf.fit(X_train, y_train_class)
    y_pred_base = baseline_clf.predict(X_test)

    base_acc = accuracy_score(y_test_class, y_pred_base)
    base_f1 = f1_score(y_test_class, y_pred_base, average="weighted", zero_division=0)
    print(f"Baseline Accuracy: {base_acc:.4f} | Weighted F1: {base_f1:.4f}")

    # 2. Logistic Regression Baseline
    print("\n--- Training Linear Baseline (Logistic Regression) ---")
    log_reg = Pipeline(steps=[
        ("preprocessor", preprocessor),
        ("classifier", LogisticRegression(max_iter=500, random_state=42))
    ])
    log_reg.fit(X_train, y_train_class)
    y_pred_lr = log_reg.predict(X_test)
    lr_acc = accuracy_score(y_test_class, y_pred_lr)
    lr_f1 = f1_score(y_test_class, y_pred_lr, average="weighted", zero_division=0)
    print(f"Logistic Regression Accuracy: {lr_acc:.4f} | Weighted F1: {lr_f1:.4f}")

    # 3. Candidate Production Model: Random Forest Classifier
    print("\n--- Training Production Candidate: Random Forest Classifier ---")
    rf_clf = Pipeline(steps=[
        ("preprocessor", preprocessor),
        ("classifier", RandomForestClassifier(
            n_estimators=100,
            max_depth=16,
            min_samples_split=4,
            random_state=42,
            n_jobs=-1
        ))
    ])
    rf_clf.fit(X_train, y_train_class)
    y_pred_rf = rf_clf.predict(X_test)

    rf_acc = accuracy_score(y_test_class, y_pred_rf)
    rf_prec = precision_score(y_test_class, y_pred_rf, average="weighted", zero_division=0)
    rf_rec = recall_score(y_test_class, y_pred_rf, average="weighted", zero_division=0)
    rf_f1 = f1_score(y_test_class, y_pred_rf, average="weighted", zero_division=0)
    classes = sorted(list(y_class.unique()))
    cm = confusion_matrix(y_test_class, y_pred_rf, labels=classes)

    print(f"Random Forest Accuracy:  {rf_acc:.4f}")
    print(f"Random Forest Precision: {rf_prec:.4f}")
    print(f"Random Forest Recall:    {rf_rec:.4f}")
    print(f"Random Forest F1-Score:  {rf_f1:.4f}")

    # 4. Continuous Regressors for Speed & Delay
    print("\n--- Training Continuous Regressors (Random Forest Regressor) ---")
    rf_reg_speed = Pipeline(steps=[
        ("preprocessor", preprocessor),
        ("regressor", RandomForestRegressor(n_estimators=80, max_depth=14, random_state=42, n_jobs=-1))
    ])
    rf_reg_speed.fit(X_train, y_train_speed)
    y_pred_speed = rf_reg_speed.predict(X_test)
    speed_mae = mean_absolute_error(y_test_speed, y_pred_speed)
    speed_rmse = np.sqrt(mean_squared_error(y_test_speed, y_pred_speed))
    speed_r2 = r2_score(y_test_speed, y_pred_speed)
    print(f"Speed Regressor -> MAE: {speed_mae:.2f} km/h | RMSE: {speed_rmse:.2f} km/h | R2: {speed_r2:.4f}")

    rf_reg_delay = Pipeline(steps=[
        ("preprocessor", preprocessor),
        ("regressor", RandomForestRegressor(n_estimators=80, max_depth=14, random_state=42, n_jobs=-1))
    ])
    rf_reg_delay.fit(X_train, y_train_delay)
    y_pred_delay = rf_reg_delay.predict(X_test)
    delay_mae = mean_absolute_error(y_test_delay, y_pred_delay)
    delay_rmse = np.sqrt(mean_squared_error(y_test_delay, y_pred_delay))
    delay_r2 = r2_score(y_test_delay, y_pred_delay)
    print(f"Delay Regressor -> MAE: {delay_mae:.2f} mins | RMSE: {delay_rmse:.2f} mins | R2: {delay_r2:.4f}")

    # 5. Extract Feature Importances
    rf_model = rf_clf.named_steps["classifier"]
    encoded_cat_names = list(rf_clf.named_steps["preprocessor"].named_transformers_["cat"].get_feature_names_out(categorical_features))
    transformed_feature_names = encoded_cat_names + numerical_features + boolean_features
    importances = rf_model.feature_importances_
    
    # Aggregate importance by high-level feature groups
    group_importances = {}
    for name, imp in zip(transformed_feature_names, importances):
        if name.startswith("segment_id"):
            group_importances["Road Segment / Corridor Topology"] = group_importances.get("Road Segment / Corridor Topology", 0.0) + imp
        elif name.startswith("weather_condition") or name in ["rainfall_mm", "temperature_c"]:
            group_importances["Weather & Rainfall Conditions"] = group_importances.get("Weather & Rainfall Conditions", 0.0) + imp
        elif name in ["hour", "is_peak_hour"]:
            group_importances["Hour of Day & Peak Period"] = group_importances.get("Hour of Day & Peak Period", 0.0) + imp
        elif name in ["day_of_week", "is_weekend"]:
            group_importances["Day of Week / Weekend Cycle"] = group_importances.get("Day of Week / Weekend Cycle", 0.0) + imp
        else:
            group_importances[name] = group_importances.get(name, 0.0) + imp

    feature_ranking = [
        {"feature": k, "importance_pct": round(v * 100, 2)}
        for k, v in sorted(group_importances.items(), key=lambda x: x[1], reverse=True)
    ]

    # Save models
    os.makedirs(settings.MODELS_DIR, exist_ok=True)
    joblib.dump(rf_clf, settings.MODELS_DIR / "congestion_classifier_rf.joblib")
    joblib.dump(rf_reg_speed, settings.MODELS_DIR / "speed_regressor_rf.joblib")
    joblib.dump(rf_reg_delay, settings.MODELS_DIR / "delay_regressor_rf.joblib")
    print(f"\n-> Saved models to {settings.MODELS_DIR}")

    # Save Evaluation Metrics JSON
    metrics_payload = {
        "model_name": "Bengaluru Mobility Random Forest Ensemble",
        "model_version": "v1.0.0",
        "model_type": "RandomForestClassifier & Regressor Pipeline",
        "validation_strategy": "Chronological (Time-Aware) Train-Test Split (80/20)",
        "train_sample_size": len(X_train),
        "test_sample_size": len(X_test),
        "train_date_range": f"{df['timestamp'].min().strftime('%Y-%m-%d')} to {split_timestamp.strftime('%Y-%m-%d')}",
        "test_date_range": f"{split_timestamp.strftime('%Y-%m-%d')} to {df['timestamp'].max().strftime('%Y-%m-%d')}",
        "classification_metrics": {
            "accuracy": round(rf_acc, 4),
            "precision_weighted": round(rf_prec, 4),
            "recall_weighted": round(rf_rec, 4),
            "f1_score_weighted": round(rf_f1, 4),
        },
        "regression_metrics": {
            "speed_prediction": {
                "mae_kmh": round(speed_mae, 2),
                "rmse_kmh": round(speed_rmse, 2),
                "r2_score": round(speed_r2, 4)
            },
            "delay_prediction": {
                "mae_minutes": round(delay_mae, 2),
                "rmse_minutes": round(delay_rmse, 2),
                "r2_score": round(delay_r2, 4)
            }
        },
        "baseline_comparison": {
            "dummy_baseline_accuracy": round(base_acc, 4),
            "dummy_baseline_f1": round(base_f1, 4),
            "logistic_regression_accuracy": round(lr_acc, 4),
            "logistic_regression_f1": round(lr_f1, 4),
            "random_forest_accuracy": round(rf_acc, 4),
            "random_forest_f1": round(rf_f1, 4),
            "accuracy_lift_over_dummy_pct": round(((rf_acc - base_acc) / base_acc) * 100, 1),
            "accuracy_lift_over_linear_pct": round(((rf_acc - lr_acc) / lr_acc) * 100, 1),
        },
        "feature_importances": feature_ranking,
        "confusion_matrix": {
            "classes": classes,
            "matrix": cm.tolist()
        },
        "trained_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%SZ")
    }

    metrics_file = settings.MODELS_DIR / "model_evaluation_metrics.json"
    with open(metrics_file, "w") as f:
        json.dump(metrics_payload, f, indent=2)
    print(f"-> Saved evaluation metrics to {metrics_file}")
    print("MODEL TRAINING & EVALUATION COMPLETED SUCCESSFULLY.")

if __name__ == "__main__":
    train_and_evaluate_models()
