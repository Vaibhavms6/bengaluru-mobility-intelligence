import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { App } from './App';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';

// Mock API client calls to prevent network fetches in unit tests
vi.mock('./api/client', () => ({
  apiClient: {
    getOverview: vi.fn().mockResolvedValue({
      total_observations: 17280,
      average_speed_kmh: 23.4,
      average_delay_mins: 8.5,
      total_corridors: 12,
      peak_congestion_hours: [9, 18, 19],
      congestion_distribution: { LOW: 4000, MODERATE: 5000, HIGH: 4500, SEVERE: 3780 },
      congestion_percentages: { LOW: 23.1, MODERATE: 28.9, HIGH: 26.0, SEVERE: 21.9 },
      weekday_avg_speed_kmh: 21.2,
      weekend_avg_speed_kmh: 31.8,
      speed_drop_pct: 33.3,
      most_congested_corridor: 'Outer Ring Road IT Corridor',
      data_provenance_badge: 'CALIBRATED BENCHMARK',
      is_synthetic: true,
    }),
    getHotspots: vi.fn().mockResolvedValue([]),
    getSegments: vi.fn().mockResolvedValue([]),
    getTrends: vi.fn().mockResolvedValue({ hourly_trends: [], day_of_week_trends: [] }),
    getWeatherImpact: vi.fn().mockResolvedValue({
      conditions: [],
      correlation_analysis: { rainfall_to_congestion_index_pearson_r: 0.42 },
    }),
    getModelMetrics: vi.fn().mockResolvedValue({
      classification_metrics: { accuracy: 0.9005 },
    }),
    getDataQuality: vi.fn().mockResolvedValue(null),
    getLiveStatus: vi.fn().mockResolvedValue({
      status: 'ONLINE_LIVE_STREAMING',
      is_live: true,
      data_source: 'LIVE_CALIBRATED_STREAM',
      timestamp: '2026-10-21 11:45:00 IST',
      clock_time: '11:45:00 AM',
      city: 'Bengaluru, Karnataka, India',
      citywide_summary: {
        average_speed_kmh: 21.4,
        average_delay_mins: 9.2,
        monitored_corridors: 12,
        severe_bottlenecks_count: 2,
        active_alerts_count: 3,
        gridlock_risk_level: 'ELEVATED'
      },
      alerts: [],
      corridors: []
    }),
  },
}));

describe('Bengaluru Mobility Intelligence Frontend', () => {
  it('renders top navbar branding and dynamic metrics badges', async () => {
    await React.act(async () => {
      render(<Navbar activeTab="overview" />);
    });
    expect(screen.getByText('Bengaluru Mobility Intelligence')).toBeInTheDocument();
    expect(screen.getByText(/AI Traffic Analytics/i)).toBeInTheDocument();
    expect(await screen.findByText(/17,280 Obs/i)).toBeInTheDocument();
    expect(await screen.findByText(/90\.0% Acc/i)).toBeInTheDocument();
  });

  it('renders all 7 analytical sidebar navigation items including live tracking', () => {
    const mockSetActive = vi.fn();
    render(<Sidebar activeTab="overview" setActiveTab={mockSetActive} />);

    expect(screen.getByText('Overview Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Live Traffic Radar')).toBeInTheDocument();
    expect(screen.getByText('Interactive Traffic Map')).toBeInTheDocument();
    expect(screen.getByText('AI Prediction Studio')).toBeInTheDocument();
    expect(screen.getByText('Traffic Insights & AI')).toBeInTheDocument();
    expect(screen.getByText('Mobility Cost Analysis')).toBeInTheDocument();
    expect(screen.getByText('Data Explorer & Export')).toBeInTheDocument();
  });

  it('triggers tab switching callback on click', () => {
    const mockSetActive = vi.fn();
    render(<Sidebar activeTab="overview" setActiveTab={mockSetActive} />);

    const predictionTab = screen.getByText('AI Prediction Studio');
    fireEvent.click(predictionTab);
    expect(mockSetActive).toHaveBeenCalledWith('prediction');
  });

  it('renders main application container without crashing', async () => {
    let container;
    await React.act(async () => {
      const rendered = render(<App />);
      container = rendered.container;
    });
    expect(container).toBeInTheDocument();
  });
});
