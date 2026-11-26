import React from 'react';
import { SustainabilityResult } from '../types';
import { ShieldCheck, Wind, Volume2, Zap, Trash2, Award } from 'lucide-react';

interface SustainabilityGaugeProps {
  sustainability: SustainabilityResult | null;
}

export const SustainabilityGauge: React.FC<SustainabilityGaugeProps> = ({ sustainability }) => {
  if (!sustainability) {
    return (
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse h-64 flex items-center justify-center">
        <span className="text-slate-400">Loading Sustainability Score...</span>
      </div>
    );
  }

  const { overallScore, grade, status, subScores, sdgs } = sustainability;

  // Semantic color for score
  const getScoreColor = (s: number) => {
    if (s >= 80) return 'text-emerald-500 stroke-emerald-500';
    if (s >= 65) return 'text-amber-500 stroke-amber-500';
    return 'text-rose-500 stroke-rose-500';
  };

  const getStatusBadge = (st: string) => {
    if (st === 'Optimal' || st === 'Good') {
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    }
    if (st === 'Moderate') {
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    }
    return 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-200 dark:border-rose-800';
  };

  // Circular gauge mathematics
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (overallScore / 100) * circumference;

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-eco-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Community Sustainability Index
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Dynamic weighted multi-attribute rating (ISO 37120 / UN SDG benchmark)
          </p>
        </div>

        <span className={`text-xs font-bold px-3 py-1 rounded-full border uppercase tracking-wider ${getStatusBadge(status)}`}>
          {status}
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        
        {/* Radial Circle Gauge & Grade Badge */}
        <div className="md:col-span-5 flex flex-col items-center justify-center relative">
          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 140 140">
              {/* Background Track */}
              <circle
                cx="70"
                cy="70"
                r={radius}
                className="stroke-slate-100 dark:stroke-slate-800"
                strokeWidth="12"
                fill="none"
              />
              {/* Progress Stroke */}
              <circle
                cx="70"
                cy="70"
                r={radius}
                className={`transition-all duration-1000 ease-out ${getScoreColor(overallScore)}`}
                strokeWidth="12"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="none"
              />
            </svg>

            {/* Inner Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                {overallScore}
              </span>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                Out of 100
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
              <Award className="w-3.5 h-3.5 text-eco-500" />
              <span>GRADE {grade}</span>
            </div>
          </div>
        </div>

        {/* 4-Domain Weighted Breakdown */}
        <div className="md:col-span-7 space-y-3.5">
          {/* 1. Air */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold mb-1">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <Wind className="w-3.5 h-3.5 text-sky-500" />
                {subScores.air.label}
                <span className="text-[10px] text-slate-400 font-normal">(30% wt)</span>
              </span>
              <span className="text-slate-900 dark:text-white font-bold">
                {subScores.air.score} / 100
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-blue-600 rounded-full transition-all duration-500"
                style={{ width: `${subScores.air.score}%` }}
              />
            </div>
          </div>

          {/* 2. Noise */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold mb-1">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
                {subScores.noise.label}
                <span className="text-[10px] text-slate-400 font-normal">(20% wt)</span>
              </span>
              <span className="text-slate-900 dark:text-white font-bold">
                {subScores.noise.score} / 100
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-600 rounded-full transition-all duration-500"
                style={{ width: `${subScores.noise.score}%` }}
              />
            </div>
          </div>

          {/* 3. Energy */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold mb-1">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                {subScores.energy.label}
                <span className="text-[10px] text-slate-400 font-normal">(25% wt)</span>
              </span>
              <span className="text-slate-900 dark:text-white font-bold">
                {subScores.energy.score} / 100
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-600 rounded-full transition-all duration-500"
                style={{ width: `${subScores.energy.score}%` }}
              />
            </div>
          </div>

          {/* 4. Waste */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold mb-1">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <Trash2 className="w-3.5 h-3.5 text-emerald-500" />
                {subScores.waste.label}
                <span className="text-[10px] text-slate-400 font-normal">(25% wt)</span>
              </span>
              <span className="text-slate-900 dark:text-white font-bold">
                {subScores.waste.score} / 100
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full transition-all duration-500"
                style={{ width: `${subScores.waste.score}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* UN SDG Snapshot Pills */}
      <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 text-xs">
          <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300">
            <span>SDG 11 (Cities)</span>
            <span className="text-eco-600 dark:text-eco-400">{sdgs.sdg11.progressPct}%</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate mt-0.5">
            Target 11.6 Air & Waste
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 text-xs">
          <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300">
            <span>SDG 12 (Circular)</span>
            <span className="text-eco-600 dark:text-eco-400">{sdgs.sdg12.progressPct}%</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate mt-0.5">
            Target 12.5 Recycling Rate
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 text-xs">
          <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300">
            <span>SDG 13 (Climate)</span>
            <span className="text-eco-600 dark:text-eco-400">{sdgs.sdg13.progressPct}%</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate mt-0.5">
            Target 13.2 Clean Energy
          </span>
        </div>
      </div>
    </div>
  );
};
