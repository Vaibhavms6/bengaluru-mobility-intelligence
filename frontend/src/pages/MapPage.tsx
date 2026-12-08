import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  MapPin,
  Navigation,
  ShieldCheck,
  Info,
  Clock,
  Gauge,
  Layers,
  ChevronRight
} from 'lucide-react';
import { apiClient } from '../api/client';
import { HotspotItem, RoadSegment } from '../types';

// Helper component to smoothly fly to selected coordinates
const MapController: React.FC<{ targetCoords: [number, number] | null }> = ({ targetCoords }) => {
  const map = useMap();
  useEffect(() => {
    if (targetCoords) {
      map.flyTo(targetCoords, 14, { duration: 1.2 });
    }
  }, [targetCoords, map]);
  return null;
};

// Create custom SVG markers for Leaflet with traffic color coding
const createTrafficIcon = (level: string) => {
  let color = '#10B981'; // Low
  if (level === 'MODERATE') color = '#F59E0B';
  if (level === 'HIGH') color = '#F97316';
  if (level === 'SEVERE') color = '#EF4444';

  const svgHtml = `
    <div style="
      background-color: ${color};
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 3px solid #ffffff;
      box-shadow: 0 0 12px ${color}88, 0 4px 6px rgba(0,0,0,0.4);
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
    </div>
  `;

  return L.divIcon({
    html: svgHtml,
    className: 'custom-traffic-pin',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
};

export const MapPage: React.FC = () => {
  const [hotspots, setHotspots] = useState<HotspotItem[]>([]);
  const [segments, setSegments] = useState<RoadSegment[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL');
  const [activeSegment, setActiveSegment] = useState<HotspotItem | null>(null);
  const [targetCoords, setTargetCoords] = useState<[number, number] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Bengaluru coordinates [lat, lng]
  const BENGALURU_CENTER: [number, number] = [12.9716, 77.5946];

  useEffect(() => {
    const loadMapData = async () => {
      try {
        setLoading(true);
        const [hotspotData, segData] = await Promise.all([
          apiClient.getHotspots(),
          apiClient.getSegments(),
        ]);
        setHotspots(hotspotData);
        setSegments(segData);
        if (hotspotData.length > 0) {
          setActiveSegment(hotspotData[0]);
        }
      } catch (err) {
        console.error('Failed to load map points', err);
      } finally {
        setLoading(false);
      }
    };
    loadMapData();
  }, []);

  const filteredHotspots = hotspots.filter((h) => {
    if (selectedLevel === 'ALL') return true;
    return h.primary_congestion_level === selectedLevel;
  });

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

  const handleSelectCorridor = (item: HotspotItem) => {
    setActiveSegment(item);
    setTargetCoords([item.center_lat, item.center_lng]);
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto h-[calc(100vh-65px)] flex flex-col">
      {/* Top Header & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-bold text-white tracking-tight">Interactive Bengaluru Traffic Map</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              OpenStreetMap Geospatial Layer
            </span>
          </div>
          <p className="text-slate-400 text-sm mt-0.5">
            Real geographic coordinates across Bengaluru's arterial corridors. Markers & paths reflect speed degradation.
          </p>
        </div>

        {/* Severity Filter Buttons */}
        <div className="flex items-center space-x-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setSelectedLevel('ALL')}
            className={`px-3 py-1.5 rounded-lg transition font-medium ${
              selectedLevel === 'ALL' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            All ({hotspots.length})
          </button>
          <button
            onClick={() => setSelectedLevel('SEVERE')}
            className={`px-3 py-1.5 rounded-lg transition font-medium ${
              selectedLevel === 'SEVERE' ? 'bg-red-600 text-white shadow' : 'text-slate-400 hover:text-red-400'
            }`}
          >
            Severe
          </button>
          <button
            onClick={() => setSelectedLevel('HIGH')}
            className={`px-3 py-1.5 rounded-lg transition font-medium ${
              selectedLevel === 'HIGH' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-orange-400'
            }`}
          >
            High
          </button>
          <button
            onClick={() => setSelectedLevel('MODERATE')}
            className={`px-3 py-1.5 rounded-lg transition font-medium ${
              selectedLevel === 'MODERATE' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-amber-400'
            }`}
          >
            Moderate
          </button>
          <button
            onClick={() => setSelectedLevel('LOW')}
            className={`px-3 py-1.5 rounded-lg transition font-medium ${
              selectedLevel === 'LOW' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-emerald-400'
            }`}
          >
            Low
          </button>
        </div>
      </div>

      {/* Main Map View & Corridor Sidebar Split */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-[500px]">
        {/* Map Container (3 cols) */}
        <div className="lg:col-span-3 bg-slate-900 rounded-2xl border border-slate-800 p-2 overflow-hidden relative shadow-xl">
          {loading ? (
            <div className="h-full w-full flex items-center justify-center bg-slate-950 text-slate-400 text-sm">
              Loading geospatial coordinates and Leaflet map...
            </div>
          ) : (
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

              {/* Render Polylines for each Corridor Segment */}
              {filteredHotspots.map((h) => {
                const color = getCorridorColor(h.primary_congestion_level);
                return (
                  <Polyline
                    key={`line-${h.segment_id}`}
                    positions={[
                      [h.start_lat, h.start_lng],
                      [h.center_lat, h.center_lng],
                      [h.end_lat, h.end_lng],
                    ]}
                    pathOptions={{
                      color: color,
                      weight: 5,
                      opacity: 0.85,
                      dashArray: h.primary_congestion_level === 'SEVERE' ? '8, 8' : undefined,
                    }}
                  />
                );
              })}

              {/* Render Markers for Center Coordinates */}
              {filteredHotspots.map((h) => (
                <Marker
                  key={`marker-${h.segment_id}`}
                  position={[h.center_lat, h.center_lng]}
                  icon={createTrafficIcon(h.primary_congestion_level)}
                  eventHandlers={{
                    click: () => handleSelectCorridor(h),
                  }}
                >
                  <Popup>
                    <div className="p-1 space-y-2 text-slate-100 max-w-xs">
                      <div className="border-b border-slate-700 pb-1.5">
                        <div className="font-bold text-sm text-white">{h.name}</div>
                        <div className="text-[11px] text-slate-400">{h.corridor}</div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-slate-800/80 p-2 rounded">
                          <span className="text-slate-400 block text-[10px]">Avg Speed</span>
                          <span className="font-bold text-white text-sm">{h.avg_speed_kmh} km/h</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">Free-flow: {h.free_flow_speed_kmh}</span>
                        </div>
                        <div className="bg-slate-800/80 p-2 rounded">
                          <span className="text-slate-400 block text-[10px]">Avg Delay</span>
                          <span className="font-bold text-red-400 text-sm">+{h.avg_delay_mins} min</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">Index: {h.congestion_index}/100</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] pt-1">
                        <span className="text-slate-400">Severity Status:</span>
                        <span
                          className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                            h.primary_congestion_level === 'SEVERE'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                              : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                          }`}
                        >
                          {h.primary_congestion_level}
                        </span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}

          {/* Map Overlay Badge */}
          <div className="absolute bottom-4 left-4 z-[500] bg-slate-900/90 border border-slate-700/80 backdrop-blur-md px-3.5 py-2.5 rounded-xl shadow-lg text-xs space-y-1">
            <div className="font-semibold text-white flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
              <span>Calibrated OpenStreetMap Geometry</span>
            </div>
            <div className="text-slate-400 text-[11px]">
              Showing {filteredHotspots.length} active corridors across Bengaluru Urban
            </div>
          </div>
        </div>

        {/* Right Sidebar: Selected Segment Diagnostic Card & List */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 flex flex-col justify-between overflow-y-auto space-y-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold uppercase text-slate-400 tracking-wider mb-3">
              <Layers className="h-4 w-4 text-blue-400" />
              <span>Corridor Inspector</span>
            </div>

            {activeSegment ? (
              <div className="space-y-4 bg-slate-800/60 p-4 rounded-xl border border-slate-700/60">
                <div>
                  <h3 className="font-bold text-white text-base leading-snug">{activeSegment.name}</h3>
                  <p className="text-xs text-blue-400 mt-0.5">{activeSegment.corridor}</p>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-700/50">
                    <span className="text-slate-400">Length</span>
                    <span className="font-semibold text-white">{activeSegment.length_km} km</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/50">
                    <span className="text-slate-400">Observed Speed</span>
                    <span className="font-semibold text-amber-400">{activeSegment.avg_speed_kmh} km/h</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/50">
                    <span className="text-slate-400">Free-Flow Threshold</span>
                    <span className="font-semibold text-slate-300">{activeSegment.free_flow_speed_kmh} km/h</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/50">
                    <span className="text-slate-400">Average Delay</span>
                    <span className="font-semibold text-red-400">+{activeSegment.avg_delay_mins} mins</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-700/50">
                    <span className="text-slate-400">Congestion Index</span>
                    <span className="font-semibold text-purple-400">{activeSegment.congestion_index} / 100</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Severe Hours %</span>
                    <span className="font-semibold text-red-400">{activeSegment.severe_observations_pct}%</span>
                  </div>
                </div>

                <div className="pt-2">
                  <span
                    className={`block text-center py-1.5 rounded-lg text-xs font-bold border ${
                      activeSegment.primary_congestion_level === 'SEVERE'
                        ? 'bg-red-500/20 text-red-400 border-red-500/40'
                        : activeSegment.primary_congestion_level === 'HIGH'
                        ? 'bg-orange-500/20 text-orange-400 border-orange-500/40'
                        : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    }`}
                  >
                    STATUS: {activeSegment.primary_congestion_level} BOTTLENECK
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 p-4 text-center">Click a marker to inspect details</div>
            )}

            {/* Quick Corridor Navigation List */}
            <div className="mt-5 space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                All Corridors ({hotspots.length})
              </span>
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                {hotspots.map((item) => (
                  <button
                    key={item.segment_id}
                    onClick={() => handleSelectCorridor(item)}
                    className={`w-full flex items-center justify-between text-left p-2 rounded-lg text-xs transition ${
                      activeSegment?.segment_id === item.segment_id
                        ? 'bg-blue-600/20 border border-blue-500/40 text-blue-300'
                        : 'hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="truncate pr-2 font-medium">{item.name}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        item.primary_congestion_level === 'SEVERE'
                          ? 'text-red-400 bg-red-950/60'
                          : item.primary_congestion_level === 'HIGH'
                          ? 'text-orange-400 bg-orange-950/60'
                          : 'text-amber-400 bg-amber-950/60'
                      }`}
                    >
                      {item.avg_speed_kmh}k
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-700/50 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300">Map Legend:</span> Click pins to center and zoom. Dashed red lines indicate severe congestion corridors with {'>'}60% speed drops.
          </div>
        </div>
      </div>
    </div>
  );
};
