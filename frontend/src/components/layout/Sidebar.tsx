import React from 'react';
import {
  LayoutDashboard,
  Map,
  BrainCircuit,
  TrendingUp,
  Coins,
  FileSpreadsheet,
  Layers,
  Radio
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const navItems = [
    {
      id: 'overview',
      label: 'Overview Dashboard',
      icon: LayoutDashboard,
      description: 'System KPIs & Hotspots',
    },
    {
      id: 'live',
      label: 'Live Traffic Radar',
      icon: Radio,
      description: 'Real-Time Telemetry & Alerts',
      isLive: true,
    },
    {
      id: 'map',
      label: 'Interactive Traffic Map',
      icon: Map,
      description: 'Geospatial Corridors & Speed',
    },
    {
      id: 'prediction',
      label: 'AI Prediction Studio',
      icon: BrainCircuit,
      description: 'Forecasting & Explainability',
    },
    {
      id: 'insights',
      label: 'Traffic Insights & AI',
      icon: TrendingUp,
      description: 'Weather Impact & Assistant',
    },
    {
      id: 'cost',
      label: 'Mobility Cost Analysis',
      icon: Coins,
      description: 'Fuel & Economic Wastage',
    },
    {
      id: 'explorer',
      label: 'Data Explorer & Export',
      icon: FileSpreadsheet,
      description: 'Raw Observations & Quality',
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between h-[calc(100vh-65px)] sticky top-[65px]">
      <div className="p-4 space-y-1.5">
        <div className="px-3 py-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-blue-400" />
          <span>Analytics Modules</span>
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-left transition-all duration-200 group ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon
                className={`h-5 w-5 transition-colors ${
                  isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'
                }`}
              />
              <div>
                <div className="text-sm leading-tight flex items-center gap-1.5">
                  <span>{item.label}</span>
                  {item.isLive && (
                    <span className="flex h-2 w-2 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                  )}
                </div>
                <div className={`text-[11px] font-normal leading-tight mt-0.5 ${isActive ? 'text-blue-100' : 'text-slate-400'}`}>
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer Info Box */}
      <div className="p-4 border-t border-slate-800 text-xs text-slate-400 space-y-2">
        <div className="bg-slate-800/70 p-3 rounded-lg border border-slate-700/60">
          <p className="font-semibold text-slate-300">Portfolio Candidate Demo</p>
          <p className="text-[11px] text-slate-400 mt-1">
            End-to-End Data Analyst & ML Engineer Showcase. Verified with 20 backend automated tests.
          </p>
        </div>
      </div>
    </aside>
  );
};
