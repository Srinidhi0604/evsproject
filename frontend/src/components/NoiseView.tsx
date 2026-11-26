import React from 'react';
import { NoiseMetrics, Zone } from '../types';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { Volume2, Moon, Sun, ShieldCheck } from 'lucide-react';
import { TickGauge } from './TickGauge';

interface NoiseViewProps {
  current: NoiseMetrics;
  history: any[];
  timeRange: '24h' | '7d' | '30d';
  zones: Zone[];
  selectedZoneId: string;
}

export const NoiseView: React.FC<NoiseViewProps> = ({
  current,
  history,
  timeRange,
  zones,
  selectedZoneId
}) => {
  const activeZone = zones.find((z) => z.id === selectedZoneId) || zones[0];

  const chartData = (history || [])
    .filter((h) => h?.domain === 'noise' && h?.metrics)
    .map((h) => {
      const d = new Date(h.timestamp);
      const timeLabel = timeRange === '24h'
        ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
      const m = typeof h.metrics === 'string' ? JSON.parse(h.metrics) : h.metrics;
      return {
        time: timeLabel,
        avgDb: m?.avgDb ?? 50,
        peakDb: m?.peakDb ?? 60,
        limitDb: m?.limitDb ?? 60
      };
    });

  const isCompliant = current.avgDb <= current.limitDb;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#f4f5f7] border border-slate-200/60 flex items-center justify-center text-slate-800">
            <Volume2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-slate-900">
                Bengaluru Acoustic & Noise Telemetry
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#f4f5f7] text-slate-700 border border-slate-200">
                <span className={`w-1.5 h-1.5 rounded-full ${isCompliant ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                {isCompliant ? 'CPCB Compliant' : 'Threshold Breach'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Ward-level decibel surveillance against CPCB India Day & Night standards
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center gap-2 text-xs">
            {current.isNight ? <Moon className="w-4 h-4 text-slate-500" /> : <Sun className="w-4 h-4 text-amber-500" />}
            <div>
              <span className="text-[10px] text-slate-400 block">Regime</span>
              <span className="font-semibold text-slate-900">{current.isNight ? 'Night' : 'Day'}</span>
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center gap-2 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <div>
              <span className="text-[10px] text-slate-400 block">CPCB Limit</span>
              <span className="font-semibold text-slate-900">{current.limitDb} dB</span>
            </div>
          </div>
        </div>
      </div>

      {/* Gauges + KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-around gap-4">
          <TickGauge
            label="Ambient Leq (dB)"
            value={current.avgDb}
            statusText={isCompliant ? 'Compliant' : 'Breach'}
            statusType={isCompliant ? 'optimal' : 'critical'}
            percentage={Math.min(100, (current.avgDb / 90) * 100)}
          />
          <TickGauge
            label="Peak Surge (dB)"
            value={current.peakDb}
            statusText={current.peakDb <= 75 ? 'Moderate' : 'Extreme'}
            statusType={current.peakDb <= 75 ? 'moderate' : 'critical'}
            percentage={Math.min(100, (current.peakDb / 100) * 100)}
          />
        </div>

        <div className="lg:col-span-7 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <h3 className="font-semibold text-sm text-slate-900 pb-3 border-b border-slate-100">
            Decibel Trajectory vs CPCB Limit ({timeRange.toUpperCase()})
          </h3>
          <div className="mt-4 w-full h-[220px]">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} domain={[30, 95]} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', fontSize: '11px' }}
                />
                <ReferenceLine y={current.limitDb} stroke="#f97316" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="avgDb" stroke="#111827" strokeWidth={2} dot={false} name="Avg dB" />
                <Line type="monotone" dataKey="peakDb" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="3 3" dot={false} name="Peak dB" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Ward Standards Table */}
      <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-semibold text-sm text-slate-900">
            Bengaluru Ward Acoustic Standards (CPCB India)
          </h3>
          {activeZone && (
            <span className="text-xs text-slate-400">
              Active Zone: <strong className="text-slate-700">{activeZone.name}</strong>
            </span>
          )}
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400 font-medium border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-3">Ward / Zone</th>
                <th className="py-2.5 px-3">Classification</th>
                <th className="py-2.5 px-3">Day Limit</th>
                <th className="py-2.5 px-3">Night Limit</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {zones.map((z) => (
                <tr key={z.id} className="hover:bg-[#f8f9fb]">
                  <td className="py-2.5 px-3 font-medium text-slate-900">{z.name}</td>
                  <td className="py-2.5 px-3 capitalize text-slate-500">{z.type.replace('_', ' ')}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-700">{z.day_noise_limit} dB</td>
                  <td className="py-2.5 px-3 font-mono text-slate-700">{z.night_noise_limit} dB</td>
                  <td className="py-2.5 px-3 text-right">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-medium text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Monitored
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
