import React from "react";
import { Crown, Medal, Trophy, TrendingUp, TrendingDown, Minus, Sparkles } from "lucide-react";
import { cn } from "../../../../lib/utils";
import { formatNumberSpanish } from "../../../../lib/data-processing";
import { EnrichedTeam } from "./types";
import { useIsMyTeam } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";

export interface ClassificationPodiumCardProps {
  team: EnrichedTeam | undefined;
  position: 1 | 2 | 3;
}

export const ClassificationPodiumCard: React.FC<ClassificationPodiumCardProps> = ({
  team,
  position,
}) => {
  const isMyTeamFn = useIsMyTeam();
  if (!team) return null;

  const isFirst = position === 1;
  const isSecond = position === 2;
  const isThird = position === 3;
  const isMyTeam = isMyTeamFn(team.nombreEquipo, (team as any).jugador);

  return (
    <div
      key={`podium-${position}-${team.nombreEquipo}`}
      className={cn(
        "relative rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden",
        isFirst
          ? "order-1 sm:order-2 bg-linear-to-b from-amber-500/10 via-amber-50/50 to-white border-amber-300 shadow-md p-5 sm:-translate-y-2"
          : isSecond
          ? "order-2 sm:order-1 bg-linear-to-b from-slate-500/10 via-slate-50/50 to-white border-slate-200 shadow-xs p-4 sm:translate-y-1"
          : "order-3 sm:order-3 bg-linear-to-b from-orange-500/10 via-orange-50/50 to-white border-orange-200 shadow-xs p-4 sm:translate-y-2",
        isMyTeam && "ring-2 ring-amber-400/90 border-amber-400"
      )}
    >
      {/* Top badge */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5">
          {isFirst && (
            <span className="flex items-center gap-1 text-xs font-black tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-amber-500 text-white shadow-xs">
              <Crown className="w-3.5 h-3.5" /> 1º Puesto
            </span>
          )}
          {isSecond && (
            <span className="flex items-center gap-1 text-xs font-bold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-slate-400 text-white shadow-xs">
              <Medal className="w-3.5 h-3.5" /> 2º Puesto
            </span>
          )}
          {isThird && (
            <span className="flex items-center gap-1 text-xs font-bold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-orange-500 text-white shadow-xs">
              <Medal className="w-3.5 h-3.5" /> 3º Puesto
            </span>
          )}
        </div>
        <span className="text-[11px] font-mono font-medium text-neutral-500 bg-white/80 px-2 py-0.5 rounded-md border border-neutral-200/60">
          Draft #{team.orden}
        </span>
      </div>

      {/* Team Name */}
      <div className="mb-3">
        <h4
          className={cn(
            "font-extrabold text-neutral-800 tracking-tight flex items-center gap-1.5 min-w-0",
            isFirst ? "text-lg sm:text-xl" : "text-base sm:text-lg"
          )}
          title={team.nombreEquipo}
        >
          {isMyTeam && <MyTeamBadge compact />}
          <span className="truncate">{team.nombreEquipo}</span>
        </h4>
      </div>

      {/* Points & Gap Stats */}
      <div className="space-y-2">
        {/* Total points */}
        <div className="bg-white/90 border border-neutral-200/70 rounded-xl p-3 shadow-2xs">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-600 mb-0.5">
            Puntos Totales
          </div>
          <div className="flex items-baseline justify-between">
            <span
              className={cn(
                "font-mono font-black tabular-nums tracking-tight",
                isFirst
                  ? "text-2xl text-amber-600"
                  : isSecond
                  ? "text-xl text-slate-700"
                  : "text-xl text-orange-600"
              )}
            >
              {formatNumberSpanish(team.puntos)}
            </span>
            <span className="text-xs font-bold text-neutral-500">pts</span>
          </div>
        </div>

        {/* Leader Gap */}
        <div className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs bg-neutral-50 border border-neutral-200/60">
          <span className="text-neutral-500 font-medium">Distancia líder:</span>
          {isFirst ? (
            <span className="font-semibold text-emerald-700 flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded text-[11px] border border-emerald-200">
              <Sparkles className="w-3 h-3 text-emerald-600" /> Líder
            </span>
          ) : (
            <span className="font-mono font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded text-[11px] border border-rose-100">
              -{formatNumberSpanish(team.gapWithLeader)} pts
            </span>
          )}
        </div>

        {/* Victorias and draft change */}
        <div className="flex items-center justify-between text-xs px-1 pt-1 text-neutral-600">
          <span className="flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="font-semibold text-neutral-700">
              {team.victorias} {team.victorias === 1 ? "Victoria" : "Victorias"}
            </span>
          </span>
          <span
            className={cn(
              "font-semibold flex items-center gap-0.5 text-[11px]",
              team.diff > 0
                ? "text-emerald-600"
                : team.diff < 0
                ? "text-rose-600"
                : "text-neutral-400"
            )}
          >
            {team.diff > 0 && <TrendingUp className="w-3 h-3 inline" />}
            {team.diff < 0 && <TrendingDown className="w-3 h-3 inline" />}
            {team.diff === 0 && <Minus className="w-3 h-3 inline" />}
            {team.diff > 0
              ? `+${team.diff}`
              : team.diff < 0
              ? `${team.diff}`
              : "Sin cambio"}
          </span>
        </div>

        {/* Micro Progress Gauge */}
        <div className="pt-2">
          <div className="w-full bg-neutral-100 rounded-full h-1.5 overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                isFirst
                  ? "bg-amber-500"
                  : isSecond
                  ? "bg-slate-400"
                  : "bg-orange-500"
              )}
              style={{
                width: `${Math.max(8, isFirst ? 100 : team.percentageOfLeader)}%`,
              }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-neutral-600 mt-1">
            <span>Rendimiento</span>
            <span className="font-mono font-bold text-neutral-600">
              {isFirst ? "100%" : `${team.percentageOfLeader}%`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
