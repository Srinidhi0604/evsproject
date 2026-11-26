import React from 'react';

interface LollipopPoint {
  label: string;
  value: number;
  baseline?: number;
}

interface LollipopChartProps {
  points: LollipopPoint[];
  height?: number;
}

export const LollipopChart: React.FC<LollipopChartProps> = ({ points, height = 84 }) => {
  const safePoints = points.length > 0
    ? points.slice(-16)
    : [
        { label: '01', value: 42, baseline: 35 },
        { label: '02', value: 48, baseline: 38 },
        { label: '03', value: 56, baseline: 40 },
        { label: '04', value: 78, baseline: 44 },
        { label: '05', value: 64, baseline: 42 },
        { label: '06', value: 52, baseline: 39 },
        { label: '07', value: 68, baseline: 48 },
        { label: '08', value: 74, baseline: 52 },
        { label: '09', value: 58, baseline: 45 },
        { label: '10', value: 50, baseline: 41 },
        { label: '11', value: 44, baseline: 55 },
        { label: '12', value: 36, baseline: 62 }
      ];

  const width = 230;
  const padX = 8;
  const padTop = 8;
  const padBottom = 16;
  const plotH = height - padTop - padBottom;
  const plotW = width - padX * 2;

  const maxVal = Math.max(100, ...safePoints.map((p) => Math.max(p.value, p.baseline ?? 0)));

  const coords = safePoints.map((p, idx) => {
    const x = padX + (idx / Math.max(1, safePoints.length - 1)) * plotW;
    const y = padTop + plotH - (p.value / maxVal) * plotH;
    const by = padTop + plotH - ((p.baseline ?? p.value * 0.75) / maxVal) * plotH;
    return { ...p, x, y, by };
  });

  // Smooth spline path for baseline overlay
  const splinePath = coords
    .map((c, idx) => {
      if (idx === 0) return `M ${c.x} ${c.by}`;
      const prev = coords[idx - 1];
      const cx = (prev.x + c.x) / 2;
      return `C ${cx} ${prev.by}, ${cx} ${c.by}, ${c.x} ${c.by}`;
    })
    .join(' ');

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible">
        {/* Baseline smooth blue curve */}
        <path
          d={splinePath}
          fill="none"
          stroke="#93c5fd"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Vertical stems & colored dots */}
        {coords.map((c, i) => {
          const dotColor =
            c.value >= 70 ? '#22c55e' : c.value >= 50 ? '#f59e0b' : '#ef4444';

          return (
            <g key={i}>
              <line
                x1={c.x}
                y1={padTop + plotH}
                x2={c.x}
                y2={c.y}
                stroke="#e2e8f0"
                strokeWidth="1.5"
              />
              <circle cx={c.x} cy={c.y} r="2.6" fill={dotColor} />
            </g>
          );
        })}

        {/* X-axis tick labels (subset) */}
        {coords.map((c, i) => {
          if (safePoints.length > 12 && i % 2 !== 0 && i !== coords.length - 1) return null;
          return (
            <text
              key={`lbl-${i}`}
              x={c.x}
              y={height - 2}
              textAnchor="middle"
              className="fill-slate-400 text-[7px] font-medium"
            >
              {c.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
};
