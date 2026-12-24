import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Swords, ArrowLeftRight } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { SortableHeader } from "../../../ui/SortableHeader";
import { MetricExplanationBox } from "../../draft/strategy/MetricExplanationBox";
import { useTableSort, compareNumbers, compareStrings } from "../../../../hooks/useTableSort";
import { cn } from "../../../../lib/utils";
import type {
  H2HCellStats,
  H2HGranularity,
  H2HTeamInfo,
} from "./useSeasonH2HData";

interface H2HDuelInspectorProps {
  season: string;
  granularity: H2HGranularity;
  categoryLabel: string;
  teams: H2HTeamInfo[];
  playerA: string;
  playerB: string;
  onChangePair: (playerA: string, playerB: string) => void;
  cell: H2HCellStats | null;
}

type DuelSortKey =
  | "date"
  | "race"
  | "category"
  | "ptsA"
  | "ptsB"
  | "diff"
  | "outcome";

export const H2HDuelInspector: React.FC<H2HDuelInspectorProps> = ({
  season,
  granularity,
  categoryLabel,
  teams,
  playerA,
  playerB,
  onChangePair,
  cell,
}) => {
  const [outcomeFilter, setOutcomeFilter] = useState<"all" | "W" | "D" | "L">("all");
  const [isCopying, setIsCopying] = useState(false);

  const sort = useTableSort<DuelSortKey>("date", "desc", ["race", "category"]);

  const filteredEvents = useMemo(() => {
    if (!cell) return [];
    const list =
      outcomeFilter === "all"
        ? cell.events
        : cell.events.filter((ev) => ev.outcome === outcomeFilter);

    const dir = sort.sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      let cmp = 0;
      switch (sort.sortKey) {
        case "date":
          cmp = compareNumbers(a.dateTs, b.dateTs) || compareStrings(a.raceName, b.raceName);
          break;
        case "race":
          cmp =
            compareStrings(a.raceName, b.raceName) ||
            compareStrings(a.stageLabel, b.stageLabel);
          break;
        case "category":
          cmp = compareStrings(a.category, b.category);
          break;
        case "ptsA":
          cmp = compareNumbers(a.ptsA, b.ptsA);
          break;
        case "ptsB":
          cmp = compareNumbers(a.ptsB, b.ptsB);
          break;
        case "diff":
          cmp = compareNumbers(a.diff, b.diff);
          break;
        case "outcome": {
          const rank = (o: "W" | "D" | "L") => (o === "W" ? 3 : o === "D" ? 2 : 1);
          cmp = compareNumbers(rank(a.outcome), rank(b.outcome));
          break;
        }
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(b.dateTs, a.dateTs);
    });
  }, [cell, outcomeFilter, sort.sortKey, sort.sortDir]);

  const unitLabel = granularity === "race" ? "carrera" : "etapa/jornada";

  const handleCopyText = async () => {
    if (!cell) return;
    try {
      setIsCopying(true);
      const formStr = cell.recentForm
        .map((f) => (f === "W" ? "V" : f === "D" ? "E" : "D"))
        .join("-");
      const lines = [
        `⚔️ CARA A CARA (H2H) — Temporada ${season} (${categoryLabel})`,
        `${cell.teamA} vs ${cell.teamB} · Por ${unitLabel}`,
        `Marcador: ${cell.wins}V – ${cell.draws}E – ${cell.losses}D (${cell.winRatePct.toFixed(1)}% efectividad)`,
        `Puntos en duelos: ${cell.ptsFor.toLocaleString()} – ${cell.ptsAgainst.toLocaleString()} (${cell.netDiff > 0 ? `+${cell.netDiff}` : cell.netDiff})`,
        ...(formStr ? [`Últimos 5 (${cell.teamA}): ${formStr}`] : []),
        ...(cell.biggestWin
          ? [
              `Mayor golpe ${cell.teamA}: ${cell.biggestWin.raceName}${cell.biggestWin.stageLabel ? ` · ${cell.biggestWin.stageLabel}` : ""} (+${cell.biggestWin.diff} pts)`,
            ]
          : []),
        ...(cell.biggestLoss
          ? [
              `Mayor golpe ${cell.teamB}: ${cell.biggestLoss.raceName}${cell.biggestLoss.stageLabel ? ` · ${cell.biggestLoss.stageLabel}` : ""} (+${Math.abs(cell.biggestLoss.diff)} pts)`,
            ]
          : []),
      ];
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Cara a Cara copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el Cara a Cara");
    } finally {
      setTimeout(() => setIsCopying(false), 1200);
    }
  };

  const handleSwap = () => {
    if (playerA && playerB) {
      onChangePair(playerB, playerA);
    }
  };

  const handleSelectA = (newA: string) => {
    if (newA === playerB) {
      onChangePair(newA, playerA);
    } else {
      onChangePair(newA, playerB);
    }
  };

  const handleSelectB = (newB: string) => {
    if (newB === playerA) {
      onChangePair(playerB, newB);
    } else {
      onChangePair(playerA, newB);
    }
  };

  const winShareA = cell && cell.duels > 0 ? (cell.wins / cell.duels) * 100 : 50;
  const drawShare = cell && cell.duels > 0 ? (cell.draws / cell.duels) * 100 : 0;
  const winShareB = cell && cell.duels > 0 ? (cell.losses / cell.duels) * 100 : 50;

  return (
    <ReportCard
      title={
        cell ? `Cara a Cara · ${cell.teamA} vs ${cell.teamB}` : "Inspector Cara a Cara (H2H)"
      }
      subtitle={`Desglose completo de cada ${unitLabel} entre dos mánagers (${categoryLabel}).`}
      icon={<Swords />}
      filename={`cara-a-cara-${season}`}
      toolbarProps={
        cell
          ? {
              onCopyText: handleCopyText,
              isTextCopying: isCopying,
            }
          : undefined
      }
      headerExtra={
        <div className="flex flex-wrap items-center gap-1.5 copy-button-ignore">
          <select
            value={playerA}
            onChange={(e) => handleSelectA(e.target.value)}
            aria-label="Equipo A"
            className="h-8 max-w-[160px] rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
          >
            {teams.map((t) => (
              <option key={t.jugador} value={t.jugador}>
                {t.nombreEquipo}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSwap}
            title="Intercambiar equipos"
            className="h-8 w-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-amber-300 flex items-center justify-center cursor-pointer transition-colors"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>

          <select
            value={playerB}
            onChange={(e) => handleSelectB(e.target.value)}
            aria-label="Equipo B"
            className="h-8 max-w-[160px] rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
          >
            {teams.map((t) => (
              <option key={t.jugador} value={t.jugador}>
                {t.nombreEquipo}
              </option>
            ))}
          </select>
        </div>
      }
      bodyClassName="p-0"
    >
      <MetricExplanationBox
        meaning="Permite enfrentar directamente a dos mánagers concretos para ver quién domina su rivalidad particular, cuál es su racha reciente y en qué pruebas se ha decidido cada duelo."
        formula={`Compara los puntos sumados por Equipo A y Equipo B en cada ${unitLabel}. La barra superior muestra el reparto proporcional de victorias de A (verde), empates (gris) y victorias de B (rojo).`}
      />

      {!cell || cell.duels === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No hay duelos registrados entre estos dos equipos para el filtro seleccionado.
        </div>
      ) : (
        <>
          {/* Scoreboard Summary */}
          <div className="p-5 border-b border-slate-200/80 dark:border-[#2f3644] bg-slate-50/40 dark:bg-[#15181e]/60 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              {/* Team A */}
              <div className="flex flex-col md:items-start">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Equipo A
                </span>
                <span className="text-lg font-black text-slate-900 dark:text-slate-100 truncate max-w-full">
                  {cell.teamA}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {cell.ptsFor.toLocaleString()} pts acumulados
                </span>
              </div>

              {/* Center Score */}
              <div className="flex flex-col items-center">
                <div className="inline-flex items-baseline gap-2.5 font-mono tabular-nums">
                  <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                    {cell.wins}
                  </span>
                  <span className="text-sm font-bold text-slate-400 dark:text-slate-500">
                    {cell.draws > 0 ? `– ${cell.draws}E –` : "–"}
                  </span>
                  <span className="text-3xl font-black text-rose-600 dark:text-rose-400">
                    {cell.losses}
                  </span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                  {cell.duels} duelos · Dif. neta:{" "}
                  <strong
                    className={cn(
                      cell.netDiff > 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : cell.netDiff < 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-slate-600 dark:text-slate-300"
                    )}
                  >
                    {cell.netDiff > 0 ? `+${cell.netDiff}` : cell.netDiff} pts
                  </strong>
                </div>
              </div>

              {/* Team B */}
              <div className="flex flex-col md:items-end">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Equipo B
                </span>
                <span className="text-lg font-black text-slate-900 dark:text-slate-100 truncate max-w-full">
                  {cell.teamB}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {cell.ptsAgainst.toLocaleString()} pts acumulados
                </span>
              </div>
            </div>

            {/* Proportional Dominance Bar */}
            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#242934]">
                {winShareA > 0 && (
                  <div
                    className="h-full bg-emerald-500 dark:bg-emerald-400 transition-all"
                    style={{ width: `${winShareA}%` }}
                  />
                )}
                {drawShare > 0 && (
                  <div
                    className="h-full bg-slate-400 dark:bg-slate-500 transition-all"
                    style={{ width: `${drawShare}%` }}
                  />
                )}
                {winShareB > 0 && (
                  <div
                    className="h-full bg-rose-500 dark:bg-rose-400 transition-all"
                    style={{ width: `${winShareB}%` }}
                  />
                )}
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <span>
                  {cell.teamA}: {winShareA.toFixed(0)}% V
                </span>
                {cell.draws > 0 && <span>Empates: {drawShare.toFixed(0)}%</span>}
                <span>
                  {cell.teamB}: {winShareB.toFixed(0)}% V
                </span>
              </div>
            </div>

            {/* Secondary highlights row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl border border-slate-200/80 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] px-3.5 py-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Últimos 5 ({cell.teamA})
                </div>
                <div className="flex items-center gap-1.5">
                  {cell.recentForm.map((res, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        "w-6 h-6 rounded-md font-mono text-xs font-bold flex items-center justify-center",
                        res === "W"
                          ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                          : res === "L"
                          ? "bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300"
                          : "bg-slate-100 dark:bg-[#262c38] text-slate-600 dark:text-slate-300"
                      )}
                    >
                      {res === "W" ? "V" : res === "D" ? "E" : "D"}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] px-3.5 py-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-0.5">
                  Mayor victoria · {cell.teamA}
                </div>
                {cell.biggestWin ? (
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      +{cell.biggestWin.diff} pts
                    </span>{" "}
                    <span className="text-slate-500 dark:text-slate-400">
                      ({cell.biggestWin.ptsA}–{cell.biggestWin.ptsB}) en{" "}
                      {cell.biggestWin.raceName}
                      {cell.biggestWin.stageLabel ? ` · ${cell.biggestWin.stageLabel}` : ""}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Sin victorias aún</span>
                )}
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] px-3.5 py-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-0.5">
                  Mayor victoria · {cell.teamB}
                </div>
                {cell.biggestLoss ? (
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      +{Math.abs(cell.biggestLoss.diff)} pts
                    </span>{" "}
                    <span className="text-slate-500 dark:text-slate-400">
                      ({cell.biggestLoss.ptsB}–{cell.biggestLoss.ptsA}) en{" "}
                      {cell.biggestLoss.raceName}
                      {cell.biggestLoss.stageLabel ? ` · ${cell.biggestLoss.stageLabel}` : ""}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Sin victorias aún</span>
                )}
              </div>
            </div>
          </div>

          {/* Outcome Quick Filter Bar */}
          <div className="px-4 py-2.5 border-b border-slate-200/70 dark:border-[#2f3644] flex flex-wrap items-center justify-between gap-2 copy-button-ignore">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5">
              {[
                { id: "all", label: `Todos (${cell.duels})` },
                { id: "W", label: `Gana ${cell.teamA} (${cell.wins})` },
                { id: "D", label: `Empates (${cell.draws})` },
                { id: "L", label: `Gana ${cell.teamB} (${cell.losses})` },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOutcomeFilter(opt.id as "all" | "W" | "D" | "L")}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                    outcomeFilter === opt.id
                      ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {filteredEvents.length} {granularity === "race" ? "carreras" : "jornadas"} mostradas
            </span>
          </div>

          {/* Race-by-Race Duel Table */}
          <div className="overflow-x-auto max-h-[460px]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50 dark:bg-[#21252f] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <SortableHeader
                    label="Fecha"
                    sortKey="date"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as DuelSortKey)}
                    meaning="Fecha de celebración de la prueba o jornada."
                    formula="Fecha oficial registrada en el calendario o en los resultados."
                    className="py-2.5 pl-4 pr-3 whitespace-nowrap"
                  />
                  <SortableHeader
                    label={granularity === "race" ? "Carrera" : "Carrera / Jornada"}
                    sortKey="race"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as DuelSortKey)}
                    meaning="Prueba oficial en la que se enfrentaron ambos equipos."
                    formula={
                      granularity === "race"
                        ? "Nombre de la carrera completa."
                        : "Nombre de la carrera junto a la etapa o clasificación concreta."
                    }
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Categoría"
                    sortKey="category"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as DuelSortKey)}
                    meaning="Nivel competitivo de la prueba (Gran Vuelta, Monumento, WorldTour, ProSeries u Otras)."
                    formula="Clasificación derivada de la hoja Carreras y el listado oficial de Grandes Vueltas/Monumentos."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label={cell.teamA}
                    sortKey="ptsA"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as DuelSortKey)}
                    meaning={`Puntos fantasy logrados por ${cell.teamA} en este duelo.`}
                    formula={`Suma de puntos obtenidos por la plantilla de ${cell.teamA} en esta ${unitLabel}.`}
                    align="right"
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label={cell.teamB}
                    sortKey="ptsB"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as DuelSortKey)}
                    meaning={`Puntos fantasy logrados por ${cell.teamB} en este duelo.`}
                    formula={`Suma de puntos obtenidos por la plantilla de ${cell.teamB} en esta ${unitLabel}.`}
                    align="right"
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Dif."
                    sortKey="diff"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as DuelSortKey)}
                    meaning={`Margen de puntos a favor o en contra de ${cell.teamA}.`}
                    formula={`Puntos de ${cell.teamA} − Puntos de ${cell.teamB}.`}
                    align="right"
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Ganador"
                    sortKey="outcome"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as DuelSortKey)}
                    meaning="Equipo que se llevó los 3 puntos virtuales de este enfrentamiento."
                    formula="Gana quien sume más puntos en la prueba; si igualan, se reparte 1 punto para cada uno."
                    className="py-2.5 pl-3 pr-4"
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                {filteredEvents.map((ev) => (
                  <tr
                    key={ev.eventId}
                    className="hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors"
                  >
                    <td className="py-2.5 pl-4 pr-3 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {ev.dateStr || "—"}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {ev.raceName}
                      </div>
                      {ev.stageLabel && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {ev.stageLabel}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {ev.category}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-mono tabular-nums",
                        ev.outcome === "W"
                          ? "font-bold text-emerald-700 dark:text-emerald-400"
                          : "text-slate-700 dark:text-slate-300"
                      )}
                    >
                      {ev.ptsA}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-mono tabular-nums",
                        ev.outcome === "L"
                          ? "font-bold text-rose-700 dark:text-rose-400"
                          : "text-slate-700 dark:text-slate-300"
                      )}
                    >
                      {ev.ptsB}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-mono tabular-nums text-xs font-bold",
                        ev.diff > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : ev.diff < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-slate-400"
                      )}
                    >
                      {ev.diff > 0 ? `+${ev.diff}` : ev.diff}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-xs font-semibold whitespace-nowrap">
                      {ev.outcome === "W" ? (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {cell.teamA}
                        </span>
                      ) : ev.outcome === "L" ? (
                        <span className="text-rose-600 dark:text-rose-400">
                          {cell.teamB}
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">Empate</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </ReportCard>
  );
};
