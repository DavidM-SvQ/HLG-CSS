import React from "react";
import { Trophy, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "../../../../lib/utils";
import { formatNumberSpanish } from "../../../../lib/data-processing";
import { EnrichedTeam, ClassificationTableDensity } from "./types";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";

export interface ClassificationTableProps {
  displayedTeams: EnrichedTeam[];
  tableDensity: ClassificationTableDensity;
}

export const ClassificationTable: React.FC<ClassificationTableProps> = ({
  displayedTeams,
  tableDensity,
}) => {
  const isMyTeamFn = useIsMyTeam();
  if (displayedTeams.length === 0) {
    return (
      <div className="py-12 text-center text-neutral-500 bg-neutral-50/50 rounded-xl border border-dashed border-neutral-200">
        <p className="text-sm font-medium">No se encontraron equipos que coincidan con la búsqueda.</p>
      </div>
    );
  }

  const isCompact = tableDensity === "compact";

  return (
    <div className="bg-white border border-neutral-200/90 rounded-xl sm:rounded-2xl overflow-hidden shadow-2xs divide-y divide-neutral-100">
      {/* Table header (Desktop & Export) */}
      <div className="hidden sm:grid group-[.is-exporting]:!grid grid-cols-12 gap-3 px-4 py-2 text-[10px] sm:text-[11px] font-bold text-neutral-500 uppercase tracking-wider bg-neutral-50/90 border-b border-neutral-200/80">
        <div className="col-span-1 text-center">Pos</div>
        <div className="col-span-4">Equipo</div>
        <div className="col-span-2 text-center">Draft</div>
        <div className="col-span-2 text-center">Victorias</div>
        <div className="col-span-3 text-right">Puntos / Dist. Líder</div>
      </div>

      {/* Rows */}
      {displayedTeams.map((team) => {
        const isTop1 = team.currentPos === 1;
        const isTop2 = team.currentPos === 2;
        const isTop3 = team.currentPos === 3;
        const isMyTeam = isMyTeamFn(team.nombreEquipo, (team as any).jugador);

        return (
          <div
            key={`row-${team.nombreEquipo}`}
            className={cn(
              "group relative transition-colors duration-150",
              isCompact ? "px-3 py-1.5 sm:px-4 sm:py-2" : "px-3.5 py-3 sm:px-4 sm:py-3",
              isMyTeam
                ? MY_TEAM_ROW_CLASS
                : isTop1
                ? "bg-amber-50/30 hover:bg-amber-50/50"
                : isTop2
                ? "bg-slate-50/30 hover:bg-slate-50/50"
                : isTop3
                ? "bg-orange-50/30 hover:bg-orange-50/50"
                : "hover:bg-neutral-50/70"
            )}
          >
            {/* Mobile View */}
            <div className="flex sm:hidden group-[.is-exporting]:!hidden items-center justify-between gap-2.5 w-full">
              {/* Left: Pos + Name + Draft */}
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div
                  className={cn(
                    "w-6 h-6 rounded-md flex items-center justify-center font-bold text-[11px] shrink-0 font-mono border shadow-2xs",
                    isTop1
                      ? "bg-amber-400 text-white border-amber-500"
                      : isTop2
                      ? "bg-slate-400 text-white border-slate-500"
                      : isTop3
                      ? "bg-orange-400 text-white border-orange-500"
                      : "bg-neutral-100 text-neutral-700 border-neutral-200"
                  )}
                >
                  {team.currentPos}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {isMyTeam && <MyTeamBadge compact />}
                    <span className="font-bold text-xs text-neutral-800 truncate" title={team.nombreEquipo}>
                      {team.nombreEquipo}
                    </span>
                    <span className="text-[10px] font-mono text-neutral-400 bg-neutral-100 px-1 py-0.2 rounded border border-neutral-200/50 shrink-0">
                      #{team.orden}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-neutral-500 mt-0.5">
                    <span>{team.victorias} vic</span>
                    <span>•</span>
                    <span
                      className={cn(
                        "font-semibold",
                        team.diff > 0
                          ? "text-emerald-600"
                          : team.diff < 0
                          ? "text-rose-600"
                          : "text-neutral-400"
                      )}
                    >
                      {team.diff > 0 ? `▲+${team.diff}` : team.diff < 0 ? `▼${team.diff}` : "= Draft"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Points + Distance + Micro Gauge */}
              <div className="text-right shrink-0">
                <div className="flex items-center justify-end gap-1.5">
                  {isTop1 ? (
                    <span className="text-[9px] font-bold tracking-wide uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                      Líder
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100">
                      -{formatNumberSpanish(team.gapWithLeader)}
                    </span>
                  )}
                  <span className="font-mono font-black text-xs text-neutral-900 tabular-nums">
                    {formatNumberSpanish(team.puntos)}
                  </span>
                  <span className="text-[10px] font-bold text-neutral-400">pts</span>
                </div>

                {/* Micro gauge */}
                <div className="flex items-center justify-end gap-1 mt-0.5">
                  <div className="w-16 bg-neutral-100 rounded-full h-1 overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        isTop1
                          ? "bg-amber-500"
                          : isTop2
                          ? "bg-slate-400"
                          : isTop3
                          ? "bg-orange-500"
                          : "bg-blue-600"
                      )}
                      style={{
                        width: `${Math.max(4, Math.min(100, isTop1 ? 100 : team.percentageOfLeader))}%`,
                      }}
                    />
                  </div>
                  <span className="text-[9px] font-mono text-neutral-400 w-6 text-right">
                    {isTop1 ? "100%" : `${team.percentageOfLeader}%`}
                  </span>
                </div>
              </div>
            </div>

            {/* Desktop View (Grid 12 cols) */}
            <div className="hidden sm:grid group-[.is-exporting]:!grid grid-cols-12 sm:grid-cols-12 gap-3 items-center">
              {/* Pos & Name */}
              <div className="sm:col-span-5 flex items-center gap-2.5 min-w-0">
                {/* Position Badge */}
                <div
                  className={cn(
                    "rounded-md flex items-center justify-center font-bold shrink-0 border shadow-2xs font-mono",
                    isCompact ? "w-6 h-6 text-[11px]" : "w-7 h-7 text-xs rounded-lg",
                    isTop1
                      ? "bg-amber-400 text-white border-amber-500"
                      : isTop2
                      ? "bg-slate-400 text-white border-slate-500"
                      : isTop3
                      ? "bg-orange-400 text-white border-orange-500"
                      : "bg-neutral-100 text-neutral-700 border-neutral-200"
                  )}
                >
                  {team.currentPos}
                </div>

                {/* Team details */}
                <div className="min-w-0 flex-1 flex items-center gap-1.5">
                  {isMyTeam && <MyTeamBadge compact />}
                  <span className="font-bold text-sm text-neutral-800 truncate" title={team.nombreEquipo}>
                    {team.nombreEquipo}
                  </span>
                  <span className="text-[10px] font-mono text-neutral-400 bg-neutral-100 px-1.5 py-0.2 rounded border border-neutral-200/60 shrink-0">
                    #{team.orden}
                  </span>
                </div>
              </div>

              {/* Draft Evolution (Desktop) */}
              <div className="sm:col-span-2 flex items-center justify-center">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-semibold rounded-md border",
                    isCompact ? "text-[11px] px-1.5 py-0.5" : "text-xs px-2 py-0.5",
                    team.diff > 0
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : team.diff < 0
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-neutral-50 text-neutral-600 border-neutral-200"
                  )}
                >
                  {team.diff > 0 && <TrendingUp className="w-3 h-3 text-emerald-600" />}
                  {team.diff < 0 && <TrendingDown className="w-3 h-3 text-rose-600" />}
                  {team.diff === 0 && <Minus className="w-3 h-3 text-neutral-400" />}
                  {team.diff > 0 ? `+${team.diff}` : team.diff < 0 ? `${team.diff}` : "0"}
                </span>
              </div>

              {/* Victorias (Desktop) */}
              <div className="sm:col-span-2 flex items-center justify-center">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 font-semibold rounded-md",
                    isCompact ? "text-[11px] px-2 py-0.5" : "text-xs px-2.5 py-0.5",
                    team.victorias > 0
                      ? "bg-amber-50 text-amber-800 border border-amber-200/80"
                      : "text-neutral-400"
                  )}
                >
                  <Trophy
                    className={cn(
                      "w-3.5 h-3.5",
                      team.victorias > 0 ? "text-amber-500" : "text-neutral-300"
                    )}
                  />
                  <span>{team.victorias} {team.victorias === 1 ? "Victoria" : "Victorias"}</span>
                </span>
              </div>

              {/* Points & Leader Distance */}
              <div className="sm:col-span-3 flex flex-col items-end justify-center">
                <div className="flex items-center justify-end gap-2.5 w-full">
                  {/* Distance from leader */}
                  {isTop1 ? (
                    <span className="text-[10px] font-bold tracking-wide uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                      Líder
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100 shrink-0">
                      -{formatNumberSpanish(team.gapWithLeader)} pts
                    </span>
                  )}

                  {/* Total Points */}
                  <div className="text-right">
                    <span className="font-mono font-black text-sm text-neutral-900 tabular-nums">
                      {formatNumberSpanish(team.puntos)}
                    </span>
                    <span className="text-xs font-bold text-neutral-400 ml-1">pts</span>
                  </div>
                </div>

                {/* Micro Progress Bar inside column (no extra row needed) */}
                <div className="w-24 sm:w-28 flex items-center gap-1.5 mt-0.5">
                  <div className="flex-1 bg-neutral-100 rounded-full h-1 overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        isTop1
                          ? "bg-amber-500"
                          : isTop2
                          ? "bg-slate-400"
                          : isTop3
                          ? "bg-orange-500"
                          : "bg-blue-600"
                      )}
                      style={{
                        width: `${Math.max(4, Math.min(100, isTop1 ? 100 : team.percentageOfLeader))}%`,
                      }}
                    />
                  </div>
                  <span className="text-[9px] font-mono font-semibold text-neutral-400 shrink-0">
                    {isTop1 ? "100%" : `${team.percentageOfLeader}%`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
