import React, { useState, useEffect } from 'react';
import {
  fetchZones,
  fetchLatestTelemetry,
  fetchHistoricalTelemetry,
  fetchSustainability,
  fetchAlerts,
  fetchLiveLocationTelemetry
} from './services/api';
import { useTelemetryStream } from './hooks/useTelemetryStream';
import {
  Zone,
  ZoneSummary,
  SustainabilityResult,
  Alert,
  AirMetrics,
  NoiseMetrics,
  EnergyMetrics,
  WasteMetrics,
  LiveLocationTelemetry
} from './types';
import { LandingPage } from './components/LandingPage';
import { TickGauge } from './components/TickGauge';
import { LollipopChart } from './components/LollipopChart';
import { SparklineMiniCard } from './components/SparklineMiniCard';
import { ZoneMap } from './components/ZoneMap';
import { AlertsFeed } from './components/AlertsFeed';
import { AirQualityView } from './components/AirQualityView';
import { NoiseView } from './components/NoiseView';
import { EnergyView } from './components/EnergyView';
import { WasteView } from './components/WasteView';
import { WhatIfSimulator } from './components/WhatIfSimulator';
import { SDGView } from './components/SDGView';
import { IntelligenceHub } from './components/IntelligenceHub';
import { GreenCommutePage } from './components/GreenCommutePage';
import { ReportModal } from './components/ReportModal';
import {
  Bell,
  ChevronDown,
  Info,
  Zap,
  Trash2,
  FileDown,
  Radio,
  RefreshCw,
  ArrowLeft,
  LocateFixed
} from 'lucide-react';

type PageId = 'home' | 'map' | 'commute' | 'air' | 'noise' | 'energy' | 'waste' | 'intelligence' | 'simulator' | 'sdgs' | 'alerts';

const VALID_PAGES: PageId[] = ['home', 'map', 'commute', 'air', 'noise', 'energy', 'waste', 'intelligence', 'simulator', 'sdgs', 'alerts'];

