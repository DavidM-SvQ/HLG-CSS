import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  Minus,
  RotateCcw,
  Search,
  Sparkles,
  Swords,
  Trophy,
  UserPlus,
  Wand2,
  X,
} from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { MetricKpiCard } from "../../../ui/MetricKpiCard";
import { EmptyState } from "../../../ui/EmptyState";
import { SortableHeader } from "../../../ui/SortableHeader";
import { MetricInfoHint } from "../strategy/MetricInfoHint";
import { MetricExplanationBox } from "../strategy/MetricExplanationBox";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";
import {
  MY_TEAM_ROW_CLASS,
  useIsMyTeam,
  useMyTeamStore,
} from "../../../../lib/stores/useMyTeamStore";
import { cn } from "../../../../lib/utils";
import { getFlagEmoji, normalizeStr } from "../../../../lib/data-processing";
import {
  useTableSort,
  compareNumbers,
  compareStrings,
} from "../../../../hooks/useTableSort";
import {
  computeWhatIfSimulation,
  type WhatIfCandidate,
  type WhatIfDraftPick,
  type WhatIfMode,
  type WhatIfSwap,
  type WhatIfTeamInfo,
} from "../hooks/useFreeAgentsAndWhatIfData";

export interface WhatIfPrefillRequest {
  id: number;
  jugador?: string;
  pickNumber?: number;
  replacementCyclist: string;
}

interface WhatIfSimulatorPanelProps {
  season: string;
  teams: WhatIfTeamInfo[];
  allCandidates: WhatIfCandidate[];
  prefillRequest: WhatIfPrefillRequest | null;
  onConsumePrefill?: () => void;
}

type SimTableSortKey =
  | "simRank"
  | "rankDiff"
  | "equipo"
  | "realRank"
  | "realPoints"
  | "simPoints"
  | "pointsDiff";

const SIM_ASC_KEYS: readonly SimTableSortKey[] = ["simRank", "equipo", "realRank"];

