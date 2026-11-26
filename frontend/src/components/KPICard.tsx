import React from 'react';
import { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  icon: LucideIcon;
  status?: 'optimal' | 'moderate' | 'critical' | 'neutral';
  source?: 'LIVE_API' | 'SIMULATED' | 'IOT_WEBHOOK';
  trend?: {
    value: number;
    isPositiveGood?: boolean;
    label?: string;
  };
  onClick?: () => void;
}

export const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  unit,
  subtitle,
  icon: Icon,
  status = 'neutral',
  source = 'SIMULATED',
  trend,
  onClick
}) => {
  const statusStyles = {
    optimal: {
      bg: 'bg-emerald-500/10 dark:bg-emerald-950/30',
      border: 'border-emerald-200 dark:border-emerald-900/60',
      iconBg: 'bg-emerald-500 text-white',
      badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      text: 'text-emerald-600 dark:text-emerald-400'
    },
    moderate: {
      bg: 'bg-amber-500/10 dark:bg-amber-950/30',
      border: 'border-amber-200 dark:border-amber-900/60',
      iconBg: 'bg-amber-500 text-white',
      badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      text: 'text-amber-600 dark:text-amber-400'
    },
    critical: {
      bg: 'bg-rose-500/10 dark:bg-rose-950/30',
      border: 'border-rose-200 dark:border-rose-900/60',
      iconBg: 'bg-rose-500 text-white',
      badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      text: 'text-rose-600 dark:text-rose-400'
    },
    neutral: {
      bg: 'bg-white dark:bg-slate-900',
      border: 'border-slate-200 dark:border-slate-800',
      iconBg: 'bg-eco-600 text-white',
      badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      text: 'text-slate-900 dark:text-slate-100'
    }
  };

  const currentStyle = statusStyles[status];

  return (
    <div
      onClick={onClick}
      className={`relative p-5 rounded-2xl border ${currentStyle.border} ${currentStyle.bg} shadow-sm transition-all duration-200 hover:shadow-md ${
        onClick ? 'cursor-pointer hover:border-eco-500/50' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {title}
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${currentStyle.text}`}>
              {value}
            </span>
            {unit && (
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                {unit}
              </span>
            )}
          </div>
        </div>

        <div className={`p-3 rounded-xl shadow-sm ${currentStyle.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs pt-3 border-t border-slate-100 dark:border-slate-800/80">
        {/* Subtitle / Context */}
        <span className="text-slate-600 dark:text-slate-400 font-medium truncate max-w-[65%]">
          {subtitle || 'Normal operating threshold'}
        </span>

        {/* Source Badge */}
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
            source === 'LIVE_API'
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border-blue-200 dark:border-blue-800'
              : source === 'IOT_WEBHOOK'
              ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300 border-purple-200 dark:border-purple-800'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700'
          }`}
          title={source === 'LIVE_API' ? 'Live External Satellite/Station Feed' : 'Local Sensor Telemetry Stream'}
        >
          {source === 'LIVE_API' ? '📡 LIVE API' : source === 'IOT_WEBHOOK' ? '⚡ IOT EDGE' : '⚙️ SIMULATED'}
        </span>
      </div>
    </div>
  );
};
