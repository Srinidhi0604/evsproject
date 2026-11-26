import React, { useState, useEffect } from 'react';
import { WhatIfScenarioParams, WhatIfScenarioResult } from '../types';
import { runWhatIfSimulation } from '../services/api';
import { Sliders, ArrowUpRight, CheckCircle2, Zap, Trash2, Wind, Leaf } from 'lucide-react';
import { TickGauge } from './TickGauge';

export const WhatIfSimulator: React.FC = () => {
  const [params, setParams] = useState<WhatIfScenarioParams>({
    solarAdoptionDeltaPct: 20,
    wasteRecyclingDeltaPct: 15,
    cleanTransitDeltaPct: 25,
    energyEfficiencyDeltaPct: 10
  });

  const [result, setResult] = useState<WhatIfScenarioResult | null>(null);

  const executeSimulation = async (currentParams: WhatIfScenarioParams) => {
    try {
      const res = await runWhatIfSimulation(currentParams);
      setResult(res);
    } catch (e) {
      console.error('Error running what-if simulation:', e);
    }
  };

  useEffect(() => {
    executeSimulation(params);
  }, []);

  const handleSliderChange = (key: keyof WhatIfScenarioParams, val: number) => {
    const next = { ...params, [key]: val };
    setParams(next);
    executeSimulation(next);
  };

  const handlePreset = (preset: 'conservative' | 'moderate' | 'netzero') => {
    const next =
      preset === 'netzero'
        ? { solarAdoptionDeltaPct: 35, wasteRecyclingDeltaPct: 25, cleanTransitDeltaPct: 35, energyEfficiencyDeltaPct: 20 }
        : preset === 'moderate'
        ? { solarAdoptionDeltaPct: 20, wasteRecyclingDeltaPct: 15, cleanTransitDeltaPct: 25, energyEfficiencyDeltaPct: 10 }
        : { solarAdoptionDeltaPct: 10, wasteRecyclingDeltaPct: 8, cleanTransitDeltaPct: 10, energyEfficiencyDeltaPct: 5 };
    setParams(next);
    executeSimulation(next);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#f4f5f7] border border-slate-200/60 flex items-center justify-center text-slate-800">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Bengaluru "What-If" Policy Scenario Simulator
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Model BESCOM solar adoption, BBMP waste segregation, and Namma Metro / EV transit impacts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-[#f4f5f7] p-1 rounded-2xl border border-slate-200/60 text-xs">
          <button onClick={() => handlePreset('conservative')} className="px-3 py-1.5 rounded-xl font-medium text-slate-600 hover:text-slate-900">
            Baseline+
          </button>
          <button onClick={() => handlePreset('moderate')} className="px-3 py-1.5 rounded-xl font-medium text-slate-600 hover:text-slate-900">
            Balanced
          </button>
          <button onClick={() => handlePreset('netzero')} className="px-3 py-1.5 rounded-xl font-medium bg-slate-900 text-white shadow-xs">
            Net-Zero 2030
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Sliders */}
        <div className="lg:col-span-5 p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-6">
          <h3 className="font-semibold text-sm text-slate-900 pb-3 border-b border-slate-100">
            Policy Intervention Levers
          </h3>

          {[
            { key: 'solarAdoptionDeltaPct' as const, label: 'Rooftop Solar PV Expansion', icon: Zap, max: 50, step: 5 },
            { key: 'wasteRecyclingDeltaPct' as const, label: 'BBMP Source Segregation', icon: Trash2, max: 35, step: 5 },
            { key: 'cleanTransitDeltaPct' as const, label: 'EV Fleet & Metro Shift', icon: Wind, max: 40, step: 5 },
            { key: 'energyEfficiencyDeltaPct' as const, label: 'Smart Building Retrofits', icon: Leaf, max: 30, step: 5 }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.key}>
                <div className="flex justify-between items-center text-xs font-medium mb-2">
                  <span className="flex items-center gap-2 text-slate-700">
                    <Icon className="w-3.5 h-3.5 text-slate-500" />
                    {item.label}
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    +{params[item.key]}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={item.max}
                  step={item.step}
                  value={params[item.key]}
                  onChange={(e) => handleSliderChange(item.key, Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
                />
              </div>
            );
          })}
        </div>

        {/* Projections */}
        <div className="lg:col-span-7 space-y-5">
          {result && (
            <>
              <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <h3 className="font-semibold text-sm text-slate-900">
                    Projected Sustainability Score
                  </h3>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <ArrowUpRight className="w-4 h-4" /> +{result.scoreDelta} pts
                  </span>
                </div>

                <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-5">
                    <TickGauge
                      label="Baseline"
                      value={result.baselineScore}
                      statusText="Current"
                      statusType="moderate"
                      percentage={result.baselineScore}
                      size={118}
                    />
                    <span className="text-slate-300 text-xl">→</span>
                    <TickGauge
                      label="Projected"
                      value={result.projectedScore}
                      statusText="Target"
                      statusType="optimal"
                      percentage={result.projectedScore}
                      size={118}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 flex-1 w-full">
                    <div className="p-3.5 rounded-2xl bg-[#f8f9fb] border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">CO₂e Reduction</span>
                      <span className="text-lg font-semibold text-slate-900">-{result.carbonReductionPct}%</span>
                      <span className="text-[10px] text-slate-400 block">{result.carbonSavedKg} kg/day</span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#f8f9fb] border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">Waste Diverted</span>
                      <span className="text-lg font-semibold text-slate-900">+{(result.wasteDivertedAdditionalKg / 1000).toFixed(1)}t</span>
                      <span className="text-[10px] text-slate-400 block">per month</span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#f8f9fb] border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">Noise Drop</span>
                      <span className="text-lg font-semibold text-slate-900">-{result.noiseReductionDb} dB</span>
                      <span className="text-[10px] text-slate-400 block">corridors</span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#f8f9fb] border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">PM2.5 Drop</span>
                      <span className="text-lg font-semibold text-slate-900">-{result.pm25ReductionPct}%</span>
                      <span className="text-[10px] text-slate-400 block">particulates</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                <h3 className="font-semibold text-sm text-slate-900 pb-3 border-b border-slate-100">
                  Policy Recommendations
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-slate-600">
                  {result.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
