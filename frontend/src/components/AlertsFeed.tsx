import React, { useState } from 'react';
import { Alert } from '../types';
import { CheckCircle2, Clock, MapPin, Check } from 'lucide-react';
import { resolveAlert } from '../services/api';

interface AlertsFeedProps {
  alerts: Alert[];
  onAlertResolved?: (id: string) => void;
}

export const AlertsFeed: React.FC<AlertsFeedProps> = ({ alerts, onAlertResolved }) => {
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning'>('all');
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const filteredAlerts = alerts.filter((a) => {
    if (a.resolved) return false;
    if (filter === 'all') return true;
    return a.severity === filter;
  });

  const handleResolve = async (id: string) => {
    try {
      setResolvingId(id);
      await resolveAlert(id);
      onAlertResolved?.(id);
    } catch (e) {
      console.error('Failed to resolve alert:', e);
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-semibold text-sm text-slate-900">
            Bengaluru Threshold Alerts & Anomalies
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Automated surveillance across KSPCB air, CPCB noise & BBMP smart bins
          </p>
        </div>

        <div className="flex bg-[#f4f5f7] p-1 rounded-xl border border-slate-200/60 text-xs">
          {(['all', 'critical', 'warning'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1 font-medium rounded-lg capitalize transition-all ${
                filter === s
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-2.5 max-h-72 overflow-y-auto pr-1">
        {filteredAlerts.length === 0 ? (
          <div className="py-8 text-center flex flex-col items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
            <span className="text-sm font-medium text-slate-800">
              All Bengaluru Thresholds Compliant
            </span>
            <p className="text-xs text-slate-400 mt-1">
              Zero active particulate breaches, acoustic violations, or bin overflow alerts.
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const dotColor =
              alert.severity === 'critical'
                ? 'bg-rose-500'
                : alert.severity === 'warning'
                ? 'bg-amber-500'
                : 'bg-sky-500';
            const timeAgo = Math.max(1, Math.round((Date.now() - new Date(alert.timestamp).getTime()) / 60000));

            return (
              <div
                key={alert.id}
                className="p-3.5 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-start justify-between gap-3 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotColor}`} />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-xs text-slate-900">
                        {alert.title}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-medium text-slate-600 capitalize">
                        {alert.severity}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {alert.message}
                    </p>

                    <div className="mt-2 flex items-center gap-4 text-[11px] text-slate-400">
                      {alert.zone_name && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {alert.zone_name}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {timeAgo}m ago
                      </span>
                      {alert.metric_value && alert.threshold && (
                        <span className="font-mono text-[10px] text-slate-500">
                          {alert.metric_value} / limit {alert.threshold}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleResolve(alert.id)}
                  disabled={resolvingId === alert.id}
                  className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium rounded-xl bg-white hover:bg-slate-900 hover:text-white border border-slate-200 text-slate-700 transition-colors whitespace-nowrap"
                >
                  <Check className="w-3 h-3" />
                  <span>{resolvingId === alert.id ? '...' : 'Resolve'}</span>
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
