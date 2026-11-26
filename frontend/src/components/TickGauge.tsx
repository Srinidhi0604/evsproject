import React from 'react';

interface TickGaugeProps {
  label: string;
  value: string | number;
  statusText: string;
  statusType: 'optimal' | 'moderate' | 'critical';
  percentage: number; // 0 to 100
  size?: number;
}

export const TickGauge: React.FC<TickGaugeProps> = ({
  label,
  value,
  statusText,
  statusType,
  percentage,
  size = 136
}) => {
  const totalTicks = 56;
  const activeTicks = Math.round((Math.min(100, Math.max(0, percentage)) / 100) * totalTicks);
  const center = size / 2;
  const outerRadius = size / 2 - 4;
  const innerRadius = outerRadius - 7;

  const dotColor =
    statusType === 'optimal'
      ? 'bg-emerald-500'
      : statusType === 'moderate'
      ? 'bg-amber-500'
      : 'bg-rose-500';

  const activeStroke =
    statusType === 'optimal'
      ? '#1e293b'
      : statusType === 'moderate'
      ? '#334155'
      : '#111827';

  return (
    <div className="flex flex-col items-start">
      <span className="text-xs font-medium text-slate-500 mb-2">{label}</span>
      <div
        className="relative flex items-center justify-center rounded-full bg-white border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="transform -rotate-90">
          {Array.from({ length: totalTicks }).map((_, i) => {
            const angle = (i / totalTicks) * 2 * Math.PI;
            const x1 = center + innerRadius * Math.cos(angle);
            const y1 = center + innerRadius * Math.sin(angle);
            const x2 = center + outerRadius * Math.cos(angle);
            const y2 = center + outerRadius * Math.sin(angle);
            const isActive = i < activeTicks;

            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isActive ? activeStroke : '#e2e8f0'}
                strokeWidth={isActive ? 1.8 : 1.3}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-normal tracking-tight text-slate-900 leading-none">
            {value}
          </span>
          <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100/90 text-[10px] font-medium text-slate-700">
            <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
            {statusText}
          </span>
        </div>
      </div>
    </div>
  );
};
