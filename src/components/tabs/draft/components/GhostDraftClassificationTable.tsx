import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ChevronDown,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  Maximize2,
  Minimize2,
  Minus,
} from "lucide-react";
import { PixelGhost, PixelMedal, PixelTrophy } from "../../../ui/PixelArtIcons";
import { motion } from "motion/react";
import { cn } from "../../../../lib/utils";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { SortableHeader } from "../../../ui/SortableHeader";
import { MetricExplanationBox } from "../strategy/MetricExplanationBox";
import {
  useIsMyTeam,
  MY_TEAM_ROW_CLASS,
} from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";
import {
  useTableSort,
  compareNumbers,
  compareStrings,
} from "../../../../hooks/useTableSort";

type ClassSortKey =
  | "ghostRank"
  | "rankDiff"
  | "teamName"
  | "actualRank"
  | "actualTeamPoints"
  | "ghostPoints"
  | "diff"
  | "efficiency";

const CLASS_ASC_KEYS: readonly ClassSortKey[] = [
  "ghostRank",
  "teamName",
  "actualRank",
];

interface GhostDraftClassificationTableProps {
  classificationData: any[];
  mode?: "puntos" | "rondas";
  season?: string;
  effectiveRoundLimit?: number;
  maxAvailableRound?: number;
  includeFreeAgents?: boolean;
}

export const GhostDraftClassificationTable: React.FC<
  GhostDraftClassificationTableProps
