import React from 'react';
import { AirMetrics } from '../types';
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
  Cell
} from 'recharts';
import { Wind, Thermometer, Droplets, Activity } from 'lucide-react';
import { TickGauge } from './TickGauge';

interface AirQualityViewProps {
  current: AirMetrics;
  history: any[];
  timeRange: '24h' | '7d' | '30d';
  source?: string;
}

export const AirQualityView: React.FC<AirQualityViewProps> = ({
  current,
  history,
  timeRange,
  source = 'SIMULATED'
}) => {
  const chartData = (history || [])
    .filter((h) => h?.domain === 'air' && h?.metrics)
    .map((h) => {
      const d = new Date(h.timestamp);
      const timeLabel = timeRange === '24h'
        ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
      const m = typeof h.metrics === 'string' ? JSON.parse(h.metrics) : h.metrics;
      return {
        time: timeLabel,
        aqi: m?.aqi ?? 45,
        pm25: m?.pm25 ?? 15,
        pm10: m?.pm10 ?? 25,
        no2: m?.no2 ?? 20,
        o3: m?.o3 ?? 30,
        co2: m?.co2 ?? 415
      };
    });

  const pollutantData = [
    { name: 'PM2.5', value: current.pm25, unit: 'µg/m³', limit: 15, color: '#22c55e' },
    { name: 'PM10', value: current.pm10, unit: 'µg/m³', limit: 45, color: '#3b82f6' },
    { name: 'NO2', value: current.no2, unit: 'ppb', limit: 25, color: '#6366f1' },
    { name: 'O3', value: current.o3, unit: 'ppb', limit: 50, color: '#111827' }
  ];

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#f4f5f7] border border-slate-200/60 flex items-center justify-center text-slate-800">
            <Wind className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-slate-900">
                Bengaluru Air Quality & Atmospheric Telemetry
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#f4f5f7] text-slate-700 border border-slate-200">
                <span className={`w-1.5 h-1.5 rounded-full ${source === 'LIVE_API' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {source === 'LIVE_API' ? 'LIVE API · Open-Meteo / WAQI' : 'SIMULATED STREAM'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Particulate matter, nitrogen dioxide, surface ozone & microclimate tracking
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center gap-2 text-xs">
            <Thermometer className="w-4 h-4 text-slate-500" />
            <div>
              <span className="text-[10px] text-slate-400 block">Temp</span>
              <span className="font-semibold text-slate-900">{current.temperature}°C</span>
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center gap-2 text-xs">
            <Droplets className="w-4 h-4 text-slate-500" />
            <div>
              <span className="text-[10px] text-slate-400 block">Humidity</span>
              <span className="font-semibold text-slate-900">{current.humidity}%</span>
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center gap-2 text-xs">
            <Activity className="w-4 h-4 text-slate-500" />
            <div>
              <span className="text-[10px] text-slate-400 block">CO₂</span>
              <span className="font-semibold text-slate-900">{current.co2} ppm</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tick Gauges + KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-around gap-4">
          <TickGauge
            label="Overall AQI"
            value={current.aqi}
            statusText={current.aqi <= 50 ? 'Good' : current.aqi <= 100 ? 'Moderate' : 'High'}
            statusType={current.aqi <= 50 ? 'optimal' : current.aqi <= 100 ? 'moderate' : 'critical'}
            percentage={Math.min(100, (current.aqi / 200) * 100)}
          />
          <TickGauge
            label="PM2.5 (µg/m³)"
            value={current.pm25}
            statusText={current.pm25 <= 15 ? 'Low' : current.pm25 <= 35 ? 'Moderate' : 'Elevated'}
            statusType={current.pm25 <= 15 ? 'optimal' : current.pm25 <= 35 ? 'moderate' : 'critical'}
            percentage={Math.min(100, (current.pm25 / 75) * 100)}
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'PM10 Coarse', val: current.pm10, unit: 'µg/m³', note: 'WHO 45 µg/m³' },
            { label: 'NO₂ Exhaust', val: current.no2, unit: 'ppb', note: 'Traffic corridors' },
            { label: 'Surface Ozone', val: current.o3, unit: 'ppb', note: 'Midday peak' },
            { label: 'Wind Speed', val: current.windSpeed, unit: 'm/s', note: 'Dispersion OK' }
          ].map((k) => (
            <div key={k.label} className="p-4 rounded-[20px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between">
              <span className="text-[11px] font-medium text-slate-400">{k.label}</span>
              <div className="mt-2">
                <span className="text-2xl font-light text-slate-900">{k.val}</span>
                <span className="text-xs text-slate-400 ml-1">{k.unit}</span>
              </div>
              <span className="text-[10px] text-slate-400 mt-2">{k.note}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-semibold text-sm text-slate-900">
                AQI & Particulate Trajectory ({timeRange.toUpperCase()})
              </h3>
              <p className="text-xs text-slate-400">Hourly Bengaluru sensor curve</p>
            </div>
          </div>

          <div className="mt-4 w-full h-[260px]">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="earthlyAqi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#111827" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#111827" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="earthlyPm" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '14px',
                    color: '#0f172a',
                    fontSize: '12px',
                    boxShadow: '0 4px 16px rgba(15,23,42,0.08)'
                  }}
                />
                <Area type="monotone" dataKey="aqi" stroke="#111827" strokeWidth={2} fill="url(#earthlyAqi)" name="AQI" />
                <Area type="monotone" dataKey="pm25" stroke="#22c55e" strokeWidth={2} fill="url(#earthlyPm)" name="PM2.5 (µg/m³)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <h3 className="font-semibold text-sm text-slate-900 pb-3 border-b border-slate-100">
            Pollutants vs WHO Limits
          </h3>
          <div className="mt-4 w-full h-[220px]">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={pollutantData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#475569' }} width={46} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val: any, _name: any, item: any) => [`${val} ${item.payload.unit} (Limit: ${item.payload.limit})`, 'Observed']}
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', fontSize: '11px' }}
                />
                <Bar dataKey="value" radius={[0, 8, 8, 0]}>
                  {pollutantData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.value > entry.limit ? '#f97316' : '#22c55e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Dominant Pollutant: <strong className="text-slate-800">{current.dominantPollutant}</strong>
          </p>
        </div>
      </div>
    </div>
  );
};
