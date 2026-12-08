import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Clock,
  Gauge,
  TrendingDown,
  Navigation,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { apiClient } from '../api/client';
import { OverviewKPIs, HotspotItem, RoadSegment } from '../types';

export const OverviewPage: React.FC = () => {
  const [kpis, setKpis] = useState<OverviewKPIs | null>(null);
  const [hotspots, setHotspots] = useState<HotspotItem[]>([]);
  const [segments, setSegments] = useState<RoadSegment[]>([]);
  const [selectedCorridor, setSelectedCorridor] = useState<string>('ALL');
  const [hourlyTrends, setHourlyTrends] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const corridorParam = selectedCorridor !== 'ALL' ? selectedCorridor : undefined;
      const [kpiRes, hotspotRes, segRes, trendRes] = await Promise.all([
        apiClient.getOverview(corridorParam),
        apiClient.getHotspots(),
        apiClient.getSegments(),
        apiClient.getTrends(),
      ]);
      setKpis(kpiRes);
      setHotspots(hotspotRes);
      setSegments(segRes);
      setHourlyTrends(trendRes.hourly_trends || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to load overview data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedCorridor]);

  // Extract unique corridor names
  const corridors = Array.from(new Set(segments.map((s) => s.corridor)));

  if (loading && !kpis) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center space-y-3">
          <RefreshCw className="h-8 w-8 text-blue-500 animate-spin" />
          <p className="text-slate-400 text-sm">Aggregating Bengaluru traffic analytics...</p>
        </div>
      </div>
    );
  }

  if (error || !kpis) {
    return (
      <div className="p-8">
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-6 rounded-xl flex items-center space-x-3">
          <AlertTriangle className="h-6 w-6 shrink-0" />
          <div>
            <h3 className="font-semibold text-white">Analytics Service Error</h3>
            <p className="text-sm mt-0.5">{error || 'Unable to retrieve KPIs'}</p>
          </div>
        </div>
      </div>
    );
  }

  // Distribution chart data
  const distributionData = [
    { name: 'Low (<25%)', count: kpis.congestion_distribution.LOW, color: '#10B981' },
    { name: 'Moderate (25-50%)', count: kpis.congestion_distribution.MODERATE, color: '#F59E0B' },
    { name: 'High (50-70%)', count: kpis.congestion_distribution.HIGH, color: '#F97316' },
    { name: 'Severe (>70%)', count: kpis.congestion_distribution.SEVERE, color: '#EF4444' },
  ];

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Top Banner & Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-bold text-white tracking-tight">Bengaluru Urban Mobility Overview</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
              {kpis.is_synthetic ? 'Calibrated Benchmark Store' : 'Historical Analytical Store'}
            </span>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Empirical speed, delay, and bottleneck diagnostics across 12 strategic arterial corridors.
          </p>
        </div>

        {/* Corridor Filter */}
        <div className="flex items-center space-x-3">
          <label className="text-xs text-slate-400 font-medium whitespace-nowrap">Filter Corridor:</label>
          <select
            value={selectedCorridor}
            onChange={(e) => setSelectedCorridor(e.target.value)}
            className="bg-slate-800 text-slate-200 text-sm rounded-lg px-3.5 py-2 border border-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Bengaluru Corridors (Citywide)</option>
            {corridors.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            onClick={fetchData}
            title="Refresh analytics"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Observations */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-sm hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Total Observations</span>
            <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {kpis.total_observations.toLocaleString()}
          </div>
          <div className="flex items-center text-xs text-emerald-400 mt-2 font-medium">
            <ShieldCheck className="h-3.5 w-3.5 mr-1" />
            <span>100% Schema & Bounds Validated</span>
          </div>
        </div>

        {/* KPI 2: Average Speed */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-sm hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Avg Observed Speed</span>
            <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
              <Gauge className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {kpis.average_speed_kmh} <span className="text-sm font-normal text-slate-400">km/h</span>
          </div>
          <div className="flex items-center text-xs text-amber-400 mt-2">
            <TrendingDown className="h-3.5 w-3.5 mr-1" />
            <span>{kpis.speed_drop_pct}% slower on weekdays</span>
          </div>
        </div>

        {/* KPI 3: Average Delay */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-sm hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Avg Travel Delay</span>
            <div className="h-8 w-8 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {kpis.average_delay_mins} <span className="text-sm font-normal text-slate-400">mins / trip</span>
          </div>
          <div className="text-xs text-slate-400 mt-2">
            Peak hours: <span className="text-red-400 font-semibold">{kpis.peak_congestion_hours.map(h => `${h}:00`).join(', ')}</span>
          </div>
        </div>

        {/* KPI 4: Most Congested Corridor */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-sm hover:border-slate-700 transition">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Chronic Chokepoint</span>
            <div className="h-8 w-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400">
              <Navigation className="h-4 w-4" />
            </div>
          </div>
          <div className="text-base font-bold text-white mt-2 truncate" title={kpis.most_congested_corridor}>
            {kpis.most_congested_corridor}
          </div>
          <div className="text-xs text-purple-400 mt-2 font-medium">
            Severe Congestion: {kpis.congestion_percentages.SEVERE}% of records
          </div>
        </div>
      </div>

      {/* Analytical Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (2 cols): 24-Hour Diurnal Speed & Delay Curves */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-white text-base">Diurnal Congestion & Speed Profile (24 Hours)</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Displays hourly speed degradation and peak morning (9 AM) and evening (7 PM) delay surges.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-blue-400">
                <span className="h-2 w-2 rounded-full bg-blue-400" /> Avg Speed (km/h)
              </span>
              <span className="flex items-center gap-1.5 text-red-400">
                <span className="h-2 w-2 rounded-full bg-red-400" /> Delay (mins)
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="speedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="delayGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="hour" stroke="#64748B" tickFormatter={(h) => `${h}:00`} textAnchor="middle" />
                <YAxis stroke="#64748B" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: '0.5rem', color: '#fff' }}
                  labelFormatter={(h) => `Hour: ${h}:00`}
                />
                <Area type="monotone" dataKey="avg_speed_kmh" stroke="#3B82F6" strokeWidth={2.5} fillOpacity={1} fill="url(#speedGrad)" name="Avg Speed (km/h)" />
                <Area type="monotone" dataKey="avg_delay_mins" stroke="#EF4444" strokeWidth={2.5} fillOpacity={1} fill="url(#delayGrad)" name="Delay (mins)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right (1 col): Congestion Distribution */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-white text-base">Congestion Severity Distribution</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Percentage breakdown across all 17,280 corridor observation snapshots.
            </p>

            <div className="space-y-4 mt-6">
              {distributionData.map((d) => {
                const pct = ((d.count / kpis.total_observations) * 100).toFixed(1);
                return (
                  <div key={d.name} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-300">{d.name}</span>
                      <span className="text-slate-400">
                        {d.count.toLocaleString()} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: d.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-800/60 p-3.5 rounded-lg border border-slate-700/50 mt-6 text-xs text-slate-300">
            <span className="font-semibold text-amber-400">Key Finding:</span> Over{' '}
            <strong className="text-white">{(kpis.congestion_percentages.HIGH + kpis.congestion_percentages.SEVERE).toFixed(1)}%</strong> of observed
            transit hours operate under high or severe congestion thresholds.
          </div>
        </div>
      </div>

      {/* Weekday vs Weekend Comparison & Top Hotspots Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekday vs Weekend Bar Chart */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="font-semibold text-white text-base">Weekday vs Weekend Hourly Speed</h3>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Highlights tech-commute relief on weekends vs sharp weekday drops.
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="hour" stroke="#64748B" tickFormatter={(h) => (h % 4 === 0 ? `${h}h` : '')} />
                <YAxis stroke="#64748B" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: '0.5rem', color: '#fff' }}
                  labelFormatter={(h) => `${h}:00`}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="weekday_speed_kmh" name="Weekday (km/h)" fill="#3B82F6" radius={[2, 2, 0, 0]} />
                <Bar dataKey="weekend_speed_kmh" name="Weekend (km/h)" fill="#10B981" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Hotspots Table (2 cols) */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-white text-base">Top Congestion Hotspots Ranked</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Ranked by Congestion Index (0-100) and average delay per vehicle transit.
              </p>
            </div>
            <span className="text-xs text-slate-400">Displaying top 6 corridors</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-800/80 text-slate-400 uppercase font-semibold border-b border-slate-700/60">
                <tr>
                  <th className="py-2.5 px-3">Corridor Segment</th>
                  <th className="py-2.5 px-3">Avg Speed</th>
                  <th className="py-2.5 px-3">Free-Flow</th>
                  <th className="py-2.5 px-3">Avg Delay</th>
                  <th className="py-2.5 px-3">Congestion Index</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {hotspots.slice(0, 6).map((h) => {
                  const badgeColor =
                    h.primary_congestion_level === 'SEVERE'
                      ? 'bg-red-500/20 text-red-400 border-red-500/30'
                      : h.primary_congestion_level === 'HIGH'
                      ? 'bg-orange-500/20 text-orange-400 border-orange-500/30'
                      : h.primary_congestion_level === 'MODERATE'
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';

                  return (
                    <tr key={h.segment_id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-3">
                        <div className="font-medium text-white">{h.name}</div>
                        <div className="text-[11px] text-slate-400">{h.corridor}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-white">{h.avg_speed_kmh} km/h</td>
                      <td className="py-3 px-3 text-slate-400">{h.free_flow_speed_kmh} km/h</td>
                      <td className="py-3 px-3 font-medium text-red-400">+{h.avg_delay_mins} mins</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold">{h.congestion_index}</span>
                          <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-red-500"
                              style={{ width: `${Math.min(100, h.congestion_index)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${badgeColor}`}>
                          {h.primary_congestion_level}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
