import {
  OverviewKPIs, RoadSegment, HotspotItem,
  CostAnalysisResponse, PredictionResponse, ModelMetrics,
  DataQualityReport, TrafficObservationItem, LiveStatusResponse
} from '../types';

const API_BASE = '/api';

export const apiClient = {
  async getHealth() {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error('Failed to fetch health status');
    return res.json();
  },

  async getLiveStatus(): Promise<LiveStatusResponse> {
    const res = await fetch(`${API_BASE}/live/status`);
    if (!res.ok) throw new Error('Failed to fetch live traffic status');
    return res.json();
  },

  async refreshLiveTelemetry(): Promise<LiveStatusResponse> {
    const res = await fetch(`${API_BASE}/live/refresh`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to refresh live telemetry');
    return res.json();
  },

  async getOverview(corridor?: string, segmentId?: string): Promise<OverviewKPIs> {
    const params = new URLSearchParams();
    if (corridor) params.append('corridor', corridor);
    if (segmentId) params.append('segment_id', segmentId);
    const res = await fetch(`${API_BASE}/overview?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch overview KPIs');
    return res.json();
  },

  async getSegments(): Promise<RoadSegment[]> {
    const res = await fetch(`${API_BASE}/segments`);
    if (!res.ok) throw new Error('Failed to fetch road segments');
    return res.json();
  },

  async getHotspots(): Promise<HotspotItem[]> {
    const res = await fetch(`${API_BASE}/hotspots`);
    if (!res.ok) throw new Error('Failed to fetch hotspots');
    return res.json();
  },

  async getTrends(segmentId?: string) {
    const url = segmentId ? `${API_BASE}/trends?segment_id=${segmentId}` : `${API_BASE}/trends`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch trends');
    return res.json();
  },

  async getWeatherImpact() {
    const res = await fetch(`${API_BASE}/weather-impact`);
    if (!res.ok) throw new Error('Failed to fetch weather impact');
    return res.json();
  },

  async postCostAnalysis(params: {
    daily_commuters: number;
    fuel_price_inr: number;
    time_value_inr_hr: number;
    modal_shift_target_pct: number;
  }): Promise<CostAnalysisResponse> {
    const res = await fetch(`${API_BASE}/cost-analysis`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Failed to compute cost analysis');
    return res.json();
  },

  async getModelMetrics(): Promise<ModelMetrics> {
    const res = await fetch(`${API_BASE}/predictions/metrics`);
    if (!res.ok) throw new Error('Failed to fetch model metrics');
    return res.json();
  },

  async predictCongestion(data: {
    segment_id: string;
    target_date: string;
    hour: number;
    rainfall_mm: number;
    weather_condition: string;
  }): Promise<PredictionResponse> {
    const res = await fetch(`${API_BASE}/predictions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Prediction failed' }));
      throw new Error(err.detail || 'Prediction failed');
    }
    return res.json();
  },

  async queryAssistant(query: string): Promise<{
    question: string;
    answer: string;
    category: string;
    grounded_data: Record<string, any>;
  }> {
    const res = await fetch(`${API_BASE}/insights/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    if (!res.ok) throw new Error('Failed to query assistant');
    return res.json();
  },

  async getDataQuality(): Promise<DataQualityReport> {
    const res = await fetch(`${API_BASE}/data-quality`);
    if (!res.ok) throw new Error('Failed to fetch data quality report');
    return res.json();
  },

  async getTrafficObservations(
    skip = 0,
    limit = 50,
    segmentId?: string,
    congestionLevel?: string
  ): Promise<{
    total: number;
    skip: number;
    limit: number;
    items: TrafficObservationItem[];
  }> {
    const params = new URLSearchParams({
      skip: skip.toString(),
      limit: limit.toString(),
    });
    if (segmentId) params.append('segment_id', segmentId);
    if (congestionLevel && congestionLevel !== 'ALL') {
      params.append('congestion_level', congestionLevel);
    }
    const res = await fetch(`${API_BASE}/traffic?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch traffic observations');
    return res.json();
  },
};
