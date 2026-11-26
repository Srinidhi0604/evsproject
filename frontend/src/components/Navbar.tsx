import React from 'react';
import {
  Activity,
  Layers,
  Wind,
  Volume2,
  Zap,
  Trash2,
  Sliders,
  FileDown,
  Moon,
  Sun,
  Radio,
  Globe2
} from 'lucide-react';
import { Zone } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  zones: Zone[];
  selectedZoneId: string;
  setSelectedZoneId: (id: string) => void;
  timeRange: '24h' | '7d' | '30d';
  setTimeRange: (range: '24h' | '7d' | '30d') => void;
  isLiveStreaming: boolean;
  setIsLiveStreaming: (live: boolean) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  onOpenReportModal: () => void;
  activeAlertsCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  zones,
  selectedZoneId,
  setSelectedZoneId,
  timeRange,
  setTimeRange,
  isLiveStreaming,
  setIsLiveStreaming,
  darkMode,
  setDarkMode,
  onOpenReportModal,
  activeAlertsCount
}) => {
  const tabs = [
    { id: 'overview', label: 'Overview', icon: Layers },
    { id: 'air', label: 'Air Quality', icon: Wind },
    { id: 'noise', label: 'Noise Levels', icon: Volume2 },
    { id: 'energy', label: 'Energy & Carbon', icon: Zap },
    { id: 'waste', label: 'Smart Waste', icon: Trash2 },
    { id: 'simulator', label: 'Policy Simulator', icon: Sliders },
    { id: 'sdgs', label: 'SDG & PO Insights', icon: Globe2 },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      {/* Top Banner / Global Controls */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-eco-600 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-eco-500/25">
              <Activity className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-slate-900 via-eco-700 to-teal-600 dark:from-white dark:via-eco-400 dark:to-teal-300 bg-clip-text text-transparent">
                  EcoPulse
                </span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-eco-100 text-eco-800 dark:bg-eco-950 dark:text-eco-300 border border-eco-200 dark:border-eco-800">
                  v2.4
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                Smart Environmental Monitoring Dashboard
              </p>
            </div>
          </div>

          {/* Global Interactive Filters */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Zone Selector */}
            <select
              value={selectedZoneId}
              onChange={(e) => setSelectedZoneId(e.target.value)}
              className="text-xs sm:text-sm font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-eco-500 text-slate-700 dark:text-slate-200"
            >
              <option value="all">🌐 All Community Zones</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  📍 {z.name} ({z.code})
                </option>
              ))}
            </select>

            {/* Time Range Selector */}
            <div className="hidden md:flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              {(['24h', '7d', '30d'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setTimeRange(r)}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-md transition-all ${
                    timeRange === r
                      ? 'bg-white dark:bg-slate-900 text-eco-600 dark:text-eco-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Live Streaming Toggle */}
            <button
              onClick={() => setIsLiveStreaming(!isLiveStreaming)}
              className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                isLiveStreaming
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
              title="Toggle Real-Time Telemetry Stream"
            >
              <span className={`w-2 h-2 rounded-full ${isLiveStreaming ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'}`} />
              <Radio className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isLiveStreaming ? 'LIVE' : 'PAUSED'}</span>
            </button>

            {/* Report Export Button */}
            <button
              onClick={onOpenReportModal}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-eco-600 hover:bg-eco-700 text-white shadow-sm transition-colors"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Export Report</span>
            </button>

            {/* Dark Mode Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              title="Toggle Dark Mode"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 overflow-x-auto py-2 no-scrollbar border-t border-slate-100 dark:border-slate-800/60">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-eco-500/10 text-eco-600 dark:text-eco-400 border border-eco-500/20 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-eco-500' : 'text-slate-400'}`} />
                {tab.label}
                {tab.id === 'overview' && activeAlertsCount > 0 && (
                  <span className="ml-1 text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-rose-500 text-white animate-pulse">
                    {activeAlertsCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
