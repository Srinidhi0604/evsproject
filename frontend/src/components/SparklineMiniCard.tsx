import React from 'react';
import { LucideIcon } from 'lucide-react';

interface SparklineMiniCardProps {
  title: string;
  value: string | number;
  unit: string;
  trend?: 'up' | 'down';
  icon: LucideIcon;
  points?: number[];
  onClick?: () => void;
}

export const SparklineMiniCard: React.FC<SparklineMiniCardProps> = ({
  title,
  value,
  unit,
  trend = 'up',
  icon: Icon,
  points = [24, 30, 26, 38, 34, 42, 36, 48, 44, 52, 46, 54],
  onClick
}) => {
  const width = 120;
  const height = 28;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = Math.max(1, max - min);

  const path = points
    .map((p, i) => {
      const x = (i / Math.max(1, points.length - 1)) * width;
      const y = height - 4 - ((p - min) / range) * (height - 8);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left w-full p-3.5 rounded-2xl bg-[#f8f9fb] hover:bg-slate-100/80 border border-slate-100 transition-colors"
    >
      <span className="text-[11px] font-medium text-slate-500 block truncate">
        {title}
      </span>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <Icon className="w-3.5 h-3.5 text-slate-400 self-center shrink-0" />
        <span className="text-base font-semibold text-slate-900 tracking-tight">
          {value}
        </span>
        <span className="text-[10px] text-slate-400 font-medium">
          {unit} {trend === 'up' ? '↑' : '↓'}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-7 mt-2 overflow-visible">
        <path
          d={path}
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
};