function getPageFromHash(): PageId {
  const raw = window.location.hash.replace(/^#\/?/, '') as PageId;
  return VALID_PAGES.includes(raw) ? raw : 'home';
}

export const App: React.FC = () => {
  const [activePage, setActivePage] = useState<PageId>(getPageFromHash);
  const [selectedZoneId, setSelectedZoneId] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h');
  const [isLiveStreaming, setIsLiveStreaming] = useState<boolean>(true);
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);

  const [zones, setZones] = useState<Zone[]>([]);
  const [zoneSummaries, setZoneSummaries] = useState<ZoneSummary[]>([]);
  const [sustainability, setSustainability] = useState<SustainabilityResult | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [liveLocation, setLiveLocation] = useState<LiveLocationTelemetry | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const { streamData } = useTelemetryStream(isLiveStreaming);

  // Sync URL hash navigation
  useEffect(() => {
    const onHashChange = () => setActivePage(getPageFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (page: string, zoneId?: string) => {
    const target = VALID_PAGES.includes(page as PageId) ? (page as PageId) : 'home';
    if (zoneId) setSelectedZoneId(zoneId);
    setActivePage(target);
    window.location.hash = target === 'home' ? '#/' : `#/${target}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Initial Data Fetch
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setIsLoading(true);
        const [zonesData, telemetryData, sustData, alertsData, histData] = await Promise.all([
          fetchZones(),
          fetchLatestTelemetry(),
          fetchSustainability(),
          fetchAlerts('all'),
          fetchHistoricalTelemetry(timeRange, 'all', selectedZoneId)
        ]);

        setZones(zonesData);
        setZoneSummaries(telemetryData.zones);
        setSustainability(sustData);
        setAlerts(alertsData);
        setHistory(histData.readings);
      } catch (err) {
        console.error('Error loading environmental dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadInitialData();
  }, []);

  // Re-fetch history when range or zone changes
  useEffect(() => {
    const reloadHistory = async () => {
      try {
        const histData = await fetchHistoricalTelemetry(timeRange, 'all', selectedZoneId);
        setHistory(histData.readings);
      } catch (e) {
        console.error('Error reloading historical telemetry:', e);
      }
    };
    reloadHistory();
  }, [timeRange, selectedZoneId]);

  // Merge Live SSE Stream
  useEffect(() => {
    if (streamData && isLiveStreaming) {
      if (streamData.zones?.length > 0) setZoneSummaries(streamData.zones);
      if (streamData.citywide?.sustainability) setSustainability(streamData.citywide.sustainability);
      if (streamData.alerts) setAlerts(streamData.alerts);
    }
  }, [streamData, isLiveStreaming]);

  const handleInspectCoordinates = async (lat: number, lng: number) => {
    setIsLocating(true);
    setLocationError(null);
    try {
      const data = await fetchLiveLocationTelemetry(lat, lng);
      setLiveLocation(data);
      setSelectedZoneId('live-gps');
    } catch {
      setLocationError('Could not fetch live telemetry for that Bengaluru location.');
    } finally {
      setIsLocating(false);
    }
  };

  const handleUseLiveLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await handleInspectCoordinates(pos.coords.latitude, pos.coords.longitude);
      },
      async () => {
        await handleInspectCoordinates(12.9716, 77.5946);
        setLocationError('GPS permission denied — using Bengaluru Central live coordinates.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const isLiveGps = selectedZoneId === 'live-gps' && !!liveLocation;
  const activeZoneSummary =
    selectedZoneId === 'all' || isLiveGps ? null : zoneSummaries.find((s) => s.zoneId === selectedZoneId);
  const activeZone = zones.find((z) => z.id === selectedZoneId);

  const currentAir: AirMetrics = isLiveGps
    ? liveLocation.air
    : activeZoneSummary?.air || {
    aqi: Math.round(zoneSummaries.reduce((a, b) => a + (b.air?.aqi || 54), 0) / Math.max(1, zoneSummaries.length)) || 54,
    pm25: parseFloat((zoneSummaries.reduce((a, b) => a + (b.air?.pm25 || 18.5), 0) / Math.max(1, zoneSummaries.length)).toFixed(1)) || 18.5,
    pm10: parseFloat((zoneSummaries.reduce((a, b) => a + (b.air?.pm10 || 34), 0) / Math.max(1, zoneSummaries.length)).toFixed(1)) || 34,
    no2: 26.4,
    o3: 34.2,
    co2: 422,
    temperature: 24.5,
    humidity: 62,
    windSpeed: 3.8,
    dominantPollutant: 'PM2.5',
    source: zoneSummaries[0]?.air?.source || 'LIVE_API'
  };

  const currentNoise: NoiseMetrics = isLiveGps
    ? liveLocation.noise
    : activeZoneSummary?.noise || {
    avgDb: parseFloat((zoneSummaries.reduce((a, b) => a + (b.noise?.avgDb || 56.2), 0) / Math.max(1, zoneSummaries.length)).toFixed(1)) || 56.2,
    peakDb: 69.4,
    limitDb: 60,
    isNight: false,
    status: 'compliant',
    source: 'SIMULATED'
  };

  const currentEnergy: EnergyMetrics = isLiveGps
    ? liveLocation.energy
    : activeZoneSummary?.energy || {
    gridDemandKwh: parseFloat(zoneSummaries.reduce((a, b) => a + (b.energy?.gridDemandKwh || 460), 0).toFixed(1)) || 1920,
    solarGenKwh: parseFloat(zoneSummaries.reduce((a, b) => a + (b.energy?.solarGenKwh || 140), 0).toFixed(1)) || 620,
    totalKwh: 2540,
    renewablePct: parseFloat((zoneSummaries.reduce((a, b) => a + (b.energy?.renewablePct || 32), 0) / Math.max(1, zoneSummaries.length)).toFixed(1)) || 32.4,
    carbonIntensityGco2: 248,
    carbonKgCo2e: parseFloat(zoneSummaries.reduce((a, b) => a + (b.energy?.carbonKgCo2e || 110), 0).toFixed(1)) || 476.2,
    peakHour: false,
    source: zoneSummaries[0]?.energy?.source || 'SIMULATED'
  };

  const currentWaste: WasteMetrics = isLiveGps
    ? liveLocation.waste
    : activeZoneSummary?.waste || {
    avgFillPercentage: parseFloat((zoneSummaries.reduce((a, b) => a + (b.waste?.avgFillPercentage || 49), 0) / Math.max(1, zoneSummaries.length)).toFixed(1)) || 49,
    diversionRatePct: parseFloat((zoneSummaries.reduce((a, b) => a + (b.waste?.diversionRatePct || 64), 0) / Math.max(1, zoneSummaries.length)).toFixed(1)) || 64.2,
    totalVolumeKg: 10450,
    divertedKg: 6710,
    segregation: { organicPct: 42, recyclablePct: 29, hazardousPct: 3, generalPct: 26 },
    collectionRoutesActive: 4,
    overflowRiskBins: zoneSummaries.reduce((a, b) => a + (b.waste?.overflowRiskBins || 0), 0),
    source: 'SIMULATED'
  };

  const activeBins = selectedZoneId === 'all' ? zones.flatMap((z) => z.bins || []) : activeZone?.bins || [];
  const activeAlerts = alerts.filter((a) => !a.resolved);

  const activeSustainability = isLiveGps ? liveLocation.sustainability : sustainability;
  const heroScore = isLiveGps
    ? liveLocation.sustainability.overallScore
    : activeZoneSummary?.score ?? sustainability?.overallScore ?? 72.4;
  const heroStatus = heroScore >= 80 ? 'Optimal' : heroScore >= 65 ? 'Moderate' : 'Elevated';
  const heroDot = heroScore >= 80 ? 'bg-emerald-500' : heroScore >= 65 ? 'bg-amber-500' : 'bg-rose-500';
  const displayTemp = tempUnit === 'C' ? `${currentAir.temperature}°C` : `${((currentAir.temperature * 9) / 5 + 32).toFixed(1)}°F`;

  const lollipopPoints = (history || [])
    .filter((h) => h?.domain === 'air' && h?.metrics)
    .slice(-12)
    .map((h, i) => {
      const m = typeof h.metrics === 'string' ? JSON.parse(h.metrics) : h.metrics;
      return {
        label: String(i + 1).padStart(2, '0'),
        value: Math.min(100, Math.max(15, 110 - (m?.aqi ?? 50))),
        baseline: 55 + Math.sin(i / 2) * 12
      };
    });

  const navItems: { id: PageId; label: string }[] = [
    { id: 'home', label: 'Overview' },
    { id: 'map', label: 'Live Map' },
    { id: 'commute', label: 'Commute' },
    { id: 'air', label: 'Air' },
    { id: 'noise', label: 'Noise' },
    { id: 'energy', label: 'Energy' },
    { id: 'waste', label: 'Waste' },
    { id: 'intelligence', label: 'AI & Insights' },
    { id: 'simulator', label: 'Simulator' },
    { id: 'sdgs', label: 'SDGs' }
  ];

  const showContextControls = ['air', 'noise', 'energy', 'waste'].includes(activePage);

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-slate-900">
      
      {/* EDITORIAL TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-50 bg-[#f4f5f7]/85 backdrop-blur-md border-b border-slate-200/70">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          {/* Brand Logo */}
          <button
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 text-left group"
          >
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" className="text-slate-900">
              <circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="1.6" />
              <path d="M5 17H23M7 20H21M14 5V8M8 8L10 10M20 8L18 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M10 17C10 14.7909 11.7909 13 14 13C16.2091 13 18 14.7909 18 17" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <div>
              <span className="text-base font-semibold tracking-tight text-slate-900">EcoPulse</span>
              <span className="hidden sm:inline-block ml-2 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Bengaluru
              </span>
            </div>
          </button>

          {/* Center Page Links */}
          <nav className="hidden lg:flex items-center gap-1 bg-white/90 p-1 rounded-full border border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleUseLiveLocation}
              disabled={isLocating}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                isLiveGps
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Fetch real-time AQI, weather, solar & environmental factors for your GPS location"
            >
              <LocateFixed className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">
                {isLocating ? 'Locating...' : isLiveGps ? liveLocation.locationName.split(',')[0] : 'Live Location'}
              </span>
            </button>

            <button
              onClick={() => setIsLiveStreaming(!isLiveStreaming)}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                isLiveStreaming
                  ? 'bg-white border-slate-200 text-slate-700'
                  : 'bg-slate-200/60 border-slate-200 text-slate-500'
              }`}
              title="Toggle Real-time Telemetry Stream"
            >
              <Radio className={`w-3.5 h-3.5 ${isLiveStreaming ? 'text-emerald-500' : 'text-slate-400'}`} />
              <span>{isLiveStreaming ? 'Live' : 'Paused'}</span>
            </button>

            <button
              onClick={() => setTempUnit(tempUnit === 'C' ? 'F' : 'C')}
              className="px-2.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              °{tempUnit}
            </button>

            <button
              onClick={() => navigateTo('alerts')}
              className={`relative p-2 rounded-full border transition-colors ${
                activePage === 'alerts'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Bengaluru Alerts"
            >
              <Bell className="w-4 h-4" />
              {activeAlerts.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1.5 right-1.5" />
              )}
            </button>

            <button
              onClick={() => setIsReportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Report</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Horizontal Nav */}
        <div className="lg:hidden px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => navigateTo(item.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                activePage === item.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200/70'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* PAGE CONTAINER */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {isLoading ? (
          <div className="h-[65vh] flex flex-col items-center justify-center">
            <RefreshCw className="w-7 h-7 text-slate-700 animate-spin mb-3" />
            <p className="text-sm font-medium text-slate-500">
              Syncing Bengaluru Environmental Telemetry...
            </p>
          </div>
        ) : (
          <>
            {/* PAGE 1: EDITORIAL LANDING PAGE */}
            {activePage === 'home' && (
              <LandingPage
                sustainability={activeSustainability}
                zones={zones}
                zoneSummaries={zoneSummaries}
                currentAir={currentAir}
                currentNoise={currentNoise}
                currentEnergy={currentEnergy}
                currentWaste={currentWaste}
                activeAlertsCount={activeAlerts.length}
                liveLocation={liveLocation}
                isLocating={isLocating}
                onUseLiveLocation={handleUseLiveLocation}
                onNavigate={navigateTo}
                onOpenReportModal={() => setIsReportModalOpen(true)}
              />
            )}

            {/* PAGE 2: DEDICATED LIVE BENGALURU MAP (Clean Earthly Split-Pane) */}
            {activePage === 'map' && (
              <div className="animate-page-enter grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <aside className="lg:col-span-4 xl:col-span-3 bg-white rounded-[24px] p-6 border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-5">
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => navigateTo('home')}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-900"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Overview
                    </button>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#f4f5f7] text-slate-600">
                      {displayTemp}
                    </span>
                  </div>

                  {/* Ward Selector */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="relative flex-1">
                      <select
                        value={selectedZoneId}
                        onChange={(e) => setSelectedZoneId(e.target.value)}
                        className="w-full appearance-none bg-transparent pr-6 text-sm font-semibold text-slate-900 focus:outline-none cursor-pointer"
                      >
                        <option value="all">Bengaluru (All Wards)</option>
                        {liveLocation && (
                          <option value="live-gps">📍 {liveLocation.locationName}</option>
                        )}
                        {zones.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <span className="text-xs text-slate-400">KA, India</span>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-5xl font-light tracking-tight text-slate-900 leading-none">
                      {heroScore.toFixed(1)}
                    </span>
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#f4f5f7] text-xs font-medium text-slate-800">
                        <span className={`w-1.5 h-1.5 rounded-full ${heroDot}`} />
                        {heroStatus}
                      </span>
                      <span className="block text-[10px] text-slate-400 mt-1">Sustainability Index</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-3">
                      <span>Ward Breakdown</span>
                      <Info className="w-3.5 h-3.5 text-slate-300" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div onClick={() => navigateTo('air')} className="cursor-pointer">
                        <TickGauge
                          label="Air Quality"
                          value={currentAir.aqi}
                          statusText={currentAir.aqi <= 50 ? 'Good' : currentAir.aqi <= 100 ? 'Moderate' : 'High'}
                          statusType={currentAir.aqi <= 50 ? 'optimal' : currentAir.aqi <= 100 ? 'moderate' : 'critical'}
                          percentage={Math.min(100, (currentAir.aqi / 150) * 100)}
                          size={120}
                        />
                      </div>
                      <div onClick={() => navigateTo('noise')} className="cursor-pointer">
                        <TickGauge
                          label="Noise (dB)"
                          value={currentNoise.avgDb}
                          statusText={currentNoise.status === 'compliant' ? 'Safe' : 'Breach'}
                          statusType={currentNoise.status === 'compliant' ? 'optimal' : 'critical'}
                          percentage={Math.min(100, (currentNoise.avgDb / 90) * 100)}
                          size={120}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-4 space-y-2">
                      <div>
                        <span className="text-[10px] text-slate-400 block">PM2.5</span>
                        <span className="text-xs font-semibold text-slate-900">{currentAir.pm25} µg</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">CO₂e</span>
                        <span className="text-xs font-semibold text-slate-900">{Math.round(currentEnergy.carbonKgCo2e)} kg</span>
                      </div>
                    </div>
                    <div className="col-span-8">
                      <LollipopChart points={lollipopPoints} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <SparklineMiniCard
                      title="Clean Energy"
                      value={`${currentEnergy.renewablePct}%`}
                      unit="solar"
                      trend="up"
                      icon={Zap}
                      onClick={() => navigateTo('energy')}
                    />
                    <SparklineMiniCard
                      title="Waste Diverted"
                      value={`${currentWaste.diversionRatePct}%`}
                      unit="BBMP"
                      trend="up"
                      icon={Trash2}
                      onClick={() => navigateTo('waste')}
                    />
                  </div>
                </aside>

                <div className="lg:col-span-8 xl:col-span-9">
                  <ZoneMap
                    zones={zones}
                    zoneSummaries={zoneSummaries}
                    selectedZoneId={selectedZoneId}
                    onSelectZone={(id) => setSelectedZoneId(id)}
                    liveLocation={liveLocation}
                    isLocating={isLocating}
                    onInspectCoordinates={handleInspectCoordinates}
                  />
                </div>
              </div>
            )}

            {/* CONTEXT FILTER BAR FOR DOMAIN SUB-PAGES */}
            {showContextControls && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 animate-page-enter">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => navigateTo('home')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200/80 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>

                  <select
                    value={selectedZoneId}
                    onChange={(e) => setSelectedZoneId(e.target.value)}
                    className="px-3.5 py-1.5 rounded-full bg-white border border-slate-200/80 text-xs font-medium text-slate-800 focus:outline-none"
                  >
                    <option value="all">Bengaluru (All Wards)</option>
                    {liveLocation && (
                      <option value="live-gps">📍 {liveLocation.locationName}</option>
                    )}
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} ({z.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="inline-flex bg-white p-1 rounded-full border border-slate-200/80">
                  {([
                    { id: '24h', label: 'Day' },
                    { id: '7d', label: 'Week' },
                    { id: '30d', label: 'Month' }
                  ] as const).map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setTimeRange(r.id)}
                      className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all ${
                        timeRange === r.id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* DEDICATED DOMAIN & DECISION-SUPPORT PAGES */}
            {activePage === 'commute' && (
              <GreenCommutePage liveLocation={liveLocation} />
            )}

            {activePage === 'air' && (
              <div className="animate-page-enter">
                <AirQualityView current={currentAir} history={history} timeRange={timeRange} source={currentAir.source} />
              </div>
            )}

            {activePage === 'noise' && (
              <div className="animate-page-enter">
                <NoiseView current={currentNoise} history={history} timeRange={timeRange} zones={zones} selectedZoneId={selectedZoneId} />
              </div>
            )}

            {activePage === 'energy' && (
              <div className="animate-page-enter">
                <EnergyView current={currentEnergy} history={history} timeRange={timeRange} source={currentEnergy.source} />
              </div>
            )}

            {activePage === 'waste' && (
              <div className="animate-page-enter">
                <WasteView current={currentWaste} bins={activeBins} selectedZoneName={activeZone?.name} />
              </div>
            )}

            {activePage === 'simulator' && (
              <div className="animate-page-enter">
                <WhatIfSimulator />
              </div>
            )}

            {activePage === 'intelligence' && (
              <div className="animate-page-enter">
                <IntelligenceHub
                  zones={zones}
                  zoneSummaries={zoneSummaries}
                  currentAir={currentAir}
                  currentNoise={currentNoise}
                  currentEnergy={currentEnergy}
                  currentWaste={currentWaste}
                  liveLocation={liveLocation}
                  bins={activeBins}
                />
              </div>
            )}

            {activePage === 'sdgs' && (
              <div className="animate-page-enter">
                <SDGView sustainability={activeSustainability} />
              </div>
            )}

            {activePage === 'alerts' && (
              <div className="animate-page-enter space-y-4">
                <button
                  onClick={() => navigateTo('home')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200/80 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Overview
                </button>
                <AlertsFeed
                  alerts={alerts}
                  onAlertResolved={(id) => {
                    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, resolved: 1 } : a)));
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        selectedZoneName={activeZone?.name}
      />
    </div>
  );
};
