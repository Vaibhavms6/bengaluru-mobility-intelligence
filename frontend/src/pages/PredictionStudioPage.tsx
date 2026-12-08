import React, { useState, useEffect } from 'react';
import {
  BrainCircuit,
  Calendar,
  Clock,
  CloudRain,
  Cpu,
  Gauge,
  HelpCircle,
  Play,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Layers,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { apiClient } from '../api/client';
import { RoadSegment, PredictionResponse, ModelMetrics } from '../types';

export const PredictionStudioPage: React.FC = () => {
  const [segments, setSegments] = useState<RoadSegment[]>([]);
  const [selectedSegment, setSelectedSegment] = useState<string>('BLR_SILKBOARD_HSR');
  const [targetDate, setTargetDate] = useState<string>('2026-10-25');
  const [targetHour, setTargetHour] = useState<number>(18); // Default 6:00 PM peak
  const [weatherCondition, setWeatherCondition] = useState<string>('Clear');
  const [rainfallMm, setRainfallMm] = useState<number>(0.0);
  
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initStudio = async () => {
      try {
        const [segList, modelMetrics] = await Promise.all([
          apiClient.getSegments(),
          apiClient.getModelMetrics(),
        ]);
        setSegments(segList);
        setMetrics(modelMetrics);
      } catch (err: any) {
        console.error(err);
      }
    };
    initStudio();
  }, []);

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.predictCongestion({
        segment_id: selectedSegment,
        target_date: targetDate,
        hour: targetHour,
        rainfall_mm: rainfallMm,
        weather_condition: weatherCondition,
      });
      setPrediction(res);
    } catch (err: any) {
      setError(err.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (level?: string) => {
    switch (level) {
      case 'SEVERE':
        return 'text-red-400 bg-red-500/10 border-red-500/30';
      case 'HIGH':
        return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
      case 'MODERATE':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
      default:
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-2">
          <h2 className="text-2xl font-bold text-white tracking-tight">AI Traffic Prediction Studio</h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            Random Forest Ensemble v1.0
          </span>
        </div>
        <p className="text-slate-400 text-sm mt-1">
          Forecast future corridor congestion, estimated speeds, and travel delays using a trained machine learning pipeline evaluated with chronological time-aware splits.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Interactive Input Form (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase text-slate-400 tracking-wider">
            <Cpu className="h-4 w-4 text-blue-400" />
            <span>Inference Input Parameters</span>
          </div>

          <form onSubmit={handlePredict} className="space-y-4">
            {/* Corridor Segment Selector */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Target Bengaluru Corridor Segment
              </label>
              <select
                value={selectedSegment}
                onChange={(e) => setSelectedSegment(e.target.value)}
                className="w-full bg-slate-800 text-slate-200 text-sm rounded-xl px-3.5 py-2.5 border border-slate-700 focus:outline-none focus:border-blue-500 transition"
              >
                {segments.map((seg) => (
                  <option key={seg.segment_id} value={seg.segment_id}>
                    {seg.name} ({seg.corridor})
                  </option>
                ))}
              </select>
            </div>

            {/* Target Date */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-blue-400" />
                <span>Forecast Date</span>
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full bg-slate-800 text-slate-200 text-sm rounded-xl px-3.5 py-2.5 border border-slate-700 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Target Hour Slider */}
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-300 mb-1.5">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-blue-400" />
                  <span>Time of Day (Hour)</span>
                </span>
                <span className="text-blue-400 font-bold">
                  {targetHour}:00 {targetHour >= 12 ? 'PM' : 'AM'}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="23"
                value={targetHour}
                onChange={(e) => setTargetHour(parseInt(e.target.value))}
                className="w-full accent-blue-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>00:00 (Night)</span>
                <span>09:00 (AM Peak)</span>
                <span>18:00 (PM Peak)</span>
                <span>23:00</span>
              </div>
            </div>

            {/* Weather Condition */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Simulated Weather Condition
              </label>
              <select
                value={weatherCondition}
                onChange={(e) => setWeatherCondition(e.target.value)}
                className="w-full bg-slate-800 text-slate-200 text-sm rounded-xl px-3.5 py-2.5 border border-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="Clear">Clear Skies</option>
                <option value="Partly Cloudy">Partly Cloudy</option>
                <option value="Rain">Moderate Rain (5-15mm)</option>
                <option value="Heavy Rain">Heavy Monsoon Downpour ({'>'}20mm)</option>
                <option value="Fog/Haze">Fog / Early Morning Haze</option>
              </select>
            </div>

            {/* Rainfall Slider */}
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-300 mb-1.5">
                <span className="flex items-center gap-1.5">
                  <CloudRain className="h-3.5 w-3.5 text-blue-400" />
                  <span>Precipitation Volume</span>
                </span>
                <span className="text-blue-400 font-bold">{rainfallMm} mm</span>
              </div>
              <input
                type="range"
                min="0"
                max="45"
                step="2.5"
                value={rainfallMm}
                onChange={(e) => setRainfallMm(parseFloat(e.target.value))}
                className="w-full accent-blue-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center space-x-2 transition shadow-lg shadow-blue-600/30 disabled:opacity-50 mt-6"
            >
              {loading ? (
                <>
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Executing Random Forest Pipeline...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-white" />
                  <span>Run AI Congestion Forecast</span>
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right: Forecast Output & Model Evaluation Metrics (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Prediction Results Card */}
          {prediction ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                    Predicted Outcome for {prediction.target_timestamp}
                  </div>
                  <h3 className="text-xl font-bold text-white mt-0.5">{prediction.segment_name}</h3>
                </div>
                <div
                  className={`px-3.5 py-1.5 rounded-xl border text-sm font-bold tracking-wide self-start ${getSeverityColor(
                    prediction.predicted_congestion_level
                  )}`}
                >
                  PREDICTED: {prediction.predicted_congestion_level}
                </div>
              </div>

              {/* Numerical Predictions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/60">
                  <span className="text-slate-400 text-xs block font-medium">Estimated Speed</span>
                  <div className="text-2xl font-bold text-amber-400 mt-1">
                    {prediction.predicted_speed_kmh} <span className="text-xs font-normal text-slate-400">km/h</span>
                  </div>
                  <span className="text-[11px] text-slate-400 mt-0.5 block">
                    Free-flow: {prediction.free_flow_speed_kmh} km/h
                  </span>
                </div>

                <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/60">
                  <span className="text-slate-400 text-xs block font-medium">Expected Delay</span>
                  <div className="text-2xl font-bold text-red-400 mt-1">
                    +{prediction.predicted_delay_mins} <span className="text-xs font-normal text-slate-400">mins</span>
                  </div>
                  <span className="text-[11px] text-slate-400 mt-0.5 block">Per vehicle transit</span>
                </div>

                <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/60">
                  <span className="text-slate-400 text-xs block font-medium">Model Confidence</span>
                  <div className="text-2xl font-bold text-blue-400 mt-1">
                    {(prediction.confidence_score * 100).toFixed(0)}%
                  </div>
                  <span className="text-[11px] text-emerald-400 mt-0.5 block font-medium">
                    ✓ High Ensemble Agreement
                  </span>
                </div>
              </div>

              {/* Explainability / Contributing Factors */}
              <div>
                <h4 className="text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  <span>Explainability: Key Model Attribution Factors</span>
                </h4>
                <div className="space-y-2">
                  {prediction.contributing_factors.map((f, idx) => (
                    <div key={idx} className="bg-slate-800/40 p-3 rounded-xl border border-slate-700/40 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-200">{f.factor}</span>
                        <span className="text-[11px] font-medium text-amber-400">{f.impact}</span>
                      </div>
                      <p className="text-slate-400 text-[11px] mt-1">{f.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Disclaimer */}
              <div className="bg-slate-800/30 p-3 rounded-lg border border-slate-700/40 text-[11px] text-slate-400">
                <span className="font-semibold text-slate-300">Statistical Boundary Note:</span>{' '}
                {prediction.disclaimer}
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[220px] text-slate-400">
              <BrainCircuit className="h-10 w-10 text-slate-600 mb-3" />
              <h3 className="font-semibold text-white">No Forecast Generated Yet</h3>
              <p className="text-xs max-w-sm mt-1">
                Configure your target corridor, future date, hour, and precipitation on the left and click "Run AI Congestion Forecast".
              </p>
            </div>
          )}

          {/* Model Architecture & Evaluation Benchmark Card */}
          {metrics && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <h3 className="font-bold text-white text-sm">Model Evaluation Benchmarks (Test Set Verification)</h3>
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  Chronological Split: {metrics.train_sample_size} train / {metrics.test_sample_size} test
                </span>
              </div>

              {/* Baseline Comparison Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800/80 text-slate-400 uppercase font-semibold">
                    <tr>
                      <th className="py-2 px-3">Model Architecture</th>
                      <th className="py-2 px-3">Test Accuracy</th>
                      <th className="py-2 px-3">Weighted F1</th>
                      <th className="py-2 px-3">Performance Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300">
                    <tr className="hover:bg-slate-800/30">
                      <td className="py-2.5 px-3 text-slate-400 font-medium">Dummy Classifier (Baseline)</td>
                      <td className="py-2.5 px-3">{(metrics.baseline_comparison.dummy_baseline_accuracy * 100).toFixed(1)}%</td>
                      <td className="py-2.5 px-3">{metrics.baseline_comparison.dummy_baseline_f1.toFixed(3)}</td>
                      <td className="py-2.5 px-3 text-slate-500">Most frequent class baseline</td>
                    </tr>
                    <tr className="hover:bg-slate-800/30">
                      <td className="py-2.5 px-3 text-slate-400 font-medium">Logistic Regression</td>
                      <td className="py-2.5 px-3">{(metrics.baseline_comparison.logistic_regression_accuracy * 100).toFixed(1)}%</td>
                      <td className="py-2.5 px-3">{metrics.baseline_comparison.logistic_regression_f1.toFixed(3)}</td>
                      <td className="py-2.5 px-3 text-slate-400">Linear feature boundary</td>
                    </tr>
                    <tr className="bg-blue-950/30 text-white font-semibold">
                      <td className="py-2.5 px-3 text-blue-300 flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-400" />
                        <span>Random Forest Ensemble (Deployed)</span>
                      </td>
                      <td className="py-2.5 px-3 text-emerald-400">
                        {(metrics.classification_metrics.accuracy * 100).toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3 text-emerald-400">
                        {metrics.classification_metrics.f1_score_weighted.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-3 text-emerald-400">
                        +{metrics.baseline_comparison.accuracy_lift_over_dummy_pct}% lift over baseline
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Continuous Regression Metrics */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700/50 text-xs">
                  <span className="text-slate-400 block text-[11px]">Speed Regressor Quality</span>
                  <span className="font-bold text-white text-sm">
                    MAE: {metrics.regression_metrics.speed_prediction.mae_kmh} km/h
                  </span>
                  <span className="text-slate-400 text-[10px] block mt-0.5">
                    R² Score: {metrics.regression_metrics.speed_prediction.r2_score}
                  </span>
                </div>
                <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700/50 text-xs">
                  <span className="text-slate-400 block text-[11px]">Delay Regressor Quality</span>
                  <span className="font-bold text-white text-sm">
                    MAE: {metrics.regression_metrics.delay_prediction.mae_minutes} mins
                  </span>
                  <span className="text-slate-400 text-[10px] block mt-0.5">
                    R² Score: {metrics.regression_metrics.delay_prediction.r2_score}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
