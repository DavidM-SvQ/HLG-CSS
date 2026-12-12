import React, { useMemo } from "react";
import { Zap, Crown } from "lucide-react";
import { StageWinnerSummaryItem } from "../types";

interface InfographicStageWinnersSectionProps {
  stageWinnerSummary: StageWinnerSummaryItem[];
  getTeamLabel: (t: any) => string;
}

export const InfographicStageWinnersSection = React.memo(function InfographicStageWinnersSection({
  stageWinnerSummary,
  getTeamLabel,
}: InfographicStageWinnersSectionProps) {
  const sortedStageWins = useMemo(() => {
    const stageWinsByTeamMap: Record<
      string,
      { teamObj: any; label: string; count: number; wins: string[] }
    > = {};

    stageWinnerSummary.forEach((s) => {
      if (s.winnerTeamObj) {
        const label = getTeamLabel(s.winnerTeamObj);
        if (!stageWinsByTeamMap[label]) {
          stageWinsByTeamMap[label] = { teamObj: s.winnerTeamObj, label, count: 0, wins: [] };
        }
        stageWinsByTeamMap[label].count += 1;
        stageWinsByTeamMap[label].wins.push(s.colName);
      }
    });

    return Object.values(stageWinsByTeamMap).sort((a, b) => b.count - a.count);
  }, [stageWinnerSummary, getTeamLabel]);

  if (stageWinnerSummary.length === 0) return null;

  const maxWins = sortedStageWins[0]?.count || 1;

  return (
    <div className="bg-slate-900/20 border border-slate-800/40 rounded-2xl p-4">
      <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
        <Zap className="w-4 h-4 text-yellow-500" />
        Ganadores de etapas e hitos
      </h3>

      <div className="space-y-1.5 mb-6">
        {sortedStageWins.map((item, idx) => {
          const pct = Math.max(10, Math.round((item.count / maxWins) * 100));
          return (
            <div key={idx} className="flex items-center gap-2">
              <span className="text-[9px] font-bold text-slate-300 w-24 truncate" title={item.label}>
                {item.label}
              </span>
              <div className="flex-1 h-3.5 bg-slate-950 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-yellow-600 to-yellow-400 rounded-sm flex items-center px-1"
                  style={{ width: `${pct}%` }}
                >
                  <span className="text-[8px] font-black text-slate-900 leading-none">
                    {item.count}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 border-b border-slate-800/50 pb-1.5 mt-6">
        Desglose por Etapa
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
        {stageWinnerSummary.map((s, i) => (
          <div
            key={i}
            className="flex flex-col justify-between bg-slate-950/40 border border-slate-800/50 rounded-lg p-2 relative overflow-hidden group hover:border-slate-700/50 transition-colors"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-black text-slate-200 pr-1 whitespace-normal break-words">
                {s.colName}
              </span>
              <span className="text-[9px] font-bold text-yellow-500 shrink-0 bg-yellow-500/10 px-1 rounded">
                {s.maxPoints} pts
              </span>
            </div>
            <div className="text-[9px] text-slate-300 font-semibold flex items-center gap-1 mb-1.5 whitespace-normal break-words">
              <Crown className="w-2.5 h-2.5 text-yellow-500/70 shrink-0" />
              <span className="whitespace-normal break-words">{s.winnerTeam}</span>
            </div>
            {s.topCyclistName ? (
              <div className="text-[8px] text-slate-400 flex flex-col gap-0.5 border-t border-slate-800/60 pt-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-300 whitespace-normal break-words" title={s.topCyclistName}>
                    {s.topCyclistName}
                  </span>
                  <span className="font-mono text-[8px] text-slate-500 shrink-0">
                    {s.topCyclistPoints} pts
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-[8px] text-slate-600 italic border-t border-slate-800/60 pt-1.5">
                Sin datos
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
});