export const WhatIfSimulatorPanel: React.FC<WhatIfSimulatorPanelProps> = ({
  season,
  teams,
  allCandidates,
  prefillRequest,
  onConsumePrefill,
}) => {
  const favoriteTeamName = useMyTeamStore((s) => s.favoriteTeamName);
  const isMyTeamFn = useIsMyTeam();

  const defaultJugador = useMemo(() => {
    if (!teams.length) return "";
    if (favoriteTeamName) {
      const found = teams.find((t) => isMyTeamFn(t.nombreEquipo, t.jugador));
      if (found) return found.jugador;
    }
    return teams[0].jugador;
  }, [teams, favoriteTeamName, isMyTeamFn]);

  const [selectedJugador, setSelectedJugador] = useState<string>(defaultJugador);
  const [simMode, setSimMode] = useState<WhatIfMode>("steal");
  const [swaps, setSwaps] = useState<WhatIfSwap[]>([]);
  const [editingPickNum, setEditingPickNum] = useState<number | null>(null);
  const [candidateSearch, setCandidateSearch] = useState<string>("");
  const [candidatePoolFilter, setCandidatePoolFilter] = useState<
    "all" | "free" | "steal"
  >("all");
  const [isCopyingText, setIsCopyingText] = useState(false);

  const simSort = useTableSort<SimTableSortKey>("simRank", "asc", SIM_ASC_KEYS);

  // Ensure selectedJugador stays valid when teams or season changes
  useEffect(() => {
    if (!teams.length) return;
    if (!selectedJugador || !teams.some((t) => t.jugador === selectedJugador)) {
      setSelectedJugador(defaultJugador);
      setSwaps([]);
      setEditingPickNum(null);
    }
  }, [teams, selectedJugador, defaultJugador]);

  const candidateByName = useMemo(() => {
    const map = new Map<string, WhatIfCandidate>();
    allCandidates.forEach((c) => map.set(c.name, c));
    return map;
  }, [allCandidates]);

  // Handle prefill requests coming from Ghost Draft drawer or Free Agents Radar
  useEffect(() => {
    if (!prefillRequest || !teams.length) return;

    const targetTeam =
      (prefillRequest.jugador &&
        teams.find((t) => t.jugador === prefillRequest.jugador)) ||
      teams.find((t) => t.jugador === selectedJugador) ||
      teams.find((t) => isMyTeamFn(t.nombreEquipo, t.jugador)) ||
      teams[0];

    if (!targetTeam) return;

    const candidate = candidateByName.get(prefillRequest.replacementCyclist);
    if (!candidate) {
      onConsumePrefill?.();
      return;
    }

    const switchingTeam = targetTeam.jugador !== selectedJugador;
    if (switchingTeam) {
      setSelectedJugador(targetTeam.jugador);
    }

    // Determine which pick to swap
    let targetPick: WhatIfDraftPick | undefined;
    if (prefillRequest.pickNumber !== undefined) {
      targetPick = targetTeam.picks.find(
        (p) => p.pickNumber === prefillRequest.pickNumber
      );
    }

    if (!targetPick) {
      // Pick the lowest-scoring pick where this candidate was legally available
      const legalPicks = targetTeam.picks
        .filter(
          (p) =>
            p.ciclista !== candidate.name &&
            (candidate.isFreeAgent ||
              (candidate.draftedAtPick !== null &&
                candidate.draftedAtPick > p.pickNumber))
        )
        .sort((a, b) => a.points - b.points || b.pickNumber - a.pickNumber);
      targetPick = legalPicks[0];
    }

    if (!targetPick) {
      toast.info(
        `${candidate.name} no estaba disponible en ningún turno de ${targetTeam.nombreEquipo}.`
      );
      onConsumePrefill?.();
      return;
    }

    const newSwap: WhatIfSwap = {
      pickNumber: targetPick.pickNumber,
      round: targetPick.round,
      originalCyclist: targetPick.ciclista,
      originalPoints: targetPick.points,
      replacementCyclist: candidate.name,
      replacementPoints: candidate.points,
      isFreeAgent: candidate.isFreeAgent,
      stolenFromJugador: candidate.draftedByJugador,
      stolenFromTeam: candidate.draftedByTeam,
    };

    setSwaps((prev) => {
      const base = switchingTeam ? [] : prev;
      const withoutDup = base.filter(
        (s) =>
          s.pickNumber !== newSwap.pickNumber &&
          s.replacementCyclist !== newSwap.replacementCyclist
      );
      return [...withoutDup, newSwap].sort((a, b) => a.pickNumber - b.pickNumber);
    });
    setEditingPickNum(null);

    const diff = newSwap.replacementPoints - newSwap.originalPoints;
    toast.success(
      `Simulación aplicada en R${newSwap.round}: ${newSwap.originalCyclist} → ${newSwap.replacementCyclist} (${diff >= 0 ? "+" : ""}${diff} pts)`
    );
    onConsumePrefill?.();
  }, [prefillRequest, teams, selectedJugador, candidateByName, isMyTeamFn, onConsumePrefill]);

  const currentTeam = useMemo(
    () => teams.find((t) => t.jugador === selectedJugador) || teams[0] || null,
    [teams, selectedJugador]
  );

  const swapsByPick = useMemo(() => {
    const map = new Map<number, WhatIfSwap>();
    swaps.forEach((s) => map.set(s.pickNumber, s));
    return map;
  }, [swaps]);

  const activePick: WhatIfDraftPick | null = useMemo(() => {
    if (!currentTeam || editingPickNum === null) return null;
    return currentTeam.picks.find((p) => p.pickNumber === editingPickNum) || null;
  }, [currentTeam, editingPickNum]);

  const usedReplacements = useMemo(
    () => new Set(swaps.map((s) => s.replacementCyclist)),
    [swaps]
  );

  const ownRosterSet = useMemo(() => {
    const set = new Set<string>();
    currentTeam?.picks.forEach((p) => set.add(p.ciclista));
    return set;
  }, [currentTeam]);

  const availableCandidatesForActivePick = useMemo(() => {
    if (!activePick) return [];
    return allCandidates.filter((c) => {
      if (ownRosterSet.has(c.name)) return false;
      if (usedReplacements.has(c.name)) return false;
      if (c.isFreeAgent) return true;
      return c.draftedAtPick !== null && c.draftedAtPick > activePick.pickNumber;
    });
  }, [activePick, allCandidates, ownRosterSet, usedReplacements]);

  const filteredCandidates = useMemo(() => {
    const q = normalizeStr(candidateSearch);
    return availableCandidatesForActivePick
      .filter((c) => {
        if (candidatePoolFilter === "free" && !c.isFreeAgent) return false;
        if (candidatePoolFilter === "steal" && c.isFreeAgent) return false;
        if (q) {
          const hay = normalizeStr(
            `${c.name} ${c.equipoBreve} ${c.draftedByTeam || "libre no draft"}`
          );
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice(0, 60);
  }, [availableCandidatesForActivePick, candidatePoolFilter, candidateSearch]);

  const quickSuggestions = useMemo(() => {
    if (!activePick || availableCandidatesForActivePick.length === 0) {
      return { bestOverall: null, bestFreeAgent: null, bestSteal: null };
    }
    const bestOverall = availableCandidatesForActivePick[0] || null;
    const bestFreeAgent =
      availableCandidatesForActivePick.find((c) => c.isFreeAgent) || null;
    const bestSteal =
      availableCandidatesForActivePick.find((c) => !c.isFreeAgent) || null;
    return { bestOverall, bestFreeAgent, bestSteal };
  }, [activePick, availableCandidatesForActivePick]);

  const simulatedTable = useMemo(() => {
    if (!currentTeam) return [];
    return computeWhatIfSimulation(teams, currentTeam.jugador, swaps, simMode);
  }, [teams, currentTeam, swaps, simMode]);

  const sortedSimulatedTable = useMemo(() => {
    const dir = simSort.sortDir === "asc" ? 1 : -1;
    return [...simulatedTable].sort((a, b) => {
      let cmp = 0;
      switch (simSort.sortKey) {
        case "simRank":
          cmp = compareNumbers(a.simRank, b.simRank);
          break;
        case "rankDiff":
          cmp = compareNumbers(a.rankDiff, b.rankDiff);
          break;
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "realRank":
          cmp = compareNumbers(a.realRank, b.realRank);
          break;
        case "realPoints":
          cmp = compareNumbers(a.realPoints, b.realPoints);
          break;
        case "simPoints":
          cmp = compareNumbers(a.simPoints, b.simPoints);
          break;
        case "pointsDiff":
          cmp = compareNumbers(a.pointsDiff, b.pointsDiff);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(a.simRank, b.simRank);
    });
  }, [simulatedTable, simSort.sortKey, simSort.sortDir]);

  const selectedSimRow = useMemo(
    () => simulatedTable.find((r) => r.isSelectedTeam) || null,
    [simulatedTable]
  );

  const handleApplySwap = (pick: WhatIfDraftPick, candidate: WhatIfCandidate) => {
    const newSwap: WhatIfSwap = {
      pickNumber: pick.pickNumber,
      round: pick.round,
      originalCyclist: pick.ciclista,
      originalPoints: pick.points,
      replacementCyclist: candidate.name,
      replacementPoints: candidate.points,
      isFreeAgent: candidate.isFreeAgent,
      stolenFromJugador: candidate.draftedByJugador,
      stolenFromTeam: candidate.draftedByTeam,
    };

    setSwaps((prev) => [
      ...prev.filter((s) => s.pickNumber !== pick.pickNumber),
      newSwap,
    ].sort((a, b) => a.pickNumber - b.pickNumber));
    setEditingPickNum(null);
    setCandidateSearch("");
  };

  const handleRemoveSwap = (pickNumber: number) => {
    setSwaps((prev) => prev.filter((s) => s.pickNumber !== pickNumber));
  };

  const handleTeamChange = (newJugador: string) => {
    setSelectedJugador(newJugador);
    setSwaps([]);
    setEditingPickNum(null);
    setCandidateSearch("");
  };

  const handleCopyText = async () => {
    if (!currentTeam || !selectedSimRow) return;
    try {
      setIsCopyingText(true);
      const swapLines =
        swaps.length > 0
          ? swaps.map((s) => {
              const delta = s.replacementPoints - s.originalPoints;
              const tag = s.isFreeAgent
                ? "Agente Libre"
                : `Robo a ${s.stolenFromTeam}`;
              return `  • R${s.round} (#${s.pickNumber}): ${s.originalCyclist} (${s.originalPoints}) → ${s.replacementCyclist} (${s.replacementPoints}) [${delta >= 0 ? "+" : ""}${delta} pts · ${tag}]`;
            })
          : ["  • Sin cambios aplicados"];

      const tableLines = simulatedTable.map(
        (r) =>
          `${r.simRank}. ${r.nombreEquipo}: ${r.simPoints.toLocaleString()} pts${
            r.pointsDiff !== 0
              ? ` (${r.pointsDiff > 0 ? "+" : ""}${r.pointsDiff})`
              : ""
          }${
            r.rankDiff > 0
              ? ` [↑${r.rankDiff}]`
              : r.rankDiff < 0
              ? ` [↓${Math.abs(r.rankDiff)}]`
              : ""
          }`
      );

      const text = [
        `🔮 SIMULADOR "¿Y SI...?" — ${currentTeam.nombreEquipo} (Temporada ${season})`,
        `Modo: ${simMode === "steal" ? "Efecto Robo (resta al rival)" : "Aislado (solo mi equipo)"}`,
        `Impacto: #${selectedSimRow.realRank} → #${selectedSimRow.simRank} (${selectedSimRow.realPoints.toLocaleString()} → ${selectedSimRow.simPoints.toLocaleString()} pts, ${selectedSimRow.pointsDiff >= 0 ? "+" : ""}${selectedSimRow.pointsDiff})`,
        "",
        "Cambios simulados:",
        ...swapLines,
        "",
        "Clasificación General Simulada:",
        ...tableLines,
      ].join("\n");

      await navigator.clipboard.writeText(text);
      toast.success("Simulación copiada al portapapeles");
    } catch {
      toast.error("No se pudo copiar el texto");
    } finally {
      setTimeout(() => setIsCopyingText(false), 1200);
    }
  };

  if (!teams.length || !currentTeam) {
    return (
      <EmptyState
        icon={Wand2}
        title="Sin datos del Draft"
        description="Carga las elecciones y resultados de la temporada para simular cambios en el Draft."
      />
    );
  }

  const totalDeltaPts = selectedSimRow?.pointsDiff ?? 0;
  const totalRankDiff = selectedSimRow?.rankDiff ?? 0;

  return (
    <div className="space-y-6">
      {/* Top Control Bar */}
      <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300">
                <Wand2 className="w-4 h-4" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Simulador "¿Y si...?" del Draft
              </h3>
              <MetricInfoHint description="Sustituye uno o varios ciclistas que eligió un equipo por cualquier corredor que siguiera libre en ese turno (otros drafteados posteriormente o Agentes Libres No draft) y comprueba al instante cómo cambiaría la Clasificación General." />
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Prueba qué posición tendría cualquier mánager si hubiese elegido distinto en una o varias rondas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Team Selector */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="whatif-team-select"
                className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Equipo
              </label>
              <select
                id="whatif-team-select"
                value={currentTeam.jugador}
                onChange={(e) => handleTeamChange(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-slate-50 dark:bg-[#15181e] px-3 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
              >
                {teams.map((t) => {
                  const isMine = isMyTeamFn(t.nombreEquipo, t.jugador);
                  return (
                    <option key={t.jugador} value={t.jugador}>
                      {isMine ? `★ ${t.nombreEquipo}` : t.nombreEquipo} (#{t.realRank} · {t.realPoints.toLocaleString()} pts)
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Mode Toggle */}
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-slate-100/80 dark:bg-[#15181e] p-0.5">
              <button
                type="button"
                onClick={() => setSimMode("steal")}
                className={cn(
                  "px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5",
                  simMode === "steal"
                    ? "bg-white dark:bg-[#262c38] text-slate-900 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
                title="Si eliges un ciclista que drafteó un rival más tarde, ese rival pierde esos puntos"
              >
                <Swords className="w-3.5 h-3.5" />
                Efecto Robo
              </button>
              <button
                type="button"
                onClick={() => setSimMode("isolated")}
                className={cn(
                  "px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                  simMode === "isolated"
                    ? "bg-white dark:bg-[#262c38] text-slate-900 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
                title="Solo cambia la puntuación del equipo seleccionado sin modificar la de los rivales"
              >
                Aislado
              </button>
            </div>

            {swaps.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSwaps([]);
                  setEditingPickNum(null);
                }}
                className="h-9 px-3 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar ({swaps.length})
              </button>
            )}
          </div>
        </div>

        {/* Active swaps summary strip */}
        {swaps.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-[#262c38]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1">
              Cambios activos:
            </span>
            {swaps.map((s) => {
              const delta = s.replacementPoints - s.originalPoints;
              return (
                <div
                  key={s.pickNumber}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-400/10 border border-amber-300/80 dark:border-amber-400/35 text-xs"
                >
                  <span className="font-mono font-bold text-amber-800 dark:text-amber-300">
                    R{s.round}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 line-through">
                    {s.originalCyclist}
                  </span>
                  <ArrowRight className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {s.replacementCyclist}
                  </span>
                  <span
                    className={cn(
                      "font-mono font-bold",
                      delta >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    )}
                  >
                    ({delta >= 0 ? "+" : ""}
                    {delta})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSwap(s.pickNumber)}
                    className="ml-0.5 p-0.5 rounded hover:bg-amber-200/70 dark:hover:bg-amber-400/20 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                    title="Deshacer cambio"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* KPI Impact Row */}
      {selectedSimRow && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricKpiCard
            variant={totalRankDiff > 0 ? "emerald" : totalRankDiff < 0 ? "rose" : "blue"}
            icon={Trophy}
            title="Posición Simulada"
            value={`#${selectedSimRow.simRank}`}
            badge={
              totalRankDiff > 0
                ? `↑ +${totalRankDiff} pos`
                : totalRankDiff < 0
                ? `↓ ${totalRankDiff} pos`
                : "Sin cambio"
            }
            subtitle={`Posición real actual: #${selectedSimRow.realRank} de ${teams.length}`}
          />
          <MetricKpiCard
            variant="amber"
            icon={Sparkles}
            title="Puntos Simulados"
            value={selectedSimRow.simPoints.toLocaleString()}
            unit="pts"
            badge={
              totalDeltaPts !== 0
                ? `${totalDeltaPts > 0 ? "+" : ""}${totalDeltaPts.toLocaleString()} pts`
                : "0 pts"
            }
            subtitle={`Puntuación real actual: ${selectedSimRow.realPoints.toLocaleString()} pts`}
          />
          <MetricKpiCard
            variant="blue"
            icon={Swords}
            title="Distancia al Líder"
            value={
              selectedSimRow.simRank === 1
                ? "Líder"
                : `${selectedSimRow.gapToLeader.toLocaleString()} pts`
            }
            subtitle={
              selectedSimRow.simRank === 1
                ? `Ventaja: +${Math.abs(
                    (simulatedTable[1]?.simPoints ?? selectedSimRow.simPoints) -
                      selectedSimRow.simPoints
                  ).toLocaleString()} pts sobre el 2º`
                : `Líder simulado: ${simulatedTable[0]?.nombreEquipo || "-"}`
            }
          />
          <MetricKpiCard
            variant="purple"
            icon={UserPlus}
            title="Cambios Aplicados"
            value={swaps.length}
            unit={`/ ${currentTeam.picks.length}`}
            subtitle={
              simMode === "steal"
                ? `Efecto robo: ${
                    simulatedTable.filter((r) => r.isAffectedRival).length
                  } rival(es) afectado(s)`
                : "Modo aislado (rivales intactos)"
            }
          />
        </div>
      )}

      {/* Main 2-column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Draft Roster & Candidate Picker */}
        <div className="xl:col-span-5 space-y-4">
          <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl overflow-hidden shadow-xs">
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/70 dark:bg-[#21252f]/70 flex items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  {isMyTeamFn(currentTeam.nombreEquipo, currentTeam.jugador) && (
                    <MyTeamBadge compact />
                  )}
                  <span>Plantilla del Draft · {currentTeam.nombreEquipo}</span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Pulsa <strong>Cambiar</strong> en cualquier ronda para sustituir tu elección por un corredor disponible en ese turno.
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-[#262c38] max-h-[680px] overflow-y-auto">
              {currentTeam.picks.map((pick) => {
                const activeSwap = swapsByPick.get(pick.pickNumber);
                const isEditing = editingPickNum === pick.pickNumber;
                const delta = activeSwap
                  ? activeSwap.replacementPoints - activeSwap.originalPoints
                  : 0;

                return (
                  <div
                    key={pick.pickNumber}
                    className={cn(
                      "px-4 py-2.5 transition-colors",
                      activeSwap
                        ? "bg-amber-50/80 dark:bg-amber-400/10"
                        : isEditing
                        ? "bg-sky-50/70 dark:bg-sky-500/10"
                        : "hover:bg-slate-50/80 dark:hover:bg-[#21252f]/50"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex flex-col items-center justify-center w-10 py-1 rounded-lg bg-slate-100 dark:bg-[#262c38] shrink-0">
                          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200 leading-none">
                            R{pick.round}
                          </span>
                          <span className="text-[9px] font-mono text-slate-400 mt-0.5 leading-none">
                            #{pick.pickNumber}
                          </span>
                        </div>
                        <div className="min-w-0">
                          {activeSwap ? (
                            <>
                              <div className="flex items-center gap-1.5 text-xs text-slate-400 line-through truncate">
                                {pick.ciclista} ({pick.points} pts)
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {activeSwap.replacementCyclist}
                                </span>
                                <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300">
                                  {activeSwap.replacementPoints} pts
                                </span>
                                <span
                                  className={cn(
                                    "text-[10px] font-mono font-bold px-1.5 py-0.5 rounded",
                                    delta >= 0
                                      ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                                      : "bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300"
                                  )}
                                >
                                  {delta >= 0 ? "+" : ""}
                                  {delta}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {activeSwap.isFreeAgent
                                  ? "Agente Libre (No draft)"
                                  : `Drafteado después por ${activeSwap.stolenFromTeam}`}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="flex items-center gap-1.5 min-w-0">
                                {pick.pais && (
                                  <span className="text-xs shrink-0">
                                    {getFlagEmoji(pick.pais)}
                                  </span>
                                )}
                                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {pick.ciclista}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                {pick.points} pts
                                {pick.equipoBreve ? ` · ${pick.equipoBreve}` : ""}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {activeSwap && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSwap(pick.pickNumber)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                            title="Deshacer cambio"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingPickNum(null);
                            } else {
                              setEditingPickNum(pick.pickNumber);
                              setCandidateSearch("");
                            }
                          }}
                          className={cn(
                            "px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                            isEditing
                              ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                              : "bg-slate-100 dark:bg-[#262c38] text-slate-700 dark:text-slate-200 hover:bg-amber-100 dark:hover:bg-amber-400/20 hover:text-amber-900 dark:hover:text-amber-200"
                          )}
                        >
                          {isEditing ? "Cerrar" : activeSwap ? "Otro" : "Cambiar"}
                        </button>
                      </div>
                    </div>

                    {/* Inline Candidate Picker for this Pick */}
                    {isEditing && activePick && (
                      <div className="mt-3 pt-3 border-t border-sky-200/80 dark:border-sky-500/25 space-y-2.5">
                        {/* Quick Suggestions */}
                        <div className="flex flex-wrap gap-1.5">
                          {quickSuggestions.bestOverall && (
                            <button
                              type="button"
                              onClick={() =>
                                handleApplySwap(activePick, quickSuggestions.bestOverall!)
                              }
                              className="px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors cursor-pointer"
                            >
                              Mejor libre: {quickSuggestions.bestOverall.name} (
                              {quickSuggestions.bestOverall.points})
                            </button>
                          )}
                          {quickSuggestions.bestFreeAgent &&
                            quickSuggestions.bestFreeAgent.name !==
                              quickSuggestions.bestOverall?.name && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleApplySwap(
                                    activePick,
                                    quickSuggestions.bestFreeAgent!
                                  )
                                }
                                className="px-2 py-1 rounded-md bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-colors cursor-pointer"
                              >
                                Top No Draft: {quickSuggestions.bestFreeAgent.name} (
                                {quickSuggestions.bestFreeAgent.points})
                              </button>
                            )}
                        </div>

                        {/* Search + Pool Filter */}
                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={candidateSearch}
                              onChange={(e) => setCandidateSearch(e.target.value)}
                              placeholder="Buscar ciclista disponible en este turno..."
                              className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                              autoFocus
                            />
                          </div>
                          <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5 shrink-0">
                            {(
                              [
                                { id: "all", label: "Todos" },
                                { id: "free", label: "No draft" },
                                { id: "steal", label: "Rivales" },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setCandidatePoolFilter(opt.id)}
                                className={cn(
                                  "px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer",
                                  candidatePoolFilter === opt.id
                                    ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                                )}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Candidates List */}
                        <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] divide-y divide-slate-100 dark:divide-[#262c38]">
                          {filteredCandidates.length === 0 ? (
                            <div className="p-4 text-center text-xs text-slate-400">
                              No hay ciclistas disponibles con ese filtro en el pick #{activePick.pickNumber}.
                            </div>
                          ) : (
                            filteredCandidates.map((cand) => {
                              const gain = cand.points - activePick.points;
                              return (
                                <button
                                  key={cand.name}
                                  type="button"
                                  onClick={() => handleApplySwap(activePick, cand)}
                                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-amber-50/70 dark:hover:bg-amber-400/10 transition-colors cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      {cand.pais && (
                                        <span className="text-xs shrink-0">
                                          {getFlagEmoji(cand.pais)}
                                        </span>
                                      )}
                                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                        {cand.name}
                                      </span>
                                      {cand.isFreeAgent ? (
                                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
                                          Libre
                                        </span>
                                      ) : (
                                        <span className="text-[10px] text-slate-400 truncate">
                                          R{cand.draftedAtRound} · {cand.draftedByTeam}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                      {cand.points}
                                    </span>
                                    <span
                                      className={cn(
                                        "text-[11px] font-bold w-14 text-right",
                                        gain > 0
                                          ? "text-emerald-600 dark:text-emerald-400"
                                          : gain < 0
                                          ? "text-rose-600 dark:text-rose-400"
                                          : "text-slate-400"
                                      )}
                                    >
                                      {gain > 0 ? `+${gain}` : gain}
                                    </span>
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT: Simulated General Classification */}
        <div className="xl:col-span-7">
          <ReportCard
            title={`Clasificación General Simulada · ${currentTeam.nombreEquipo}`}
            subtitle={
              swaps.length > 0
                ? `${swaps.length} cambio(s) aplicado(s) · Modo ${
                    simMode === "steal" ? "Efecto Robo" : "Aislado"
                  }`
                : "Selecciona una o varias rondas a la izquierda para ver el impacto real en la tabla."
            }
            icon={<Trophy />}
            filename={`simulador-ysi-${season}`}
            toolbarProps={{
              onCopyText: handleCopyText,
              isTextCopying: isCopyingText,
            }}
            bodyClassName="p-0"
          >
            <MetricExplanationBox
              meaning="Recalcula la Clasificación General oficial sustituyendo los picks elegidos por corredores que seguían libres en ese turno."
              formula="Puntos Simulados = Puntos Reales + Σ (Pts Nuevo − Pts Original). En modo Efecto Robo, si el ciclista elegido pertenecía a un rival que lo drafteó en un turno posterior, ese rival pierde esos puntos."
            />

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <SortableHeader
                      label="Sim"
                      sortKey="simRank"
                      activeSortKey={simSort.sortKey}
                      sortDirection={simSort.sortDir}
                      onSort={(k) => simSort.toggleSort(k as SimTableSortKey)}
                      align="center"
                      meaning="Posición resultante tras aplicar los cambios simulados."
                      formula="Orden descendente por Puntos Simulados."
                      className="py-2.5 pl-4 pr-2 w-12"
                    />
                    <SortableHeader
                      label="+/-"
                      sortKey="rankDiff"
                      activeSortKey={simSort.sortKey}
                      sortDirection={simSort.sortDir}
                      onSort={(k) => simSort.toggleSort(k as SimTableSortKey)}
                      align="center"
                      meaning="Puestos ganados o perdidos respecto a la clasificación real."
                      formula="Posición Real − Posición Simulada."
                      className="py-2.5 px-2 w-14"
                    />
                    <SortableHeader
                      label="Equipo"
                      sortKey="equipo"
                      activeSortKey={simSort.sortKey}
                      sortDirection={simSort.sortDir}
                      onSort={(k) => simSort.toggleSort(k as SimTableSortKey)}
                      meaning="Equipo fantasy participante en la liga."
                      formula="Nombre oficial del equipo junto a su orden de draft."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Real"
                      sortKey="realRank"
                      activeSortKey={simSort.sortKey}
                      sortDirection={simSort.sortDir}
                      onSort={(k) => simSort.toggleSort(k as SimTableSortKey)}
                      align="center"
                      meaning="Posición actual en la Clasificación General real."
                      formula="Puesto sin aplicar ningún cambio."
                      className="py-2.5 px-2 w-14"
                    />
                    <SortableHeader
                      label="Pts Reales"
                      sortKey="realPoints"
                      activeSortKey={simSort.sortKey}
                      sortDirection={simSort.sortDir}
                      onSort={(k) => simSort.toggleSort(k as SimTableSortKey)}
                      align="right"
                      meaning="Puntuación oficial actual del equipo."
                      formula="Suma oficial de puntos de la temporada."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Pts Sim."
                      sortKey="simPoints"
                      activeSortKey={simSort.sortKey}
                      sortDirection={simSort.sortDir}
                      onSort={(k) => simSort.toggleSort(k as SimTableSortKey)}
                      align="right"
                      meaning="Nueva puntuación proyectada tras los cambios del simulador."
                      formula="Puntos Reales ± diferencia de los cambios simulados."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Dif."
                      sortKey="pointsDiff"
                      activeSortKey={simSort.sortKey}
                      sortDirection={simSort.sortDir}
                      onSort={(k) => simSort.toggleSort(k as SimTableSortKey)}
                      align="right"
                      meaning="Ganancia o pérdida neta de puntos respecto a la clasificación real."
                      formula="Puntos Simulados − Puntos Reales."
                      className="py-2.5 pl-3 pr-4"
                    />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#262c38]">
                  {sortedSimulatedTable.map((row) => {
                    const isMyTeam = isMyTeamFn(row.nombreEquipo, row.jugador);
                    return (
                      <tr
                        key={row.jugador}
                        className={cn(
                          "transition-colors",
                          isMyTeam
                            ? MY_TEAM_ROW_CLASS
                            : row.isSelectedTeam
                            ? "bg-sky-50/80 dark:bg-sky-500/15 shadow-[inset_3px_0_0_0_#0284c7]"
                            : row.isAffectedRival
                            ? "bg-rose-50/60 dark:bg-rose-500/10"
                            : "hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60"
                        )}
                      >
                        <td className="py-2.5 pl-4 pr-2 text-center">
                          <span
                            className={cn(
                              "inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold font-mono tabular-nums",
                              row.simRank === 1
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-400/25 dark:text-amber-300"
                                : row.simRank === 2
                                ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                                : row.simRank === 3
                                ? "bg-orange-100 text-orange-800 dark:bg-orange-500/25 dark:text-orange-300"
                                : "text-slate-500 dark:text-slate-400"
                            )}
                          >
                            {row.simRank}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <div className="inline-flex items-center justify-center gap-0.5 font-mono tabular-nums text-xs font-bold">
                            {row.rankDiff >= 3 ? (
                              <>
                                <ChevronsUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  {row.rankDiff}
                                </span>
                              </>
                            ) : row.rankDiff > 0 ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5 text-emerald-500" />
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  {row.rankDiff}
                                </span>
                              </>
                            ) : row.rankDiff <= -3 ? (
                              <>
                                <ChevronsDown className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                                <span className="text-rose-600 dark:text-rose-400">
                                  {Math.abs(row.rankDiff)}
                                </span>
                              </>
                            ) : row.rankDiff < 0 ? (
                              <>
                                <ChevronDown className="w-3.5 h-3.5 text-rose-500" />
                                <span className="text-rose-600 dark:text-rose-400">
                                  {Math.abs(row.rankDiff)}
                                </span>
                              </>
                            ) : (
                              <Minus className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isMyTeam && <MyTeamBadge compact />}
                            <span
                              className={cn(
                                "font-semibold whitespace-nowrap",
                                row.isSelectedTeam
                                  ? "text-slate-950 dark:text-white font-bold"
                                  : "text-slate-800 dark:text-slate-200"
                              )}
                            >
                              {row.nombreEquipo}
                            </span>
                            {row.isSelectedTeam && (
                              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300">
                                Simulado
                              </span>
                            )}
                            {row.isAffectedRival && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300">
                                Pierde: {row.stolenCyclists.join(", ")}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                          #{row.realRank}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {row.realPoints.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                          {row.simPoints.toLocaleString()}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pl-3 pr-4 text-right font-mono tabular-nums font-bold text-xs",
                            row.pointsDiff > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : row.pointsDiff < 0
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-slate-400"
                          )}
                        >
                          {row.pointsDiff > 0
                            ? `+${row.pointsDiff.toLocaleString()}`
                            : row.pointsDiff < 0
                            ? row.pointsDiff.toLocaleString()
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </ReportCard>
        </div>
      </div>
    </div>
  );
};
