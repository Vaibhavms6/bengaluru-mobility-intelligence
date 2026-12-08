import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  Radio,
  RefreshCw,
  AlertTriangle,
  Clock,
  Gauge,
  Navigation,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Activity,
  Layers,
  MapPin,
  Flame,
  Info
} from 'lucide-react';
import { apiClient } from '../api/client';
import { LiveStatusResponse, LiveCorridorItem } from '../types';

// Map controller to center view
const MapController: React.FC<{ targetCoords: [number, number] | null }> = ({ targetCoords }) => {
  const map = useMap();
  useEffect(() => {
    if (targetCoords) {
      map.flyTo(targetCoords, 14, { duration: 1.0 });
    }
  }, [targetCoords, map]);
  return null;
};

// Pulsating live radar pin
const createLiveRadarPin = (level: string) => {
  let color = '#10B981';
  let pulseColor = 'rgba(16, 185, 129, 0.4)';
  if (level === 'MODERATE') {
    color = '#F59E0B';
    pulseColor = 'rgba(245, 158, 11, 0.4)';
  } else if (level === 'HIGH') {
    color = '#F97316';
    pulseColor = 'rgba(249, 115, 22, 0.5)';
  } else if (level === 'SEVERE') {
    color = '#EF4444';
    pulseColor = 'rgba(239, 68, 68, 0.6)';
  }

  const svgHtml = `
    <div style="position: relative; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center;">
      <div style="
        position: absolute;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        background-color: ${pulseColor};
        animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
      "></div>
      <div style="
        position: relative;
        background-color: ${color};
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 2.5px solid #ffffff;
        box-shadow: 0 0 10px ${color};
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="width: 6px; height: 6px; background: white; border-radius: 50%;"></div>
      </div>
    </div>
  `;

  return L.divIcon({
    html: svgHtml,
    className: 'custom-live-radar-pin',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  });
};