> = ({
  classificationData,
  mode = "puntos",
  season = "2026",
  effectiveRoundLimit,
  maxAvailableRound,
  includeFreeAgents = true,
}) => {
  const isMyTeamFn = useIsMyTeam();
  const [isExpandedClass, setIsExpandedClass] = useState(false);
  const [isCopyingText, setIsCopyingText] = useState(false);

  const sort = useTableSort<ClassSortKey>("ghostRank", "asc", CLASS_ASC_KEYS);

  const maxDiff = useMemo(
    () => Math.max(...classificationData.map((t) => Math.max(0, t.diff || 0)), 1),
    [classificationData]
  );

  const sortedData = useMemo(() => {
    const dir = sort.sortDir === "asc" ? 1 : -1;
    return [...classificationData].sort((a, b) => {
      let cmp = 0;
      switch (sort.sortKey) {
        case "ghostRank":
          cmp = compareNumbers(a.ghostRank, b.ghostRank);
          break;
        case "rankDiff":
          cmp = compareNumbers(a.rankDiff, b.rankDiff);
          break;
        case "teamName":
          cmp = compareStrings(
            a.cleanTeamName || a.teamName,
            b.cleanTeamName || b.teamName
          );
          break;
        case "actualRank":
          cmp = compareNumbers(a.actualRank, b.actualRank);
          break;
        case "actualTeamPoints":
          cmp = compareNumbers(a.actualTeamPoints, b.actualTeamPoints);
          break;
        case "ghostPoints":
          cmp = compareNumbers(a.ghostPoints, b.ghostPoints);
          break;
        case "diff":
          cmp = compareNumbers(a.diff, b.diff);
          break;
        case "efficiency":
          cmp = compareNumbers(a.efficiency ?? 0, b.efficiency ?? 0);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(a.ghostRank, b.ghostRank);
    });
  }, [classificationData, sort.sortKey, sort.sortDir]);

  const handleCopyText = async () => {
    if (!sortedData.length) return;
    try {
      setIsCopyingText(true);
      const modeLabel = mode === "rondas" ? "Por rondas" : "Por puntos";
      const lines = sortedData.map((t: any) => {
        const clean = (t.cleanTeamName || t.teamName.replace(/ \[.*\]$/, "")).trim();
        const deltaStr =
          t.rankDiff > 0
            ? `↑+${t.rankDiff}`
            : t.rankDiff < 0
            ? `↓${Math.abs(t.rankDiff)}`
            : "=";
        return `${t.ghostRank}. ${clean}: ${t.ghostPoints.toLocaleString()} pts fant. (Real: ${t.actualTeamPoints.toLocaleString()} · Dif: +${t.diff.toLocaleString()} · Ef: ${(t.efficiency ?? 0).toFixed(1)}% · ${deltaStr})`;
      });
      const header = [
        `👻 CLASIFICACIÓN DRAFT FANTASMA (${modeLabel}) — Temporada ${season}`,
        effectiveRoundLimit
          ? `Rango: Hasta Ronda ${effectiveRoundLimit}${maxAvailableRound ? ` de ${maxAvailableRound}` : ""} · ${includeFreeAgents ? "Con Agentes Libres" : "Solo drafteados"}`
          : "",
        "",
        ...lines,
      ]
        .filter((l, i) => i !== 1 || l !== "")
        .join("\n");
      await navigator.clipboard.writeText(header);
      toast.success("Clasificación fantasma copiada al portapapeles");
    } catch {
      toast.error("No se pudo copiar la clasificación");
    } finally {
      setTimeout(() => setIsCopyingText(false), 1200);
    }
  };

  const subtitleParts = [
    mode === "rondas" ? "Modo por rondas" : "Modo por puntos",
    effectiveRoundLimit
      ? `Hasta R${effectiveRoundLimit}${maxAvailableRound ? `/${maxAvailableRound}` : ""}`
      : null,
    includeFreeAgents ? "Con Agentes Libres" : "Solo drafteados",
  ].filter(Boolean);

  return (
    <ReportCard
      title="Clasificación con Draft Fantasma"
      subtitle={subtitleParts.join(" · ")}
      icon={<PixelTrophy variant="gold" className="w-5 h-5" />}
      className={cn(
        isExpandedClass
          ? "fixed inset-4 z-[200] max-h-none overflow-auto shadow-2xl"
          : ""
      )}
      bodyClassName="p-0 sm:p-0 overflow-x-auto"
      filename={`clasif-fantasma-${mode}-${season}`}
      headerExtra={
        <button
          type="button"
          onClick={() => setIsExpandedClass(!isExpandedClass)}
          className="copy-button-ignore h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300 hover:border-amber-300 dark:hover:border-amber-400/40 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          title={isExpandedClass ? "Salir de pantalla completa" : "Ampliar tabla"}
        >
          {isExpandedClass ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">
            {isExpandedClass ? "Reducir" : "Ampliar"}
          </span>
        </button>
      }
      toolbarProps={{
        onCopyText: handleCopyText,
        isTextCopying: isCopyingText,
      }}
    >
      <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-slate-100 dark:border-[#262c38]">
        <MetricExplanationBox
          meaning={
            mode === "rondas"
              ? "Compara la puntuación real de cada equipo con la que habría sumado eligiendo en cada turno al mejor ciclista disponible de esa misma ronda o rondas anteriores."
              : "Compara la puntuación real de cada equipo con el techo teórico que habría alcanzado eligiendo siempre al mejor corredor libre en su turno exacto del Draft."
          }
          formula="Eficiencia = (Puntos Reales / Puntos Fantasma) × 100 · Potencial Perdido = Puntos Fantasma − Puntos Reales."
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[740px]">
          <thead className="bg-slate-50/80 dark:bg-[#21252f]/80 text-slate-500 dark:text-slate-400 text-[11px] uppercase font-bold border-b border-slate-200 dark:border-[#2f3644] sticky top-0 z-10 backdrop-blur-sm">
            <tr>
              <SortableHeader
                label="Pos"
                sortKey="ghostRank"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="center"
                className="px-4 py-3 w-14"
                meaning="Posición teórica del equipo ordenada según sus Puntos Fantasma."
              />
              <SortableHeader
                label="+/-"
                sortKey="rankDiff"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="center"
                className="px-3 py-3 w-20"
                meaning="Puestos que subiría o bajaría el equipo frente a su clasificación real en las rondas analizadas."
                formula="Pos Real − Pos Fantasma"
              />
              <SortableHeader
                label="Equipo"
                sortKey="teamName"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                className="px-4 py-3"
                meaning="Nombre del equipo fantasy junto a su orden de elección en el Draft."
              />
              <SortableHeader
                label="Pos Real"
                sortKey="actualRank"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="center"
                className="px-3 py-3 w-24"
                meaning="Posición actual del equipo considerando únicamente las rondas incluidas en el deslizador."
              />
              <SortableHeader
                label="Pts Reales"
                sortKey="actualTeamPoints"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="right"
                className="px-4 py-3"
                meaning="Suma real de puntos obtenidos por las elecciones del equipo hasta la ronda seleccionada."
              />
              <SortableHeader
                label="Pts Fantasma"
                sortKey="ghostPoints"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="right"
                className="px-4 py-3 bg-amber-50/50 dark:bg-amber-400/5 text-amber-800 dark:text-amber-300"
                meaning="Puntuación óptima que habría sumado el equipo con las elecciones fantasma."
              />
              <SortableHeader
                label="Potencial Perdido"
                sortKey="diff"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="right"
                className="px-4 py-3"
                meaning="Puntos dejados sobre la mesa frente al Draft Fantasma."
                formula="Pts Fantasma − Pts Reales"
              />
              <SortableHeader
                label="Eficiencia"
                sortKey="efficiency"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="right"
                className="px-4 py-3"
                meaning="Porcentaje del techo teórico capturado por el mánager en sus elecciones."
                formula="(Pts Reales / Pts Fantasma) × 100"
              />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#262c38]">
            {sortedData.map((team: any) => {
              const cleanName =
                team.cleanTeamName ||
                (typeof team.teamName === "string"
                  ? team.teamName.replace(/ \[.*\]$/, "").trim()
                  : team.jugador);
              const isMyTeam = isMyTeamFn(cleanName, team.teamName, team.jugador);
              const eff = Number(team.efficiency ?? 0);
              const barPct = Math.min(100, Math.max(0, ((team.diff || 0) / maxDiff) * 100));

              return (
                <motion.tr
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  key={team.jugador}
                  className={cn(
                    "transition-colors",
                    isMyTeam
                      ? MY_TEAM_ROW_CLASS
                      : "hover:bg-slate-50/80 dark:hover:bg-[#21252f]/60"
                  )}
                >
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center">
                      {team.ghostRank === 1 || team.ghostRank === 2 || team.ghostRank === 3 ? (
                        <PixelMedal
                          place={team.ghostRank as 1 | 2 | 3}
                          className="w-6 h-6"
                          title={`${team.ghostRank}º en Draft Fantasma`}
                        />
                      ) : (
                        <span className="inline-flex justify-center items-center w-6 h-6 rounded-full text-xs font-mono font-bold tabular-nums text-slate-500 dark:text-slate-400">
                          {team.ghostRank}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-3 py-3 text-center">
                    <div className="inline-flex items-center justify-center gap-0.5 font-mono tabular-nums">
                      {team.rankDiff >= 3 ? (
                        <>
                          <ChevronsUp className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                            {team.rankDiff}
                          </span>
                        </>
                      ) : team.rankDiff > 0 ? (
                        <>
                          <ChevronUp className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                            {team.rankDiff}
                          </span>
                        </>
                      ) : team.rankDiff <= -3 ? (
                        <>
                          <ChevronsDown className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                          <span className="text-rose-600 dark:text-rose-400 font-bold text-xs">
                            {Math.abs(team.rankDiff)}
                          </span>
                        </>
                      ) : team.rankDiff < 0 ? (
                        <>
                          <ChevronDown className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                          <span className="text-rose-600 dark:text-rose-400 font-bold text-xs">
                            {Math.abs(team.rankDiff)}
                          </span>
                        </>
                      ) : (
                        <Minus className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isMyTeam && <MyTeamBadge compact />}
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {cleanName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
                        [#{team.orderDraft || "?"}]
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-3 text-center font-mono tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400">
                    #{team.actualRank}
                  </td>

                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {team.actualTeamPoints.toLocaleString()}
                  </td>

                  <td
                    className={cn(
                      "px-4 py-3 text-right font-mono tabular-nums font-bold text-amber-800 dark:text-amber-300",
                      !isMyTeam && "bg-amber-50/35 dark:bg-amber-400/5"
                    )}
                  >
                    {team.ghostPoints.toLocaleString()}
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="hidden sm:flex w-16 h-1.5 bg-slate-100 dark:bg-[#262c38] rounded-full overflow-hidden justify-end">
                        {team.diff > 0 && (
                          <div
                            className="h-full bg-rose-500/80 dark:bg-rose-400/80 rounded-full"
                            style={{ width: `${barPct}%` }}
                          />
                        )}
                      </div>
                      <span
                        className={cn(
                          "font-mono tabular-nums text-xs font-bold min-w-[54px] text-right",
                          team.diff > 0
                            ? "text-rose-600 dark:text-rose-400"
                            : team.diff < 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-slate-400 dark:text-slate-500"
                        )}
                      >
                        {team.diff > 0 ? "+" : ""}
                        {team.diff.toLocaleString()}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded-md font-mono tabular-nums text-xs font-bold",
                        eff >= 70
                          ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : eff >= 50
                          ? "bg-amber-50 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300"
                          : "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {eff.toFixed(1)}%
                    </span>
                  </td>
                </motion.tr>
              );
            })}

            {sortedData.length === 0 && (
              <tr>
                <td colSpan={8} className="p-0">
                  <EmptyState
                    icon={PixelGhost}
                    title="Sin resultados"
                    description="No hay equipos que coincidan con los filtros activos."
                    className="border-none rounded-none bg-transparent min-h-[240px]"
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </ReportCard>
  );
};
