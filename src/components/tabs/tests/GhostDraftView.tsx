import React, { useState, useMemo } from "react";
import { useGhostDraft } from "../../../lib/hooks/useGhostDraft";
import {
  Award,
  ChevronDown,
  Ghost,
  Layers,
  Radar,
  RotateCcw,
  Sparkles,
  Target,
  TrendingDown,
  Users,
} from "lucide-react";
import { cn } from "../../../lib/utils";
import { Button } from "../../ui/button";
import { useUrlState } from "../../../hooks/useUrlState";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover";
import { EmptyState } from "../../ui/EmptyState";
import { MetricKpiCard } from "../../ui/MetricKpiCard";
import { MetricInfoHint } from "../draft/strategy/MetricInfoHint";
import { getVal } from "../../../lib/data-processing";
import { useIsMyTeam } from "../../../lib/stores/useMyTeamStore";
import { GhostDraftClassificationTable } from "../draft/components/GhostDraftClassificationTable";
import { GhostDraftRosterTable } from "../draft/components/GhostDraftRosterTable";

export const GhostDraftView = ({
  files,
  cyclistMetadata,
  playerTeamMap,
  playerOrderMap,
  mode = "puntos",
  season = "2026",
  onSimulateOpportunity,
}: any) => {
  const isMyTeamFn = useIsMyTeam();
  const [includeFreeAgents, setIncludeFreeAgents] = useUrlState<boolean>(
    "ghostIncludeFreeAgents",
    true
  );

  const ghostDataRaw = useGhostDraft(
    files?.elecciones?.data,
    cyclistMetadata,
    playerTeamMap,
    playerOrderMap,
    mode,
    includeFreeAgents
  );

  const [ghostTeamFilter, setGhostTeamFilter] = useUrlState<string[]>(
    "ghostTeamFilter",
    []
  );
  const [isTeamFilterOpen, setIsTeamFilterOpen] = useState(false);

  const uniqueRounds = useMemo(() => {
    if (!files?.elecciones?.data) return [];
    const rnds = new Set<string>();
    files.elecciones.data.forEach((d: any) => {
      const r = getVal(d, "Ronda");
      if (r) rnds.add(String(r));
    });
    return Array.from(rnds).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  }, [files?.elecciones?.data]);

  const maxAvailableRound = useMemo(() => {
    return Math.max(...uniqueRounds.map(Number), 1);
  }, [uniqueRounds]);

  const [currentRoundLimit, setCurrentRoundLimit] = useState<number | null>(
    null
  );
  const effectiveRoundLimit = Math.min(
    currentRoundLimit ?? maxAvailableRound,
    maxAvailableRound
  );

  const ghostData = useMemo(() => {
    if (!ghostDataRaw) return [];

    return ghostDataRaw
      .map((team: any) => {
        const filteredRoster = team.ghostRoster.filter((r: any) => {
          return Number(r.round) <= effectiveRoundLimit;
        });

        const actualTeamPoints = filteredRoster.reduce(
          (sum: number, r: any) => sum + r.originalPoints,
          0
        );
        const ghostPoints = filteredRoster.reduce(
          (sum: number, r: any) => sum + r.ghostPoints,
          0
        );
        const efficiency =
          ghostPoints > 0 ? (actualTeamPoints / ghostPoints) * 100 : 100;

        return {
          ...team,
          ghostRoster: filteredRoster,
          actualTeamPoints,
          ghostPoints,
          diff: ghostPoints - actualTeamPoints,
          efficiency,
        };
      })
      .filter((team: any) => {
        if (team.ghostRoster.length === 0) return false;
        const tName = team.teamName.replace(/ \[.*\]$/, "").trim();
        if (
          ghostTeamFilter.length > 0 &&
          !ghostTeamFilter.includes(team.jugador) &&
          !ghostTeamFilter.includes(tName)
        )
          return false;
        return true;
      })
      .sort((a: any, b: any) => b.diff - a.diff);
  }, [ghostDataRaw, effectiveRoundLimit, ghostTeamFilter]);

  const uniqueTeams = useMemo(() => {
    if (!files?.elecciones?.data) return [];
    const ts = new Set<string>();
    files.elecciones.data.forEach((d: any) => {
      const j = getVal(d, "Jugador") || getVal(d, "Nombre_TG");
      if (j && playerTeamMap[j]) ts.add(String(playerTeamMap[j]));
      else if (j) ts.add(String(j));
    });
    return Array.from(ts).sort((a, b) => a.localeCompare(b));
  }, [files?.elecciones?.data, playerTeamMap]);

  const classificationData = useMemo(() => {
    if (!ghostData) return [];

    const actualSorted = [...ghostData].sort(
      (a: any, b: any) =>
        b.actualTeamPoints - a.actualTeamPoints ||
        a.teamName.localeCompare(b.teamName)
    );
    const actualRanks = new Map<string, number>();
    actualSorted.forEach((team, index) => {
      actualRanks.set(team.jugador, index + 1);
    });

    const ghostSorted = [...ghostData].sort(
      (a: any, b: any) =>
        b.ghostPoints - a.ghostPoints || a.teamName.localeCompare(b.teamName)
    );

    return ghostSorted.map((team, index) => {
      const ghostR = index + 1;
      const actualR = actualRanks.get(team.jugador) || 0;
      const cleanTeamName = team.teamName.replace(/ \[.*\]$/, "").trim();
      const orderDraft = team.teamName.match(/\[#([^\]]+)\]/)?.[1] || "?";
      return {
        ...team,
        cleanTeamName,
        orderDraft,
        ghostRank: ghostR,
        actualRank: actualR,
        rankDiff: actualR - ghostR,
      };
    });
  }, [ghostData]);

  const flatRows = useMemo(() => {
    if (!ghostDataRaw) return [];
    const rows: any[] = [];

    ghostDataRaw.forEach((team: any) => {
      const tName = team.teamName.replace(/ \[.*\]$/, "").trim();
      if (
        ghostTeamFilter.length > 0 &&
        !ghostTeamFilter.includes(team.jugador) &&
        !ghostTeamFilter.includes(tName)
      ) {
        return;
      }

      team.ghostRoster.forEach((r: any) => {
        if (Number(r.round) > effectiveRoundLimit) {
          return;
        }

        rows.push({
          teamName: tName,
          jugador: team.jugador,
          orderDraft: team.teamName.match(/\[#([^\]]+)\]/)?.[1] || "?",
          pickNumber: r.pickNumber,
          round: r.round,
          roundNum: Number(r.round) || 0,
          original: r.original,
          originalPoints: r.originalPoints,
          ghost: r.ghost,
          ghostPoints: r.ghostPoints,
          ghostIsFreeAgent: Boolean(r.ghostIsFreeAgent),
          diff: r.ghostPoints - r.originalPoints,
          grade:
            r.original === r.ghost
              ? "perfect"
              : r.ghostPoints - r.originalPoints <= 500
              ? "acceptable"
              : "missed",
          missedOpportunities: r.missedOpportunities,
        });
      });
    });

    return rows.sort((a, b) => a.pickNumber - b.pickNumber);
  }, [ghostDataRaw, ghostTeamFilter, effectiveRoundLimit]);

  const kpis = useMemo(() => {
    if (!classificationData.length) {
      return {
        mostEfficient: null as any,
        mostMissed: null as any,
        totalDiff: 0,
        totalGhostPoints: 0,
        totalActualPoints: 0,
        avgDiffPerPick: 0,
        perfectCount: 0,
        acceptableCount: 0,
        missedCount: 0,
        perfectPct: 0,
      };
    }

    const byEfficiency = [...classificationData].sort(
      (a, b) => b.efficiency - a.efficiency || a.diff - b.diff
    );
    const byMissed = [...classificationData].sort(
      (a, b) => b.diff - a.diff || a.efficiency - b.efficiency
    );

    let totalDiff = 0;
    let totalGhostPoints = 0;
    let totalActualPoints = 0;
    let perfectCount = 0;
    let acceptableCount = 0;
    let missedCount = 0;

    flatRows.forEach((row) => {
      totalDiff += row.diff;
      totalGhostPoints += row.ghostPoints;
      totalActualPoints += row.originalPoints;
      if (row.grade === "perfect") perfectCount++;
      else if (row.grade === "acceptable") acceptableCount++;
      else missedCount++;
    });

    const pickCount = flatRows.length;
    return {
      mostEfficient: byEfficiency[0] || null,
      mostMissed: byMissed[0] || null,
      totalDiff,
      totalGhostPoints,
      totalActualPoints,
      avgDiffPerPick: pickCount > 0 ? Math.round(totalDiff / pickCount) : 0,
      perfectCount,
      acceptableCount,
      missedCount,
      perfectPct:
        pickCount > 0 ? Math.round((perfectCount / pickCount) * 1000) / 10 : 0,
    };
  }, [classificationData, flatRows]);

  if (!ghostDataRaw || ghostDataRaw.length === 0) {
    return (
      <EmptyState
        icon={Ghost}
        title="No hay datos suficientes"
        description="No hay selecciones válidas para procesar el motor del Draft Fantasma."
      />
    );
  }

  const isRoundsMode = mode === "rondas";
  const hasActiveFilters =
    ghostTeamFilter.length > 0 || effectiveRoundLimit < maxAvailableRound;

  const title = isRoundsMode
    ? "Draft Fantasma por Rondas"
    : "Draft Fantasma por Puntos";
  const hintDescription = isRoundsMode
    ? "Asigna a cada turno el mejor ciclista disponible que fue elegido en esa misma ronda o anteriores (y Agentes Libres si el filtro está activo). Permite evaluar cuánto valor dejó cada mánager dentro del techo real de cada ronda."
    : "Reemplaza cada elección del Draft por el ciclista con más puntos de la temporada que seguía disponible en ese orden exacto de selección. Pulsa «¿Qué si...?» en cualquier mala elección para enviarla al Simulador.";
  const subtitle = isRoundsMode
    ? "Compara cada elección real con el máximo rendimiento posible disponible en su ronda o rondas anteriores."
    : "Compara cada elección real con el mejor corredor disponible en el mercado en ese turno exacto del Draft.";

  return (
    <div className="space-y-6">
      {/* Top Control Bar — unified with WhatIfSimulatorPanel & FreeAgentsRadarPanel */}
      <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300">
                {isRoundsMode ? (
                  <Layers className="w-4 h-4" />
                ) : (
                  <Ghost className="w-4 h-4" />
                )}
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {title}
              </h3>
              <MetricInfoHint description={hintDescription} />
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Free Agents Segmented Toggle */}
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-slate-100/80 dark:bg-[#15181e] p-0.5">
              <button
                type="button"
                onClick={() => setIncludeFreeAgents(true)}
                className={cn(
                  "px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5",
                  includeFreeAgents
                    ? "bg-white dark:bg-[#262c38] text-slate-900 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
                title="Incluye ciclistas No draft (Agentes Libres) entre las opciones fantasma"
              >
                <Radar className="w-3.5 h-3.5" />
                Con Agentes Libres
              </button>
              <button
                type="button"
                onClick={() => setIncludeFreeAgents(false)}
                className={cn(
                  "px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                  !includeFreeAgents
                    ? "bg-white dark:bg-[#262c38] text-slate-900 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
                title="Solo considera ciclistas que fueron elegidos por algún equipo en el Draft"
              >
                Solo drafteados
              </button>
            </div>

            {/* Team Filter Popover */}
            <Popover open={isTeamFilterOpen} onOpenChange={setIsTeamFilterOpen}>
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    className={cn(
                      "h-9 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-2",
                      ghostTeamFilter.length > 0
                        ? "border-amber-300 dark:border-amber-400/40 bg-amber-50 dark:bg-amber-400/10 text-amber-900 dark:text-amber-200"
                        : "border-slate-200 dark:border-[#2f3644] bg-slate-50 dark:bg-[#15181e] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600"
                    )}
                  >
                    <Users className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <span>
                      {ghostTeamFilter.length === 0
                        ? "Todos los equipos"
                        : `${ghostTeamFilter.length} equipo${
                            ghostTeamFilter.length === 1 ? "" : "s"
                          }`}
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-3.5 h-3.5 opacity-60 transition-transform",
                        isTeamFilterOpen && "rotate-180"
                      )}
                    />
                  </button>
                }
              />
              <PopoverContent className="w-60 p-0 rounded-xl shadow-xl z-50 py-2 bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644]">
                <div className="px-3 py-1.5 flex justify-between items-center border-b border-slate-100 dark:border-[#262c38] mb-1">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Filtrar Equipos
                  </span>
                  {ghostTeamFilter.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setGhostTeamFilter([])}
                      className="text-[11px] text-amber-700 dark:text-amber-400 font-bold h-6 px-2"
                    >
                      Limpiar
                    </Button>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto px-1">
                  {uniqueTeams.map((t) => {
                    const isMine = isMyTeamFn(t);
                    return (
                      <label
                        key={t}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-[#262c38] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 dark:border-slate-600 accent-amber-500"
                          checked={ghostTeamFilter.includes(t)}
                          onChange={() => {
                            setGhostTeamFilter(
                              ghostTeamFilter.includes(t)
                                ? ghostTeamFilter.filter((x) => x !== t)
                                : [...ghostTeamFilter, t]
                            );
                          }}
                        />
                        <span
                          className={cn(
                            "text-xs truncate",
                            isMine
                              ? "font-bold text-amber-700 dark:text-amber-300"
                              : "text-slate-700 dark:text-slate-200"
                          )}
                        >
                          {isMine ? `★ ${t}` : t}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setGhostTeamFilter([]);
                  setCurrentRoundLimit(null);
                }}
                className="h-9 px-3 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar
              </button>
            )}
          </div>
        </div>

        {/* Round Evolution Slider strip */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-3 border-t border-slate-100 dark:border-[#262c38]">
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Evolución del Draft
            </span>
            <span className="px-2 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300 text-xs font-mono font-bold tabular-nums">
              Hasta R{effectiveRoundLimit} / {maxAvailableRound}
            </span>
          </div>
          <div className="flex-1 flex items-center gap-3 bg-slate-50 dark:bg-[#15181e] px-3 py-2 rounded-xl border border-slate-200/80 dark:border-[#2f3644]">
            <span className="text-[11px] font-mono font-bold text-slate-400 dark:text-slate-500">
              R1
            </span>
            <input
              type="range"
              min={1}
              max={maxAvailableRound}
              value={effectiveRoundLimit}
              onChange={(e) => setCurrentRoundLimit(Number(e.target.value))}
              className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500 dark:accent-amber-400 block w-full"
            />
            <span className="text-[11px] font-mono font-bold text-slate-400 dark:text-slate-500">
              R{maxAvailableRound}
            </span>
          </div>
        </div>
      </div>

      {/* KPI Summary Strip — 4 cards matching WhatIfSimulatorPanel & FreeAgentsRadarPanel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          variant="emerald"
          icon={Award}
          title="Mánager Más Eficiente"
          value={kpis.mostEfficient?.cleanTeamName || "—"}
          badge={
            kpis.mostEfficient
              ? `${kpis.mostEfficient.efficiency.toFixed(1)}% ef.`
              : undefined
          }
          subtitle={
            kpis.mostEfficient
              ? `${kpis.mostEfficient.actualTeamPoints.toLocaleString()} / ${kpis.mostEfficient.ghostPoints.toLocaleString()} pts fantasma`
              : "Sin equipos filtrados"
          }
        />

        <MetricKpiCard
          variant="rose"
          icon={TrendingDown}
          title="Mayor Potencial Perdido"
          value={kpis.mostMissed?.cleanTeamName || "—"}
          badge={
            kpis.mostMissed
              ? `+${kpis.mostMissed.diff.toLocaleString()} pts`
              : undefined
          }
          subtitle={
            kpis.mostMissed
              ? `Real: ${kpis.mostMissed.actualTeamPoints.toLocaleString()} → Fantasma: ${kpis.mostMissed.ghostPoints.toLocaleString()}`
              : "Sin equipos filtrados"
          }
        />

        <MetricKpiCard
          variant="amber"
          icon={Sparkles}
          title="Puntos Dejados en Mesa"
          value={`+${kpis.totalDiff.toLocaleString()}`}
          badge={`${kpis.avgDiffPerPick.toLocaleString()} pts/elec.`}
          subtitle={`${flatRows.length} elecciones · Real ${kpis.totalActualPoints.toLocaleString()} vs Fant. ${kpis.totalGhostPoints.toLocaleString()}`}
        />

        <MetricKpiCard
          variant="purple"
          icon={Target}
          title="Aciertos Perfectos 🎯"
          value={`${kpis.perfectCount} / ${flatRows.length}`}
          badge={`${kpis.perfectPct}% precisión`}
          subtitle={`📉 ${kpis.acceptableCount} aceptables · ☠️ ${kpis.missedCount} mejorables`}
        />
      </div>

      {/* 1. Ghost Standings Classification Table */}
      <GhostDraftClassificationTable
        classificationData={classificationData}
        mode={mode}
        season={season}
        effectiveRoundLimit={effectiveRoundLimit}
        maxAvailableRound={maxAvailableRound}
        includeFreeAgents={includeFreeAgents}
      />

      {/* 2. Pick-by-Pick Ghost Draft Audit Table */}
      <GhostDraftRosterTable
        flatRows={flatRows}
        mode={mode}
        season={season}
        effectiveRoundLimit={effectiveRoundLimit}
        includeFreeAgents={includeFreeAgents}
        onSimulateOpportunity={onSimulateOpportunity}
      />
    </div>
  );
};