export const LiveTrackingPage: React.FC = () => {
  const [liveData, setLiveData] = useState<LiveStatusResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [targetCoords, setTargetCoords] = useState<[number, number] | null>(null);
  const [activeCorridor, setActiveCorridor] = useState<LiveCorridorItem | null>(null);
  const [countdown, setCountdown] = useState<number>(15);

  const BENGALURU_CENTER: [number, number] = [12.9716, 77.5946];

  const fetchLiveStatus = async () => {
    try {
      const res = await apiClient.getLiveStatus();
      setLiveData(res);
      if (!activeCorridor && res.corridors.length > 0) {
        setActiveCorridor(res.corridors[0]);
      }
    } catch (err) {
      console.error('Error fetching live tracking:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    setCountdown(15);
    try {
      const res = await apiClient.refreshLiveTelemetry();
      setLiveData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  // 15-second polling loop
  useEffect(() => {
    fetchLiveStatus();
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchLiveStatus();
          return 15;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const getCorridorColor = (level: string) => {
    switch (level) {
      case 'SEVERE':
        return '#EF4444';
      case 'HIGH':
        return '#F97316';
      case 'MODERATE':
        return '#F59E0B';
      default:
        return '#10B981';
    }
  };

  const handleSelectCorridor = (c: LiveCorridorItem) => {
    setActiveCorridor(c);
    setTargetCoords([c.center_lat, c.center_lng]);
  };

  if (loading && !liveData) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center space-y-3">
          <RefreshCw className="h-8 w-8 text-blue-500 animate-spin" />
          <p className="text-slate-400 text-sm">Connecting to live Bengaluru traffic telemetry stream...</p>
        </div>
      </div>
    );
  }

  const summary = liveData?.citywide_summary;
  const isTomTomLive = liveData?.data_source === 'LIVE_TOMTOM_FLOW_API';

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto h-[calc(100vh-65px)] flex flex-col">
      {/* Live Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <span className="relative flex h-3 w-3">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isTomTomLive ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-3 w-3 ${isTomTomLive ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
            </span>
            <h2 className="text-2xl font-bold text-white tracking-tight">Bengaluru Live Traffic Radar & Telemetry</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                isTomTomLive
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
              }`}
            >
              {isTomTomLive ? 'TomTom Live API Online' : 'Simulated Clock-Calibrated Stream'}
            </span>
          </div>
          <p className="text-slate-400 text-xs mt-1 flex items-center gap-2">
            <span>Clock: <strong className="text-slate-200">{liveData?.timestamp}</strong></span>
            <span>•</span>
            <span className="text-blue-400 font-mono">Source: {liveData?.data_source}</span>
          </p>
        </div>

        {/* Live Controls */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
            <Clock className="h-3.5 w-3.5 text-blue-400" />
            <span className="text-slate-400">Auto-refresh in:</span>
            <span className="text-white font-mono font-bold">{countdown}s</span>
          </div>

          <button
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition shadow-lg shadow-blue-600/30 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Poll Now</span>
          </button>
        </div>
      </div>

      {/* Citywide Live KPI Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Live Citywide Avg Speed</span>
            <Gauge className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1">
            {summary?.average_speed_kmh} <span className="text-xs font-normal text-slate-400">km/h</span>
          </div>
          <span className="text-[11px] text-amber-400">Across 12 arterial corridors</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Live Average Delay</span>
            <Clock className="h-4 w-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-red-400 mt-1">
            +{summary?.average_delay_mins} <span className="text-xs font-normal text-slate-400">mins</span>
          </div>
          <span className="text-[11px] text-slate-400">Per transit trip right now</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Active Severe Chokepoints</span>
            <Flame className="h-4 w-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-500 mt-1">
            {summary?.severe_bottlenecks_count} <span className="text-xs font-normal text-slate-400">/ 12</span>
          </div>
          <span className="text-[11px] text-red-400 font-medium">Critical queue saturation</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>City Gridlock Risk Level</span>
            <Activity className="h-4 w-4 text-blue-400" />
          </div>
          <div className="text-lg font-bold text-white mt-1">
            <span
              className={`px-2 py-0.5 rounded text-xs uppercase font-extrabold ${
                summary?.gridlock_risk_level === 'SEVERE'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              }`}
            >
              {summary?.gridlock_risk_level} RISK
            </span>
          </div>
          <span className="text-[11px] text-slate-400">{summary?.active_alerts_count} Active traffic bulletins</span>
        </div>
      </div>

      {/* Active Alerts Ticker */}
      {liveData?.alerts && liveData.alerts.length > 0 && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex items-center space-x-3 text-xs overflow-x-auto">
          <div className="flex items-center space-x-1.5 px-2 py-1 rounded bg-red-500/20 text-red-400 font-bold shrink-0">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>LIVE ALERTS</span>
          </div>
          <div className="flex items-center space-x-6 text-slate-300 whitespace-nowrap">
            {liveData.alerts.map((al, idx) => (
              <span key={idx} className="flex items-center space-x-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />
                <span className="text-slate-400 font-semibold">{al.corridor}:</span>
                <span className="text-slate-200">{al.message}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Main Split: Live Interactive Map + Corridor Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-[460px]">
        {/* Map Container (3 cols) */}
        <div className="lg:col-span-3 bg-slate-900 rounded-2xl border border-slate-800 p-2 overflow-hidden relative shadow-xl">
          <MapContainer
            center={BENGALURU_CENTER}
            zoom={12}
            scrollWheelZoom={true}
            style={{ width: '100%', height: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MapController targetCoords={targetCoords} />

            {/* Render Live Polylines */}
            {liveData?.corridors.map((c) => {
              const color = getCorridorColor(c.congestion_level);
              return (
                <Polyline
                  key={`line-live-${c.segment_id}`}
                  positions={[
                    [c.start_lat, c.start_lng],
                    [c.center_lat, c.center_lng],
                    [c.end_lat, c.end_lng],
                  ]}
                  pathOptions={{
                    color: color,
                    weight: 6,
                    opacity: 0.9,
                    dashArray: c.congestion_level === 'SEVERE' ? '6, 8' : undefined,
                  }}
                />
              );
            })}

            {/* Render Live Pulsating Markers */}
            {liveData?.corridors.map((c) => (
              <Marker
                key={`marker-live-${c.segment_id}`}
                position={[c.center_lat, c.center_lng]}
                icon={createLiveRadarPin(c.congestion_level)}
                eventHandlers={{
                  click: () => handleSelectCorridor(c),
                }}
              >
                <Popup>
                  <div className="p-1 space-y-2 text-slate-100 max-w-xs">
                    <div className="border-b border-slate-700 pb-1.5 flex justify-between items-start">
                      <div>
                        <div className="font-bold text-sm text-white">{c.name}</div>
                        <div className="text-[11px] text-slate-400">{c.corridor}</div>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 font-bold">
                        LIVE
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-800/80 p-2 rounded">
                        <span className="text-slate-400 block text-[10px]">Current Speed</span>
                        <span className="font-bold text-amber-400 text-sm">{c.current_speed_kmh} km/h</span>
                        <span className="text-[10px] text-slate-400 block">Free-flow: {c.free_flow_speed_kmh}</span>
                      </div>
                      <div className="bg-slate-800/80 p-2 rounded">
                        <span className="text-slate-400 block text-[10px]">Current Delay</span>
                        <span className="font-bold text-red-400 text-sm">+{c.current_delay_mins} min</span>
                        <span className="text-[10px] text-slate-400 block">Trend: {c.trend}</span>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          {/* Floating live source badge */}
          <div className="absolute bottom-4 left-4 z-[500] bg-slate-900/90 border border-slate-700/80 backdrop-blur-md px-3 py-2 rounded-xl shadow-lg text-xs space-y-0.5">
            <div className="font-semibold text-white flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Live Telemetry Radar Feed Active</span>
            </div>
            <div className="text-slate-400 text-[11px]">
              Continuous 15-second telemetry loop across 12 corridors
            </div>
          </div>
        </div>

        {/* Right Sidebar: Active Live Corridor Diagnostic Card */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 flex flex-col justify-between overflow-y-auto space-y-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold uppercase text-slate-400 tracking-wider mb-3">
              <Radio className="h-4 w-4 text-red-400 animate-pulse" />
              <span>Live Corridor Telemetry</span>
            </div>

            {activeCorridor ? (
              <div className="space-y-4 bg-slate-800/60 p-4 rounded-xl border border-slate-700/60">
                <div>
                  <h3 className="font-bold text-white text-base leading-snug">{activeCorridor.name}</h3>
                  <p className="text-xs text-blue-400 mt-0.5">{activeCorridor.corridor}</p>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-700/50">
                    <span className="text-slate-400">Live Observed Speed</span>
                    <span className="font-bold text-amber-400 text-sm">{activeCorridor.current_speed_kmh} km/h</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/50">
                    <span className="text-slate-400">Free-Flow Baseline</span>
                    <span className="font-semibold text-slate-300">{activeCorridor.free_flow_speed_kmh} km/h</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/50">
                    <span className="text-slate-400">Live Travel Delay</span>
                    <span className="font-bold text-red-400 text-sm">+{activeCorridor.current_delay_mins} mins</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/50">
                    <span className="text-slate-400">Live Congestion Index</span>
                    <span className="font-semibold text-purple-400">{activeCorridor.congestion_index} / 100</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/50">
                    <span className="text-slate-400">Real-Time Trend</span>
                    <span className="font-semibold text-white flex items-center gap-1">
                      {activeCorridor.trend === 'WORSENING' ? (
                        <>
                          <TrendingDown className="h-3.5 w-3.5 text-red-400" />
                          <span className="text-red-400">Worsening</span>
                        </>
                      ) : activeCorridor.trend === 'IMPROVING' ? (
                        <>
                          <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Improving</span>
                        </>
                      ) : (
                        <span className="text-slate-300">Stable</span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Last Telemetry Ping</span>
                    <span className="font-mono text-[10px] text-slate-400">{activeCorridor.last_updated}</span>
                  </div>
                </div>

                <div className="pt-1">
                  <span
                    className={`block text-center py-1.5 rounded-lg text-xs font-bold border ${
                      activeCorridor.congestion_level === 'SEVERE'
                        ? 'bg-red-500/20 text-red-400 border-red-500/40'
                        : activeCorridor.congestion_level === 'HIGH'
                        ? 'bg-orange-500/20 text-orange-400 border-orange-500/40'
                        : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    }`}
                  >
                    STATUS: {activeCorridor.congestion_level} BOTTLENECK
                  </span>
                </div>
              </div>
            ) : null}

            {/* Corridor Selector List */}
            <div className="mt-4 space-y-1">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                All Corridors Real-Time Status
              </span>
              <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                {liveData?.corridors.map((c) => (
                  <button
                    key={c.segment_id}
                    onClick={() => handleSelectCorridor(c)}
                    className={`w-full flex items-center justify-between text-left p-2 rounded-lg text-xs transition ${
                      activeCorridor?.segment_id === c.segment_id
                        ? 'bg-red-600/20 border border-red-500/40 text-red-300 font-semibold'
                        : 'hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="truncate pr-2">{c.name}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        c.congestion_level === 'SEVERE'
                          ? 'text-red-400 bg-red-950/60'
                          : c.congestion_level === 'HIGH'
                          ? 'text-orange-400 bg-orange-950/60'
                          : 'text-amber-400 bg-amber-950/60'
                      }`}
                    >
                      {c.current_speed_kmh} km/h
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700/50 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300">Live Integration Note:</span> Real-time telemetry dynamically adjusts with diurnal rush hour curves. To plug in a live enterprise feed, set <code className="text-blue-300 font-mono">TOMTOM_API_KEY</code> in <code className="text-blue-300 font-mono">.env</code>.
          </div>
        </div>
      </div>
    </div>
  );
};
