import React, { useState, useEffect } from 'react';
import {
  Zone,
  ZoneSummary,
  AirMetrics,
  NoiseMetrics,
  EnergyMetrics,
  WasteMetrics,
  LiveLocationTelemetry,
  SmartBin
} from '../types';
import { fetchForecast, sendTestIoTPayload } from '../services/api';
import { TickGauge } from './TickGauge';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import {
  Sparkles,
  Cigarette,
  ThermometerSun,
  TrainFront,
  Trees,
  Droplets,
  Cpu,
  CheckCircle2,
  ArrowLeftRight,
  Clock,
  Truck,
  HeartPulse,
  Send
} from 'lucide-react';

interface IntelligenceHubProps {
  zones: Zone[];
  zoneSummaries: ZoneSummary[];
  currentAir: AirMetrics;
  currentNoise: NoiseMetrics;
  currentEnergy: EnergyMetrics;
  currentWaste: WasteMetrics;
  liveLocation: LiveLocationTelemetry | null;
  bins: SmartBin[];
}

export const IntelligenceHub: React.FC<IntelligenceHubProps> = ({
  zones,
  zoneSummaries,
  currentAir,
  currentNoise,
  currentEnergy,
  currentWaste,
  liveLocation,
  bins
}) => {
  const [forecast, setForecast] = useState<any[]>([]);
  const [forecastSource, setForecastSource] = useState<string>('LIVE_API');
  const [wardA, setWardA] = useState<string>('zone-1');
  const [wardB, setWardB] = useState<string>('zone-4');
  const [commuteCorridor, setCommuteCorridor] = useState<string>('indiranagar-cubbon');
  const [pledges, setPledges] = useState<Record<string, boolean>>({
    metro: true,
    compost: false,
    solar: false,
    plastic: true
  });
  const [iotStatus, setIotStatus] = useState<string | null>(null);
  const [isSendingIot, setIsSendingIot] = useState<boolean>(false);

  const activeLat = liveLocation?.lat ?? 12.9716;
  const activeLng = liveLocation?.lng ?? 77.5946;

  useEffect(() => {
    fetchForecast(activeLat, activeLng)
      .then((res) => {
        setForecast(res.data);
        setForecastSource(res.source);
      })
      .catch(() => {});
  }, [activeLat, activeLng]);

  // 1. Cigarette Equivalent (Berkeley Earth: ~22 µg/m³ PM2.5 = 1 cigarette/day)
  const cigarettesPerDay = parseFloat((currentAir.pm25 / 22).toFixed(2));
  const healthAdvisory =
    currentAir.aqi <= 50
      ? 'Ideal for outdoor running & cycling across Cubbon Park and Lalbagh.'
      : currentAir.aqi <= 100
      ? 'Acceptable for most; sensitive groups should limit prolonged arterial road exposure.'
      : 'Elevated particulate load — wear an N95 mask along heavy traffic corridors.';

  // 2. Best Outdoor Window & Best Solar Window from 24h Forecast
  const bestExerciseHour =
    forecast.length > 0
      ? forecast.reduce((best, cur) => (cur.aqi < best.aqi ? cur : best), forecast[0])
      : { time: '06:00', aqi: 30 };

  const peakSolarHour =
    forecast.length > 0
      ? forecast.reduce((best, cur) => (cur.solarWm2 > best.solarWm2 ? cur : best), forecast[0])
      : { time: '12:00', solarWm2: 760 };

  // 3. Urban Heat Island (UHI) Delta: Industrial/Commercial vs Green Park
  const greenZone = zoneSummaries.find((z) => z.type === 'green_park');
  const hotZone =
    zoneSummaries.find((z) => z.type === 'industrial') ||
    zoneSummaries.find((z) => z.type === 'commercial');
  const uhiDelta =
    greenZone && hotZone
      ? parseFloat(Math.abs(hotZone.air.temperature - greenZone.air.temperature).toFixed(1))
      : 1.4;

  // 4. Trees & EV Kilometers Offset
  const dailyCarbonAvoidedKg = parseFloat(
    ((currentEnergy.solarGenKwh * currentEnergy.carbonIntensityGco2) / 1000).toFixed(1)
  );
  const equivalentTreesYear = Math.max(1, Math.round((dailyCarbonAvoidedKg * 365) / 21.7));
  const evKmPowered = Math.round(currentEnergy.solarGenKwh * 6.5); // ~6.5 km/kWh EV efficiency

  // 5. AI Urban Policy Brief
  const lowestDomain = [
    { name: 'Clean Energy & Solar', val: currentEnergy.renewablePct, action: 'Expand BESCOM net-metered rooftop PV and shift EV charging to 10:00–15:00 peak solar hours.' },
    { name: 'Waste Diversion', val: currentWaste.diversionRatePct, action: 'Deploy dynamic EV compactor dispatch to wards with >80% bin fill and enforce wet-waste composting.' },
    { name: 'Air Quality', val: Math.max(0, 100 - currentAir.aqi), action: 'Activate mist-cannon dust suppression & promote Namma Metro last-mile e-auto feeders.' },
    { name: 'Acoustic Comfort', val: currentNoise.status === 'compliant' ? 85 : 40, action: 'Enforce CPCB no-honking geofences near schools, hospitals, and residential lanes.' }
  ].sort((a, b) => a.val - b.val)[0];

  // 6. Ward-vs-Ward Comparator
  const summaryA = zoneSummaries.find((z) => z.zoneId === wardA);
  const summaryB = zoneSummaries.find((z) => z.zoneId === wardB);

  // 7. Commute Matrix
  const corridors: Record<string, { label: string; distKm: number }> = {
    'indiranagar-cubbon': { label: 'Indiranagar → Cubbon Park (Purple Line)', distKm: 7.5 },
    'whitefield-mgroad': { label: 'Whitefield → MG Road (Metro Corridor)', distKm: 18.2 },
    'koramangala-ecity': { label: 'Koramangala → Electronic City (Hosur Rd)', distKm: 13.4 }
  };
  const selectedCorridor = corridors[commuteCorridor];

  // 8. Bengaluru Lakes Ecological Health
  const lakes = [
    { name: 'Sankey Tank', ward: 'Malleswaram', status: 'Healthy', doMgL: 6.8, risk: 'Low Runoff' },
    { name: 'Ulsoor Lake', ward: 'Central BLR', status: 'Moderate', doMgL: 5.4, risk: 'Watch Silt' },
    { name: 'Madiwala Lake', ward: 'BTM / Bommanahalli', status: 'Healthy', doMgL: 6.2, risk: 'Low Runoff' },
    { name: 'Hebbal Lake', ward: 'North BLR', status: 'Moderate', doMgL: 5.1, risk: 'Moderate' },
    { name: 'Bellandur Lake', ward: 'Bellandur', status: 'Critical', doMgL: 3.2, risk: 'High Foam/Runoff' }
  ];

  // 9. BBMP Priority Waste Dispatch Queue
  const priorityBins = [...bins].sort((a, b) => b.fill_percentage - a.fill_percentage).slice(0, 5);

  // 10. Citizen Pledge Score Boost
  const pledgeBoost =
    (pledges.metro ? 3.2 : 0) +
    (pledges.compost ? 2.8 : 0) +
    (pledges.solar ? 4.5 : 0) +
    (pledges.plastic ? 1.5 : 0);

  // 11. Live IoT Webhook Tester
  const triggerEsp32Test = async () => {
    setIsSendingIot(true);
    setIotStatus(null);
    try {
      const res = await sendTestIoTPayload({
        zoneId: zones[0]?.id || 'zone-1',
        sensorId: 'sensor-esp32-live-demo',
        domain: 'air',
        battery: 97,
        metrics: {
          aqi: Math.max(22, currentAir.aqi - 3),
          pm25: Math.max(4.5, parseFloat((currentAir.pm25 - 0.8).toFixed(1))),
          pm10: currentAir.pm10,
          no2: currentAir.no2,
          o3: currentAir.o3,
          co2: 412,
          temperature: currentAir.temperature,
          humidity: currentAir.humidity,
          windSpeed: currentAir.windSpeed,
          dominantPollutant: 'PM2.5'
        }
      });
      setIotStatus(res.success ? `Ingested Reading #${res.readingId} via POST /ingest` : 'Failed to ingest');
    } catch {
      setIotStatus('Network error reaching webhook.');
    } finally {
      setIsSendingIot(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      
      {/* Header */}
      <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-slate-900">
                Bengaluru Urban Intelligence & Novel Insights Hub
              </h2>
              <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-[#f4f5f7] text-slate-700 border border-slate-200">
                12 Live Civic Modules
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              AI policy briefs, 24h atmospheric forecasts, health exposure, green commute routing & lake ecology
            </p>
          </div>
        </div>
      </div>

      {/* ROW 1: AI Policy Brief + Cigarette Health Exposure + Trees/EV Offset */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 1. AI Policy Brief */}
        <div className="lg:col-span-5 p-6 rounded-[24px] bg-[#111827] text-white flex flex-col justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" /> AI Urban Policy Brief · {liveLocation ? liveLocation.locationName : 'Bengaluru'}
            </span>
            <h3 className="text-lg font-medium mt-2 leading-snug">
              Primary Optimization Target: <span className="text-emerald-300">{lowestDomain.name}</span>
            </h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              {lowestDomain.action}
            </p>
          </div>
          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
            <span>Optimal Jogging Window: <strong className="text-white">{bestExerciseHour.time}</strong> ({bestExerciseHour.aqi} AQI)</span>
            <span>Solar Peak: <strong className="text-amber-300">{peakSolarHour.time}</strong></span>
          </div>
        </div>

        {/* 2. Cigarette Equivalent & Health Advisory */}
        <div className="lg:col-span-4 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900 flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-rose-500" />
              Health Exposure Index
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#f4f5f7] text-slate-600">
              <Cigarette className="w-3 h-3" /> Berkeley Earth
            </span>
          </div>
          <div className="my-3 flex items-baseline gap-2">
            <span className="text-4xl font-light text-slate-900">{cigarettesPerDay}</span>
            <span className="text-xs text-slate-500">eq. cigarettes / day</span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed border-t border-slate-100 pt-2.5">
            {healthAdvisory}
          </p>
        </div>

        {/* 3. Ecological Offset & UHI */}
        <div className="lg:col-span-3 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-slate-900 flex items-center gap-2">
              <Trees className="w-4 h-4 text-emerald-600" />
              Solar & UHI Impact
            </span>
            <div className="mt-2 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Rain-Trees Offset</span>
                <span className="font-semibold text-slate-900">{equivalentTreesYear} trees/yr</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">EV Range Powered</span>
                <span className="font-semibold text-slate-900">{evKmPowered.toLocaleString()} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 flex items-center gap-1">
                  <ThermometerSun className="w-3 h-3 text-amber-500" /> Heat Island ΔT
                </span>
                <span className="font-semibold text-amber-600">+{uhiDelta}°C</span>
              </div>
            </div>
          </div>
          <span className="text-[10px] text-slate-400 border-t border-slate-100 pt-2">
            Industrial vs Cubbon Park canopy
          </span>
        </div>
      </div>

      {/* ROW 2: Live 24h Open-Meteo Forecast + BESCOM Peak Optimizer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-semibold text-sm text-slate-900">
                24-Hour Bengaluru AQI & Solar Irradiance Forecast
              </h3>
              <p className="text-xs text-slate-400">
                Live Open-Meteo atmospheric & radiation projection ({forecastSource})
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#f4f5f7] text-slate-700">
              <Clock className="w-3 h-3" /> Best Outdoor: {bestExerciseHour.time}
            </span>
          </div>

          <div className="mt-4 w-full h-[230px]">
            <ResponsiveContainer width="100%" height={230}>
              <AreaChart data={forecast}>
                <defs>
                  <linearGradient id="fcAqi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#111827" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#111827" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="fcSolar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', fontSize: '11px' }} />
                <Area type="monotone" dataKey="aqi" stroke="#111827" strokeWidth={2} fill="url(#fcAqi)" name="Forecast AQI" />
                <Area type="monotone" dataKey="solarWm2" stroke="#22c55e" strokeWidth={1.8} fill="url(#fcSolar)" name="Solar (W/m²)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* BESCOM Grid Optimizer + Live ESP32 Webhook Tester */}
        <div className="lg:col-span-4 space-y-5">
          <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <h3 className="font-semibold text-sm text-slate-900">BESCOM EV & Appliance Window</h3>
            <p className="text-xs text-slate-400 mt-1">
              Optimal clean-grid charging window: <strong className="text-slate-900">10:30 – 15:30</strong>
            </p>
            <div className="mt-3 p-3 rounded-2xl bg-[#f8f9fb] border border-slate-100 text-xs flex justify-between">
              <span className="text-slate-500">Current Grid Intensity</span>
              <span className="font-semibold text-slate-900">{currentEnergy.carbonIntensityGco2} gCO₂/kWh</span>
            </div>
          </div>

          <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-slate-700" />
                Live IoT Webhook Demo
              </h3>
              <span className="text-[10px] font-mono text-slate-400">POST /ingest</span>
            </div>
            <p className="text-xs text-slate-400">
              Fire a live ESP32 hardware packet into the SQLite + SSE pipeline.
            </p>
            <button
              onClick={triggerEsp32Test}
              disabled={isSendingIot}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSendingIot ? 'Transmitting...' : 'Send Live ESP32 Packet'}</span>
            </button>
            {iotStatus && (
              <span className="block text-[11px] font-medium text-emerald-600 text-center">
                ✓ {iotStatus}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ROW 3: Green Commute Advisor + Ward-vs-Ward Comparator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Green Commute */}
        <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
              <TrainFront className="w-4 h-4 text-emerald-600" />
              Bengaluru Green Commute Advisor
            </h3>
            <select
              value={commuteCorridor}
              onChange={(e) => setCommuteCorridor(e.target.value)}
              className="text-xs bg-[#f4f5f7] border border-slate-200 rounded-xl px-2.5 py-1.5 font-medium text-slate-800 focus:outline-none"
            >
              {Object.entries(corridors).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              { mode: 'Namma Metro + Walk', co2: (selectedCorridor.distKm * 0.028).toFixed(2), inhaled: 'Low (AC Filtered)', badge: 'Best Choice' },
              { mode: 'BMTC Electric Bus', co2: (selectedCorridor.distKm * 0.045).toFixed(2), inhaled: 'Moderate', badge: 'Low Carbon' },
              { mode: 'EV Ride-Share', co2: (selectedCorridor.distKm * 0.062).toFixed(2), inhaled: 'Low', badge: 'Zero Tailpipe' },
              { mode: 'Petrol Car / Bike', co2: (selectedCorridor.distKm * 0.192).toFixed(2), inhaled: 'High Exhaust Exposure', badge: 'Avoid Peak' }
            ].map((row, idx) => (
              <div key={row.mode} className="p-3 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-900 block">{row.mode}</span>
                  <span className="text-[11px] text-slate-400">Exposure: {row.inhaled}</span>
                </div>
                <div className="text-right">
                  <span className="font-mono font-semibold text-slate-900 block">{row.co2} kg CO₂</span>
                  <span className={`text-[10px] font-medium ${idx === 0 ? 'text-emerald-600' : idx === 3 ? 'text-rose-500' : 'text-slate-500'}`}>
                    {row.badge}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ward-vs-Ward Comparator */}
        <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-slate-700" />
              Ward-vs-Ward Live Comparison
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <select
              value={wardA}
              onChange={(e) => setWardA(e.target.value)}
              className="text-xs bg-[#f4f5f7] border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none"
            >
              {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
            <select
              value={wardB}
              onChange={(e) => setWardB(e.target.value)}
              className="text-xs bg-[#f4f5f7] border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none"
            >
              {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
          </div>

          {summaryA && summaryB && (
            <div className="space-y-2.5 text-xs pt-1">
              {[
                { label: 'Sustainability Score', a: summaryA.score ?? 72, b: summaryB.score ?? 65, unit: 'pts' },
                { label: 'Air Quality (AQI)', a: summaryA.air.aqi, b: summaryB.air.aqi, unit: 'AQI' },
                { label: 'PM2.5 Fine', a: summaryA.air.pm25, b: summaryB.air.pm25, unit: 'µg/m³' },
                { label: 'Ambient Noise', a: summaryA.noise.avgDb, b: summaryB.noise.avgDb, unit: 'dB' },
                { label: 'Waste Diverted', a: summaryA.waste.diversionRatePct, b: summaryB.waste.diversionRatePct, unit: '%' }
              ].map((m) => (
                <div key={m.label} className="p-2.5 rounded-xl bg-[#f8f9fb] flex items-center justify-between">
                  <span className="font-mono font-semibold text-slate-900 w-20">{m.a} {m.unit}</span>
                  <span className="text-slate-400 text-[11px]">{m.label}</span>
                  <span className="font-mono font-semibold text-slate-900 w-20 text-right">{m.b} {m.unit}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ROW 4: Bengaluru Lakes Ecology + BBMP Waste Route Queue + Citizen Pledge */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Lakes Monitor */}
        <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <h3 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
            <Droplets className="w-4 h-4 text-sky-500" />
            Bengaluru Lakes Ecology
          </h3>
          <div className="space-y-2 text-xs">
            {lakes.map((lake) => (
              <div key={lake.name} className="p-2.5 rounded-xl bg-[#f8f9fb] flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-900 block">{lake.name}</span>
                  <span className="text-[10px] text-slate-400">DO: {lake.doMgL} mg/L · {lake.risk}</span>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  lake.status === 'Healthy'
                    ? 'bg-emerald-50 text-emerald-700'
                    : lake.status === 'Moderate'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700'
                }`}>
                  {lake.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* BBMP Priority Bin Queue */}
        <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <h3 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
            <Truck className="w-4 h-4 text-emerald-600" />
            BBMP EV Dispatch Queue
          </h3>
          <div className="space-y-2 text-xs">
            {priorityBins.map((b, i) => (
              <div key={b.id} className="p-2.5 rounded-xl bg-[#f8f9fb] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-slate-400">#{i + 1}</span>
                  <div>
                    <span className="font-semibold text-slate-900 block">{b.bin_code}</span>
                    <span className="text-[10px] text-slate-400 capitalize">{b.category}</span>
                  </div>
                </div>
                <span className={`font-semibold ${b.fill_percentage >= 80 ? 'text-rose-600' : 'text-slate-700'}`}>
                  {b.fill_percentage}% full
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Citizen Eco-Action Pledge */}
        <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm text-slate-900">Citizen Eco-Pledge</h3>
              <span className="text-xs font-semibold text-emerald-600">+{pledgeBoost.toFixed(1)} Ward Pts</span>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { key: 'metro', label: 'Take Namma Metro / BMTC EV twice a week' },
                { key: 'compost', label: 'Home-compost wet kitchen waste' },
                { key: 'solar', label: 'Adopt rooftop solar / solar water heater' },
                { key: 'plastic', label: 'Zero single-use plastic carry bags' }
              ].map((p) => (
                <label key={p.key} className="flex items-center gap-2.5 p-2 rounded-xl bg-[#f8f9fb] cursor-pointer hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={pledges[p.key]}
                    onChange={() => setPledges((prev) => ({ ...prev, [p.key]: !prev[p.key] }))}
                    className="rounded accent-slate-900"
                  />
                  <span className="text-slate-700">{p.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center pt-1">
            <TickGauge
              label="Community Boost"
              value={`+${pledgeBoost.toFixed(1)}`}
              statusText="Active Pledge"
              statusType="optimal"
              percentage={Math.min(100, (pledgeBoost / 12) * 100)}
              size={106}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
