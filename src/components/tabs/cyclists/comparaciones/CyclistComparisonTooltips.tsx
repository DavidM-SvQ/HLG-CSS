import React from "react";

// Custom Tooltip for Monthly Evolution Chart
export const CustomCyclistPointsTooltip = ({ active, payload, nameA, nameB }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-neutral-900 text-white p-3 rounded-xl shadow-lg border border-neutral-700 text-xs space-y-1.5 z-50">
        <p className="font-bold text-neutral-300 border-b border-neutral-800 pb-1">{data.monthFull}</p>
        <div className="flex items-center justify-between gap-4 text-orange-400 font-medium">
          <span>🟠 {nameA}:</span>
          <span className="font-bold">
            {data.ptsA.toLocaleString()} pts <span className="text-[10px] opacity-75">(Acum: {data.cumA.toLocaleString()})</span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-purple-400 font-medium">
          <span>🟣 {nameB}:</span>
          <span className="font-bold">
            {data.ptsB.toLocaleString()} pts <span className="text-[10px] opacity-75">(Acum: {data.cumB.toLocaleString()})</span>
          </span>
        </div>
        <div className="pt-1 text-[10px] text-neutral-400 border-t border-neutral-800 font-mono">
          {data.ptsA > data.ptsB
            ? `+${(data.ptsA - data.ptsB).toLocaleString()} pts en el mes para ${nameA}`
            : data.ptsB > data.ptsA
            ? `+${(data.ptsB - data.ptsA).toLocaleString()} pts en el mes para ${nameB}`
            : "Misma puntuación en el mes"}
        </div>
      </div>
    );
  }
  return null;
};

// Custom Tooltip for Multidimensional Radar Chart
export const CustomRadarMetricsTooltip = ({ active, payload, nameA, nameB }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-neutral-900 text-white p-3.5 rounded-xl shadow-xl border border-neutral-700 text-xs space-y-1.5 z-50 min-w-[220px]">
        <p className="font-bold text-neutral-200 border-b border-neutral-800 pb-1">{data.metric}</p>
        <div className="flex items-center justify-between gap-4 text-orange-400 font-medium">
          <span>🟠 {nameA}:</span>
          <span className="font-bold font-mono">
            {data.rawA?.toLocaleString?.() ?? data.rawA} {data.unit || ""} <span className="text-[10px] opacity-70">({data.valA}%)</span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-purple-400 font-medium">
          <span>🟣 {nameB}:</span>
          <span className="font-bold font-mono">
            {data.rawB?.toLocaleString?.() ?? data.rawB} {data.unit || ""} <span className="text-[10px] opacity-70">({data.valB}%)</span>
          </span>
        </div>
      </div>
    );
  }
  return null;
};
