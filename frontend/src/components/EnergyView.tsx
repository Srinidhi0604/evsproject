import React from 'react';
import { EnergyMetrics } from '../types';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar
} from 'recharts';
import { Zap, Sun, Factory } from 'lucide-react';
import { TickGauge } from './TickGauge';

interface EnergyViewProps {
  current: EnergyMetrics;
  history: any[];
  timeRange: '24h' | '7d' | '30d';
  source?: string;
}

export const EnergyView: React.FC<EnergyViewProps> = ({
  current,
  history,
  timeRange,
  source = 'SIMULATED'
}) => {
  const chartData = (history || [])
    .filter((h) => h?.domain === 'energy' && h?.metrics)
    .map((h) => {
      const d = new Date(h.timestamp);
      const timeLabel = timeRange === '24h'
        ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
      const m = typeof h.metrics === 'string' ? JSON.parse(h.metrics) : h.metrics;
      return {
        time: timeLabel,
        gridDemandKwh: m?.gridDemandKwh ?? 300,
        solarGenKwh: m?.solarGenKwh ?? 50,
        totalKwh: m?.totalKwh ?? 350,
        carbonKgCo2e: m?.carbonKgCo2e ?? 80,
        renewablePct: m?.renewablePct ?? 20
      };
    });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#f4f5f7] border border-slate-200/60 flex items-center justify-center text-slate-800">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-slate-900">
                BESCOM Grid & Solar Microgrid Analytics
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#f4f5f7] text-slate-700 border border-slate-200">
                <span className={`w-1.5 h-1.5 rounded-full ${source === 'LIVE_API' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {source === 'LIVE_API' ? 'LIVE API · IN-SO Grid' : 'SMART GRID SIMULATION'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Bengaluru solar rooftop generation, peak demand load & carbon footprint (kg CO₂e)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center gap-2 text-xs">
            <Sun className="w-4 h-4 text-amber-500" />
            <div>
              <span className="text-[10px] text-slate-400 block">Solar Mix</span>
              <span className="font-semibold text-slate-900">{current.renewablePct}%</span>
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center gap-2 text-xs">
            <Factory className="w-4 h-4 text-slate-500" />
            <div>
              <span className="text-[10px] text-slate-400 block">Grid Intensity</span>
              <span className="font-semibold text-slate-900">{current.carbonIntensityGco2} gCO₂/kWh</span>
            </div>
          </div>
        </div>
      </div>

      {/* Gauges + KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-around gap-4">
          <TickGauge
            label="Renewable Share"
            value={`${current.renewablePct}%`}
            statusText={current.renewablePct >= 35 ? 'Optimal' : 'Transition'}
            statusType={current.renewablePct >= 35 ? 'optimal' : 'moderate'}
            percentage={current.renewablePct}
          />
          <TickGauge
            label="CO₂e Footprint (kg)"
            value={Math.round(current.carbonKgCo2e)}
            statusText={current.peakHour ? 'Peak Load' : 'Nominal'}
            statusType={current.peakHour ? 'critical' : 'optimal'}
            percentage={Math.min(100, (current.carbonKgCo2e / 1200) * 100)}
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Demand', val: current.totalKwh, unit: 'kWh', note: 'Combined draw' },
            { label: 'BESCOM Grid', val: current.gridDemandKwh, unit: 'kWh', note: 'Utility supply' },
            { label: 'Solar PV Gen', val: current.solarGenKwh, unit: 'kWh', note: 'Local microgrid' },
            { label: 'Grid Status', val: current.peakHour ? 'Peak' : 'Base', unit: '', note: current.peakHour ? 'Tariff surge' : 'Stable load' }
          ].map((k) => (
            <div key={k.label} className="p-4 rounded-[20px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between">
              <span className="text-[11px] font-medium text-slate-400">{k.label}</span>
              <div className="mt-2">
                <span className="text-2xl font-light text-slate-900">{k.val}</span>
                {k.unit && <span className="text-xs text-slate-400 ml-1">{k.unit}</span>}
              </div>
              <span className="text-[10px] text-slate-400 mt-2">{k.note}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <h3 className="font-semibold text-sm text-slate-900 pb-3 border-b border-slate-100">
            Grid Consumption vs Solar PV ({timeRange.toUpperCase()})
          </h3>
          <div className="mt-4 w-full h-[260px]">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="earthlyGrid" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#111827" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#111827" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="earthlySolar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', fontSize: '11px' }} />
                <Area type="monotone" dataKey="gridDemandKwh" stroke="#111827" strokeWidth={2} fill="url(#earthlyGrid)" name="Grid Load (kWh)" />
                <Area type="monotone" dataKey="solarGenKwh" stroke="#22c55e" strokeWidth={2} fill="url(#earthlySolar)" name="Solar PV (kWh)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <h3 className="font-semibold text-sm text-slate-900 pb-3 border-b border-slate-100">
            Hourly Carbon Emissions (kg CO₂e)
          </h3>
          <div className="mt-4 w-full h-[220px]">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData.slice(-12)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', fontSize: '11px' }} />
                <Bar dataKey="carbonKgCo2e" fill="#f97316" radius={[6, 6, 0, 0]} name="Carbon (kg CO₂e)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
