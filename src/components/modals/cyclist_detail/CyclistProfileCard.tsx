import React from "react";
import { Trophy, ChevronsUp, Minus, ChevronsDown, AlertTriangle } from "lucide-react";
import { cn } from "../../../lib/utils";
import { RankSummary, RankTier } from "./cyclistDetailHelpers";

interface CyclistProfileCardProps {
  ciclista: string;
  meta: Record<string, any>;
  eqText: string;
  roundRank: RankSummary;
  globalRank: RankSummary;
}

function renderRankIcon(tier: RankTier, mutedNeutral?: boolean) {
  switch (tier) {
    case "gold":
      return <Trophy className="w-5 h-5 fill-yellow-500" />;
    case "emerald":
      return <ChevronsUp className="w-5 h-5" />;
    case "neutral":
      return <Minus className={cn("w-5 h-5", mutedNeutral && "text-neutral-400")} />;
    case "orange":
      return <ChevronsDown className="w-5 h-5" />;
    case "red":
      return <AlertTriangle className="w-5 h-5" />;
    default:
      return null;
  }
}

function getRankColor(tier: RankTier, darkerNeutral?: boolean): string {
  switch (tier) {
    case "gold":
      return "text-yellow-500";
    case "emerald":
      return "text-emerald-500";
    case "neutral":
      return darkerNeutral ? "text-neutral-600" : "text-neutral-400";
    case "orange":
      return "text-orange-500";
    case "red":
      return "text-red-500";
    default:
      return "text-neutral-800";
  }
}

export const CyclistProfileCard = React.memo(function CyclistProfileCard({
  ciclista,
  meta,
  eqText,
  roundRank,
  globalRank,
}: CyclistProfileCardProps) {
  const puntosPerRace =
    meta.carrerasDisputadas > 0
      ? ((meta.puntosTotales || 0) / meta.carrerasDisputadas).toFixed(1)
      : "0.0";
  const puntosPerDay =
    meta.diasCompeticion > 0
      ? ((meta.puntosTotales || 0) / meta.diasCompeticion).toFixed(1)
      : "0.0";

  return (
    <div className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-6 p-4 bg-slate-50/70 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-6 sm:gap-8">
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">Ciclista</span>
            <span className="text-base font-black text-slate-900 dark:text-slate-50 tracking-tight">{ciclista}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">País</span>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1" title={meta.paisLetras}>
              {meta.pais} {meta.paisLetras}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">Nacido</span>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{meta.nacido || meta.edad}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">Eq breve</span>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{meta.equipoBreve}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">Equipo</span>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{eqText}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col gap-0.5 text-right">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">Ronda</span>
            <span className="text-sm font-bold bg-amber-50 dark:bg-amber-400/15 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-400/30 text-amber-800 dark:text-amber-300 self-end shadow-2xs">
              {meta.ronda || "No draft"}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 text-right">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">Elección</span>
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 self-end tabular-nums">
              {meta.eleccion || "-"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap p-4 gap-x-10 gap-y-4 bg-white dark:bg-slate-900">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">Puntos Totales</span>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400 tracking-tighter leading-none tabular-nums">
            {meta.puntosTotales || 0}
          </span>
        </div>

        <div className="h-10 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

        <div className="flex flex-wrap gap-8 sm:gap-10">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">Victorias</span>
            <span className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-none tabular-nums">{meta.victorias || 0}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">Carreras</span>
            <span className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-none tabular-nums">{meta.carrerasDisputadas || 0}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider text-nowrap">Días Comp.</span>
            <span className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-none tabular-nums">{meta.diasCompeticion || 0}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider text-nowrap">Ranking Ronda</span>
            <div className="flex items-center gap-1">
              {renderRankIcon(roundRank.tier)}
              <span className={cn("text-lg font-bold leading-none tabular-nums", getRankColor(roundRank.tier))}>
                {roundRank.text}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider text-nowrap">Ranking General</span>
            <div className="flex items-center gap-1">
              {renderRankIcon(globalRank.tier, true)}
              <span className={cn("text-lg font-bold leading-none tabular-nums", getRankColor(globalRank.tier, true))}>
                {globalRank.text}
              </span>
            </div>
          </div>
        </div>

        <div className="h-10 w-px bg-slate-200 dark:bg-slate-800 hidden md:block" />

        <div className="flex gap-10">
          <div className="flex flex-col gap-1" title="Puntos por carrera">
            <span className="text-[10px] border-b border-dashed border-slate-400 dark:border-slate-600 text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider cursor-help">
              P/C
            </span>
            <span className="text-lg font-bold text-slate-700 dark:text-slate-300 leading-none tabular-nums">{puntosPerRace}</span>
          </div>
          <div className="flex flex-col gap-1" title="Puntos por día de competición">
            <span className="text-[10px] border-b border-dashed border-slate-400 dark:border-slate-600 text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider cursor-help">
              P/D
            </span>
            <span className="text-lg font-bold text-slate-700 dark:text-slate-300 leading-none tabular-nums">{puntosPerDay}</span>
          </div>
        </div>
      </div>
    </div>
  );
});
