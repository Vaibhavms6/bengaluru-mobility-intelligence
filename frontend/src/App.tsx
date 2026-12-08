import React, { useState } from 'react';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { OverviewPage } from './pages/OverviewPage';
import { LiveTrackingPage } from './pages/LiveTrackingPage';
import { MapPage } from './pages/MapPage';
import { PredictionStudioPage } from './pages/PredictionStudioPage';
import { InsightsPage } from './pages/InsightsPage';
import { CostAnalysisPage } from './pages/CostAnalysisPage';
import { DataExplorerPage } from './pages/DataExplorerPage';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');

  const renderActivePage = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewPage />;
      case 'live':
        return <LiveTrackingPage />;
      case 'map':
        return <MapPage />;
      case 'prediction':
        return <PredictionStudioPage />;
      case 'insights':
        return <InsightsPage />;
      case 'cost':
        return <CostAnalysisPage />;
      case 'explorer':
        return <DataExplorerPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      <Navbar activeTab={activeTab} />
      <div className="flex flex-1">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        <main className="flex-1 overflow-y-auto bg-[#0F1422]">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
};

export default App;
