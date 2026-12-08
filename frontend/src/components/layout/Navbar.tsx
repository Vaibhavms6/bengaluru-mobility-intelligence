import React, { useEffect, useState } from 'react';
import { Activity, MapPin, Cpu, ShieldCheck } from 'lucide-react';
import { apiClient } from '../../api/client';

interface NavbarProps {
  activeTab: string;
}

export const Navbar: React.FC<NavbarProps> = () => {
  const [obsCount, setObsCount] = useState<number | null>(null);
  const [corridorCount, setCorridorCount] = useState<number | null>(null);
  const [modelAccPct, setModelAccPct] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([apiClient.getOverview(), apiClient.getModelMetrics()]).then(
      ([overviewRes, metricsRes]) => {
        if (!mounted) return;
        if (overviewRes.status === 'fulfilled' && overviewRes.value) {
          setObsCount(overviewRes.value.total_observations);
          setCorridorCount(overviewRes.value.total_corridors);
        }
        if (metricsRes.status === 'fulfilled' && metricsRes.value?.classification_metrics?.accuracy) {
          setModelAccPct(`${(metricsRes.value.classification_metrics.accuracy * 100).toFixed(1)}%`);
        }
      }
    );
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 px-6 py-3.5">
      <div className="flex items-center justify-between">
        {/* Left: Branding */}
        <div className="flex items-center space-x-3.5">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-blue-500/20 border border-blue-400/30">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="font-bold text-lg text-white tracking-tight">Bengaluru Mobility Intelligence</h1>
              <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                AI Traffic Analytics
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <MapPin className="h-3 w-3 text-red-400" />
              <span>Bengaluru Urban Arterial Corridors & Bottleneck Diagnostics</span>
            </p>
          </div>
        </div>

        {/* Right: Dynamic Status Indicators & Provenance Badge */}
        <div className="hidden md:flex items-center space-x-4">
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 text-xs">
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300 font-medium">
              Dataset: {obsCount !== null ? `${obsCount.toLocaleString()} Obs` : 'Syncing...'}
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-400">
              {corridorCount !== null ? `${corridorCount} Corridors` : '—'}
            </span>
          </div>

          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-indigo-950/50 border border-indigo-700/40 text-xs text-indigo-300">
            <Cpu className="h-3.5 w-3.5 text-indigo-400" />
            <span className="font-medium">
              ML Model: RF-Ensemble {modelAccPct ? `(${modelAccPct} Acc)` : ''}
            </span>
          </div>

          <div className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
            <span>Calibrated Benchmark</span>
          </div>
        </div>
      </div>
    </header>
  );
};
