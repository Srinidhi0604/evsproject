import React from 'react';
import { SustainabilityResult } from '../types';
import { Globe2, BookOpen, CheckCircle } from 'lucide-react';
import { TickGauge } from './TickGauge';

interface SDGViewProps {
  sustainability: SustainabilityResult | null;
}

export const SDGView: React.FC<SDGViewProps> = ({ sustainability }) => {
  const sdgs = sustainability?.sdgs;

  const academicOutcomes = [
    {
      code: 'PO1',
      title: 'Engineering Knowledge',
      description: 'Applied mathematics, multi-domain environmental physics, air dispersion modeling, and acoustic attenuation calculus to Bengaluru urban sustainability.'
    },
    {
      code: 'PO2',
      title: 'Problem Analysis',
      description: 'Systematic quantitative analysis of PM2.5 particulate concentrations, CPCB decibel breaches, BESCOM grid load peaks, and BBMP waste diversion.'
    },
    {
      code: 'PO3',
      title: 'Design/Development of Solutions',
      description: 'Architected an end-to-end IoT ingestion webhook, automated threshold surveillance engine, and dynamic What-If policy optimization simulator.'
    },
    {
      code: 'PO4',
      title: 'Investigation',
      description: 'Investigated diurnal correlations between Bengaluru rush-hour traffic spikes, microclimate inversions, and localized air/noise pollution.'
    },
    {
      code: 'PO5',
      title: 'Modern Tool Usage',
      description: 'Leveraged Node.js SSE telemetry streaming, SQLite WAL time-series indexing, Leaflet GIS spatial mapping, and Open-Meteo / WAQI REST APIs.'
    },
    {
      code: 'PO10',
      title: 'Communication',
      description: 'Engineered an executive decision-maker reporting pipeline with downloadable CSV telemetry and formatted PDF sustainability audits.'
    }
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-[#f4f5f7] border border-slate-200/60 flex items-center justify-center text-slate-800">
          <Globe2 className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            UN Sustainable Development Goals & Curriculum Outcomes
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Agenda 2030 alignment (SDG 11, 12, 13) & Engineering Program Outcomes (PO1–PO5, PO10)
          </p>
        </div>
      </div>

      {/* SDG Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            code: 'SDG 11',
            title: 'Sustainable Cities',
            target: 'Target 11.6: Air quality & municipal waste management in Bengaluru.',
            pct: sdgs?.sdg11.progressPct || 82
          },
          {
            code: 'SDG 12',
            title: 'Responsible Consumption',
            target: 'Target 12.5: Substantially reduce waste through source segregation & reuse.',
            pct: sdgs?.sdg12.progressPct || 78
          },
          {
            code: 'SDG 13',
            title: 'Climate Action',
            target: 'Target 13.2: Integrate solar microgrids & grid decarbonization measures.',
            pct: sdgs?.sdg13.progressPct || 80
          }
        ].map((item) => (
          <div key={item.code} className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col items-center text-center">
            <TickGauge
              label={item.code}
              value={`${item.pct}%`}
              statusText={item.pct >= 75 ? 'On Track' : 'Advancing'}
              statusType={item.pct >= 75 ? 'optimal' : 'moderate'}
              percentage={item.pct}
              size={124}
            />
            <h3 className="font-semibold text-sm text-slate-900 mt-4">{item.title}</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.target}</p>
          </div>
        ))}
      </div>

      {/* Program Outcomes Table */}
      <div className="p-6 rounded-[24px] bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <BookOpen className="w-4 h-4 text-slate-600" />
          <h3 className="font-semibold text-sm text-slate-900">
            Academic Program Outcomes (PO) Attainment Matrix
          </h3>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400 font-medium border-b border-slate-100">
              <tr>
                <th className="py-3 px-3 w-20">Outcome</th>
                <th className="py-3 px-3 w-48">Competency</th>
                <th className="py-3 px-3">Engineering Evidence</th>
                <th className="py-3 px-3 w-24 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {academicOutcomes.map((po) => (
                <tr key={po.code} className="hover:bg-[#f8f9fb]">
                  <td className="py-3 px-3 font-mono font-semibold text-slate-900">{po.code}</td>
                  <td className="py-3 px-3 font-medium text-slate-800">{po.title}</td>
                  <td className="py-3 px-3 text-slate-500 leading-relaxed">{po.description}</td>
                  <td className="py-3 px-3 text-right">
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                      <CheckCircle className="w-3.5 h-3.5" /> Met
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
