import React from 'react';
import { Zone, ZoneSummary, SustainabilityResult, AirMetrics, NoiseMetrics, EnergyMetrics, WasteMetrics, LiveLocationTelemetry } from '../types';
import { TickGauge } from './TickGauge';
import {
  ArrowRight,
  ArrowUpRight,
  Wind,
  Volume2,
  Zap,
  Trash2,
  Sliders,
  Globe2,
  FileDown,
  AlertCircle,
  LocateFixed
} from 'lucide-react';

interface LandingPageProps {
  sustainability: SustainabilityResult | null;
  zones: Zone[];
  zoneSummaries: ZoneSummary[];
  currentAir: AirMetrics;
  currentNoise: NoiseMetrics;
  currentEnergy: EnergyMetrics;
  currentWaste: WasteMetrics;
  activeAlertsCount: number;
  liveLocation: LiveLocationTelemetry | null;
  isLocating: boolean;
  onUseLiveLocation: () => void;
  onNavigate: (page: string, zoneId?: string) => void;
  onOpenReportModal: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  sustainability,
  zones,
  zoneSummaries,
  currentAir,
  currentNoise,
  currentEnergy,
  currentWaste,
  activeAlertsCount,
  liveLocation,
  isLocating,
  onUseLiveLocation,
  onNavigate,
  onOpenReportModal
}) => {
  const score = sustainability?.overallScore ?? 72.4;
  const statusText = score >= 80 ? 'Optimal' : score >= 65 ? 'Moderate' : 'Attention';
  const statusType = score >= 80 ? 'optimal' : score >= 65 ? 'moderate' : 'critical';

  const domainCards = [
    {
      num: '01',
      id: 'air',
      title: 'Air Quality & Microclimate',
      metric: `${currentAir.aqi}`,
      unit: 'AQI',
      sub: `PM2.5 ${currentAir.pm25} µg/m³ · ${currentAir.temperature}°C`,
      desc: 'Continuous particulate, NO₂, surface ozone & greenhouse gas surveillance across KSPCB corridors.',
      icon: Wind,
      dot: currentAir.aqi <= 50 ? 'bg-emerald-500' : currentAir.aqi <= 100 ? 'bg-amber-500' : 'bg-rose-500'
    },
    {
      num: '02',
      id: 'noise',
      title: 'Acoustic Environment',
      metric: `${currentNoise.avgDb}`,
      unit: 'dB(A)',
      sub: `Limit ${currentNoise.limitDb} dB · ${currentNoise.isNight ? 'Night' : 'Day'}`,
      desc: 'Real-time decibel monitoring benchmarked against CPCB India residential, commercial & industrial limits.',
      icon: Volume2,
      dot: currentNoise.status === 'compliant' ? 'bg-emerald-500' : 'bg-rose-500'
    },
    {
      num: '03',
      id: 'energy',
      title: 'BESCOM Grid & Solar PV',
      metric: `${currentEnergy.renewablePct}%`,
      unit: 'Solar',
      sub: `${Math.round(currentEnergy.carbonKgCo2e)} kg CO₂e · ${currentEnergy.carbonIntensityGco2} g/kWh`,
      desc: 'Southern Grid (IN-SO) carbon intensity paired with local rooftop solar microgrid generation curves.',
      icon: Zap,
      dot: currentEnergy.renewablePct >= 35 ? 'bg-emerald-500' : 'bg-amber-500'
    },
    {
      num: '04',
      id: 'waste',
      title: 'BBMP Circular Waste',
      metric: `${currentWaste.diversionRatePct}%`,
      unit: 'Diverted',
      sub: `Mean Bin Fill ${currentWaste.avgFillPercentage}% · ${currentWaste.collectionRoutesActive} EV Trucks`,
      desc: 'Ultrasonic bin capacity tracking, organic/dry source segregation, and EV collection route optimization.',
      icon: Trash2,
      dot: currentWaste.diversionRatePct >= 62 ? 'bg-emerald-500' : 'bg-amber-500'
    }
  ];

  return (
    <div className="space-y-12 pb-12 animate-page-enter">
      
      {/* HERO SECTION (Editorial Awwwards Split) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-4 lg:pt-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/80 shadow-xs text-xs font-medium text-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              {liveLocation
                ? `My Live GPS · ${liveLocation.locationName} (${liveLocation.lat.toFixed(2)}°N, ${liveLocation.lng.toFixed(2)}°E)`
                : 'Live Telemetry · Bengaluru, Karnataka (12.97°N, 77.59°E)'}
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-slate-900 leading-[1.06]">
            Breathing intelligence into{' '}
            <span className="font-serif-editorial italic font-normal text-slate-700">
              Bengaluru’s
            </span>{' '}
            urban future.
          </h1>

          <p className="text-base sm:text-lg text-slate-500 max-w-xl leading-relaxed font-normal">
            An integrated environmental command platform unifying air quality, acoustic compliance, BESCOM solar energy, and BBMP circular waste into actionable sustainability indicators.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => onNavigate('map')}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-all shadow-sm hover:shadow-md"
            >
              <span>Open Live Bengaluru Map</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onUseLiveLocation}
              disabled={isLocating}
              className={`inline-flex items-center gap-2 px-5 py-3.5 rounded-full border text-sm font-medium transition-all ${
                liveLocation
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <LocateFixed className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />
              <span>{isLocating ? 'Locating...' : liveLocation ? liveLocation.locationName.split(',')[0] : 'My Live Location'}</span>
            </button>

            <button
              onClick={() => onNavigate('commute')}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-sm font-medium transition-all"
            >
              <span>Green Commute</span>
            </button>

            <button
              onClick={() => onNavigate('simulator')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-sm font-medium transition-all"
            >
              <Sliders className="w-4 h-4 text-slate-500" />
              <span>Policy Simulator</span>
            </button>

            {activeAlertsCount > 0 && (
              <button
                onClick={() => onNavigate('alerts')}
                className="inline-flex items-center gap-2 px-4 py-3.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold transition-all"
              >
                <AlertCircle className="w-4 h-4" />
                <span>{activeAlertsCount} Active Alerts</span>
              </button>
            )}
          </div>
        </div>

        {/* Hero Right: Live Bengaluru Sustainability Pulse Card */}
        <div className="lg:col-span-5">
          <div className="p-7 rounded-[32px] bg-white border border-slate-200/80 shadow-[0_8px_32px_rgba(15,23,42,0.05)] space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Citywide Pulse
                </span>
                <h2 className="text-base font-semibold text-slate-900">
                  Bengaluru Sustainability Index
                </h2>
              </div>
              <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-[#f4f5f7] text-slate-700">
                Grade {sustainability?.grade || 'B'}
              </span>
            </div>

            <div className="flex items-center justify-around gap-4 py-2">
              <TickGauge
                label="Composite Score"
                value={score.toFixed(1)}
                statusText={statusText}
                statusType={statusType}
                percentage={score}
                size={146}
              />
              <div className="space-y-3 flex-1 max-w-[160px]">
                {[
                  { label: 'Air', val: sustainability?.subScores.air.score ?? 82, color: 'bg-slate-900' },
                  { label: 'Noise', val: sustainability?.subScores.noise.score ?? 80, color: 'bg-slate-700' },
                  { label: 'Energy', val: sustainability?.subScores.energy.score ?? 58, color: 'bg-emerald-500' },
                  { label: 'Waste', val: sustainability?.subScores.waste.score ?? 68, color: 'bg-emerald-600' }
                ].map((sub) => (
                  <div key={sub.label}>
                    <div className="flex justify-between text-[11px] font-medium mb-1">
                      <span className="text-slate-500">{sub.label}</span>
                      <span className="text-slate-900">{sub.val}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${sub.color}`} style={{ width: `${sub.val}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>5 Wards · 25 Sensors · 20 Smart Bins</span>
              <button
                onClick={onOpenReportModal}
                className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:underline"
              >
                <FileDown className="w-3.5 h-3.5" /> Audit PDF
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: 4 DEDICATED DOMAIN MODULES (Spacious Bento Grid) */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
              Environmental Modules
            </span>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 mt-1">
              Four Dedicated Telemetry Streams
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Select any module to open its dedicated analytics workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {domainCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                onClick={() => onNavigate(card.id)}
                className="group cursor-pointer p-7 rounded-[28px] bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_12px_32px_rgba(15,23,42,0.07)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between min-h-[220px]"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-slate-400">{card.num}</span>
                    <div className="w-10 h-10 rounded-2xl bg-[#f4f5f7] flex items-center justify-center text-slate-800 group-hover:bg-slate-900 group-hover:text-white transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-semibold text-base text-slate-900">{card.title}</h3>
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-slate-300 group-hover:text-slate-900 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>

                <div className="my-5 flex items-baseline gap-2.5">
                  <span className="text-4xl font-light tracking-tight text-slate-900">
                    {card.metric}
                  </span>
                  <span className="text-sm font-medium text-slate-400">{card.unit}</span>
                  <span className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f4f5f7] text-[11px] font-medium text-slate-600">
                    <span className={`w-1.5 h-1.5 rounded-full ${card.dot}`} />
                    {card.sub}
                  </span>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed border-t border-slate-100 pt-3">
                  {card.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: BENGALURU WARDS LIVE DIRECTORY */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
              Spatial Coverage
            </span>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 mt-1">
              Monitored Bengaluru Wards
            </h2>
          </div>
          <button
            onClick={() => onNavigate('map', 'all')}
            className="text-xs font-semibold text-slate-900 hover:underline inline-flex items-center gap-1"
          >
            View All on Map <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {zones.map((z) => {
            const sum = zoneSummaries.find((s) => s.zoneId === z.id);
            const zScore = sum?.score ?? 70;
            const dot = zScore >= 75 ? 'bg-emerald-500' : zScore >= 60 ? 'bg-amber-500' : 'bg-rose-500';
            return (
              <button
                key={z.id}
                onClick={() => onNavigate('map', z.id)}
                className="text-left p-5 rounded-[24px] bg-white border border-slate-200/80 hover:border-slate-400 transition-all shadow-[0_2px_10px_rgba(15,23,42,0.02)] hover:shadow-md flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 block">{z.code}</span>
                    <span className="font-semibold text-sm text-slate-900 leading-snug block mt-0.5">
                      {z.name}
                    </span>
                  </div>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                    {Math.round(zScore)}
                  </span>
                </div>

                <div className="space-y-1 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                  <div className="flex justify-between">
                    <span>AQI</span>
                    <span className="font-semibold text-slate-800">{sum?.air?.aqi ?? '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Noise</span>
                    <span className="font-semibold text-slate-800">{sum?.noise?.avgDb ?? '—'} dB</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1 text-[10px] text-slate-400">
                    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                    <span className="capitalize">{z.type.replace('_', ' ')}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: EDITORIAL DARK-INK POLICY & SDG BANNER */}
      <section className="p-8 sm:p-10 rounded-[32px] bg-[#111827] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-xl">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-emerald-400">
            <Globe2 className="w-3.5 h-3.5" />
            <span>Agenda 2030 · SDG 11, 12, 13 & PO1–PO10</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-medium tracking-tight">
            Model Bengaluru’s{' '}
            <span className="font-serif-editorial italic text-emerald-300 font-normal">
              Net-Zero 2030
            </span>{' '}
            policy interventions.
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Test rooftop solar expansion, BBMP source waste segregation, and EV transit corridors in our interactive simulator—or review full UN SDG & academic Program Outcome alignment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigate('intelligence')}
            className="px-6 py-3 rounded-full bg-emerald-400 text-slate-950 hover:bg-emerald-300 text-xs font-semibold transition-colors inline-flex items-center gap-2"
          >
            <span>AI & 12 Novel Insights</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onNavigate('simulator')}
            className="px-6 py-3 rounded-full bg-white text-slate-900 hover:bg-slate-100 text-xs font-semibold transition-colors inline-flex items-center gap-2"
          >
            <Sliders className="w-3.5 h-3.5" />
            Launch Simulator
          </button>
          <button
            onClick={() => onNavigate('sdgs')}
            className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-semibold transition-colors inline-flex items-center gap-2"
          >
            <Globe2 className="w-3.5 h-3.5" />
            SDG & PO Matrix
          </button>
        </div>
      </section>
    </div>
  );
};
