import React from 'react';
import { WasteMetrics, SmartBin } from '../types';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { Trash2, Truck, Recycle, BatteryCharging } from 'lucide-react';
import { TickGauge } from './TickGauge';

interface WasteViewProps {
  current: WasteMetrics;
  bins: SmartBin[];
  selectedZoneName?: string;
}

export const WasteView: React.FC<WasteViewProps> = ({
  current,
  bins,
  selectedZoneName
}) => {
  const segregationData = [
    { name: 'Wet / Organic', value: current.segregation.organicPct, color: '#22c55e' },
    { name: 'Dry Recyclables', value: current.segregation.recyclablePct, color: '#111827' },
    { name: 'Hazardous', value: current.segregation.hazardousPct, color: '#f97316' },
    { name: 'Reject / General', value: current.segregation.generalPct, color: '#cbd5e1' }
  ];

  const urgentBins = bins.filter((b) => b.fill_percentage >= 80);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#f4f5f7] border border-slate-200/60 flex items-center justify-center text-slate-800">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-slate-900">
                BBMP Smart Waste & Circular Recovery
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#f4f5f7] text-slate-700 border border-slate-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Ultrasonic Bin Network
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Bengaluru ward-level segregation ratios, fill telemetry & EV collection routes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center gap-2 text-xs">
            <Truck className="w-4 h-4 text-emerald-600" />
            <div>
              <span className="text-[10px] text-slate-400 block">Fleet</span>
              <span className="font-semibold text-slate-900">{current.collectionRoutesActive} EV Trucks</span>
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center gap-2 text-xs">
            <Recycle className="w-4 h-4 text-slate-700" />
            <div>
              <span className="text-[10px] text-slate-400 block">Diverted</span>
              <span className="font-semibold text-slate-900">{current.diversionRatePct}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Gauges + KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-around gap-4">
          <TickGauge
            label="Diversion Rate"
            value={`${current.diversionRatePct}%`}
            statusText={current.diversionRatePct >= 62 ? 'Circular' : 'Moderate'}
            statusType={current.diversionRatePct >= 62 ? 'optimal' : 'moderate'}
            percentage={current.diversionRatePct}
          />
          <TickGauge
            label="Mean Bin Fill"
            value={`${current.avgFillPercentage}%`}
            statusText={current.avgFillPercentage > 75 ? 'High' : 'Normal'}
            statusType={current.avgFillPercentage > 75 ? 'critical' : 'optimal'}
            percentage={current.avgFillPercentage}
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Handled', val: current.totalVolumeKg.toLocaleString(), unit: 'kg', note: 'Daily volume' },
            { label: 'Landfill Saved', val: current.divertedKg.toLocaleString(), unit: 'kg', note: 'Compost & recycle' },
            { label: 'Overflow Risk', val: urgentBins.length, unit: 'bins', note: '>80% capacity' },
            { label: 'Route Score', val: '94.2%', unit: '', note: 'Optimized dispatch' }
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

      {/* Segregation Donut & Bin List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <h3 className="font-semibold text-sm text-slate-900 pb-3 border-b border-slate-100">
            Source Segregation Breakdown
          </h3>
          <div className="mt-4 w-full h-[220px]">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={segregationData} cx="50%" cy="50%" innerRadius={52} outerRadius={78} paddingAngle={4} dataKey="value">
                  {segregationData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val) => [`${val}%`, 'Share']}
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', fontSize: '11px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-semibold text-sm text-slate-900">
              BBMP Smart Bin Capacity {selectedZoneName ? `· ${selectedZoneName}` : ''}
            </h3>
            <span className="text-xs text-slate-400">{bins.length} nodes</span>
          </div>

          <div className="mt-4 space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {bins.map((bin) => {
              const isOver = bin.fill_percentage >= 80;
              return (
                <div key={bin.id} className="p-3 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className={`w-2 h-2 rounded-full ${isOver ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-slate-900">{bin.bin_code}</span>
                        <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-500">
                          {bin.category}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <BatteryCharging className="w-3 h-3" /> {bin.battery}%
                      </span>
                    </div>
                  </div>
                  <div className="w-28 text-right">
                    <span className={`text-xs font-semibold ${isOver ? 'text-rose-600' : 'text-slate-700'}`}>
                      {bin.fill_percentage}%
                    </span>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 mt-1 overflow-hidden">
                      <div className={`h-full rounded-full ${isOver ? 'bg-rose-500' : 'bg-slate-900'}`} style={{ width: `${bin.fill_percentage}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
