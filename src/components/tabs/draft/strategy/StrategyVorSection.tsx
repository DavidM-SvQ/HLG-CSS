import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { TrendingUp, TrendingDown, Award, Layers } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { cn } from "../../../../lib/utils";
import { getFlagEmoji } from "../../../../lib/data-processing";
import { MetricInfoHint } from "./MetricInfoHint";
import { MetricExplanationBox } from "./MetricExplanationBox";
import { SortableHeader } from "../../../ui/SortableHeader";
import { useTableSort, compareNumbers, compareStrings } from "../../../../hooks/useTableSort";
import type {
  CyclistVorRow,
  RoundVorSummary,
  TeamVorSummary,
} from "./useManagerStrategyData";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";

interface StrategyVorSectionProps {
  season: string;
  roundSummaries: RoundVorSummary[];
  cyclistVorList: CyclistVorRow[];
  teamVorRanking: TeamVorSummary[];
}

function formatSigned(val: number, decimals = 1): string {
  const rounded = Number(val.toFixed(decimals));
  if (rounded > 0) return `+${rounded.toFixed(decimals)}`;
  return rounded.toFixed(decimals);
}

export const StrategyVorSection: React.FC<StrategyVorSectionProps> = ({
  season,
  roundSummaries,
  cyclistVorList,
  teamVorRanking,
}) => {
  const isMyTeamFn = useIsMyTeam();
  const [selectedRound, setSelectedRound] = useState<string>("all");
  const [selectedTeam, setSelectedTeam] = useState<string>("all");
  const [vorMode, setVorMode] = useState<"steals" | "bluffs">("steals");
  const [copyingKey, setCopyingKey] = useState<string | null>(null);

  type VorPickSortKey = "ciclista" | "equipo" | "ronda" | "puntos" | "roundMedian" | "vor";
  const pickSort = useTableSort<VorPickSortKey>("vor", "desc", ["ciclista", "equipo", "ronda"]);

  type TeamVorSortKey = "equipo" | "totalVor" | "avgVor" | "hitRate" | "bestPick" | "worstPick";
  const teamSort = useTableSort<TeamVorSortKey>("totalVor", "desc", ["equipo"]);

  const teamOptions = useMemo(
    () =>
      [...teamVorRanking]
        .map((t) => ({ jugador: t.jugador, nombreEquipo: t.nombreEquipo }))
        .sort((a, b) => a.nombreEquipo.localeCompare(b.nombreEquipo)),
    [teamVorRanking]
  );

  const filteredPicks = useMemo(() => {
    return cyclistVorList.filter((row) => {
      if (selectedRound !== "all" && String(row.ronda) !== selectedRound) return false;
      if (selectedTeam !== "all" && row.jugador !== selectedTeam) return false;
      return true;
    });
  }, [cyclistVorList, selectedRound, selectedTeam]);

  const rankedPicks = useMemo(() => {
    const basePicks =
      vorMode === "steals"
        ? [...filteredPicks]
            .filter((r) => r.vor > 0)
            .sort((a, b) => b.vor - a.vor || b.puntos - a.puntos)
            .slice(0, 18)
        : [...filteredPicks]
            .filter((r) => r.vor < 0)
            .sort((a, b) => a.vor - b.vor || a.ronda - b.ronda)
            .slice(0, 18);

    const dir = pickSort.sortDir === "asc" ? 1 : -1;
    return basePicks.sort((a, b) => {
      let cmp = 0;
      switch (pickSort.sortKey) {
        case "ciclista":
          cmp = compareStrings(a.ciclista, b.ciclista);
          break;
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "ronda":
          cmp = compareNumbers(a.ronda, b.ronda) || compareNumbers(a.eleccion, b.eleccion);
          break;
        case "puntos":
          cmp = compareNumbers(a.puntos, b.puntos);
          break;
        case "roundMedian":
          cmp = compareNumbers(a.roundMedian, b.roundMedian);
          break;
        case "vor":
        default:
          cmp = compareNumbers(a.vor, b.vor);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(b.puntos, a.puntos);
    });
  }, [filteredPicks, vorMode, pickSort.sortKey, pickSort.sortDir]);

  const sortedTeamVor = useMemo(() => {
    const dir = teamSort.sortDir === "asc" ? 1 : -1;
    return [...teamVorRanking].sort((a, b) => {
      let cmp = 0;
      switch (teamSort.sortKey) {
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "totalVor":
          cmp = compareNumbers(a.totalVor, b.totalVor);
          break;
        case "avgVor":
          cmp = compareNumbers(a.avgVor, b.avgVor);
          break;
        case "hitRate": {
          const rA = a.picksCount > 0 ? a.positiveVorCount / a.picksCount : 0;
          const rB = b.picksCount > 0 ? b.positiveVorCount / b.picksCount : 0;
          cmp = compareNumbers(rA, rB) || compareNumbers(a.positiveVorCount, b.positiveVorCount);
          break;
        }
        case "bestPick":
          cmp = compareNumbers(a.bestPick?.vor ?? -Infinity, b.bestPick?.vor ?? -Infinity);
          break;
        case "worstPick":
          cmp = compareNumbers(a.worstPick?.vor ?? 0, b.worstPick?.vor ?? 0);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(b.totalVor, a.totalVor);
    });
  }, [teamVorRanking, teamSort.sortKey, teamSort.sortDir]);

  const copyTextBlock = async (key: string, text: string) => {
    try {
      setCopyingKey(key);
      await navigator.clipboard.writeText(text);
      toast.success("Resumen copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el texto");
    } finally {
      setTimeout(() => setCopyingKey(null), 1200);
    }
  };

  const handleCopyVorPicksText = () => {
    const title =
      vorMode === "steals"
        ? `💎 TOP ROBOS DEL DRAFT (VOR) — Temporada ${season}`
        : `📉 MAYORES BLUFFS DEL DRAFT (VOR) — Temporada ${season}`;
    const lines = [
      title,
      "Fórmula: VOR = Puntos del ciclista − Mediana de puntos de su ronda",
      "",
      ...rankedPicks.map(
        (r, i) =>
          `${i + 1}. ${r.ciclista} (${r.nombreEquipo}, R${r.ronda}) — ${r.puntos} pts | Mediana R${r.ronda}: ${r.roundMedian.toFixed(1)} | VOR: ${formatSigned(r.vor)}`
      ),
    ];
    copyTextBlock("vor-picks", lines.join("\n"));
  };

  const handleCopyTeamVorText = () => {
    const lines = [
      `🏆 EFICIENCIA DE DRAFT POR MÁNAGER (VOR) — Temporada ${season}`,
      "Suma de (Puntos − Mediana de su Ronda) de toda la plantilla",
      "",
      ...sortedTeamVor.map(
        (t, i) =>
          `${i + 1}. ${t.nombreEquipo} — VOR Total: ${formatSigned(t.totalVor)} (${formatSigned(t.avgVor)}/pick) | ${t.positiveVorCount}/${t.picksCount} sobre mediana | ${t.totalPoints} pts`
      ),
    ];
    copyTextBlock("team-vor", lines.join("\n"));
  };

  if (cyclistVorList.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        title="Sin rondas de draft disponibles"
        description="Carga el archivo de elecciones con la columna Ronda para calcular el valor sobre la mediana (VOR)."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Robos vs Bluffs del Draft */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>{vorMode === "steals" ? "Robos del Draft (VOR +)" : "Bluffs del Draft (VOR −)"}</span>
            <MetricInfoHint description="VOR (Value Over Round Median) = Puntos del ciclista menos la mediana de puntos de todos los ciclistas elegidos en su misma ronda. Mide objetivamente qué elecciones superan o decepcionan respecto al valor esperado de su ronda." />
          </span>
        }
        subtitle="Rendimiento individual normalizado frente a la mediana de su ronda de elección."
        icon={vorMode === "steals" ? <TrendingUp /> : <TrendingDown />}
        filename={`draft-vor-${vorMode}-${season}`}
        toolbarProps={{
          onCopyText: handleCopyVorPicksText,
          isTextCopying: copyingKey === "vor-picks",
        }}
        headerExtra={
          <div className="flex flex-wrap items-center gap-2 copy-button-ignore">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setVorMode("steals");
                  pickSort.setSortKey("vor");
                  pickSort.setSortDir("desc");
                }}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  vorMode === "steals"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                Robos (+)
              </button>
              <button
                type="button"
                onClick={() => {
                  setVorMode("bluffs");
                  pickSort.setSortKey("vor");
                  pickSort.setSortDir("asc");
                }}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  vorMode === "bluffs"
                    ? "bg-rose-600 text-white"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                Bluffs (−)
              </button>
            </div>

            <select
              value={selectedRound}
              onChange={(e) => setSelectedRound(e.target.value)}
              aria-label="Filtrar por ronda"
              className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            >
              <option value="all">Todas las rondas</option>
              {roundSummaries.map((r) => (
                <option key={r.ronda} value={String(r.ronda)}>
                  Ronda {r.ronda} (Med: {r.median.toFixed(0)})
                </option>
              ))}
            </select>

            <select
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
              aria-label="Filtrar por equipo"
              className="h-8 max-w-[165px] rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            >
              <option value="all">Todos los equipos</option>
              {teamOptions.map((t) => (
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
          meaning="Identifica qué elecciones del draft han rendido muy por encima (Robos, VOR positivo) o muy por debajo (Bluffs, VOR negativo) del rendimiento típico de su ronda."
          formula="VOR = Puntos del ciclista − Mediana de puntos de todos los ciclistas elegidos en su misma ronda (incluyendo los que llevan 0 pts)."
        />
        {rankedPicks.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No hay elecciones con VOR {vorMode === "steals" ? "positivo" : "negativo"} para este filtro.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                  <SortableHeader
                    label="Ciclista"
                    sortKey="ciclista"
                    activeSortKey={pickSort.sortKey}
                    sortDirection={pickSort.sortDir}
                    onSort={(k) => pickSort.toggleSort(k as VorPickSortKey)}
                    meaning="Corredor elegido en el draft que destaca por su desviación frente a la mediana de su ronda."
                    formula="Nombre oficial del ciclista junto a su escuadra real y número de pick global."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Equipo"
                    sortKey="equipo"
                    activeSortKey={pickSort.sortKey}
                    sortDirection={pickSort.sortDir}
                    onSort={(k) => pickSort.toggleSort(k as VorPickSortKey)}
                    meaning="Equipo fantasy que seleccionó al ciclista en el draft."
                    formula="Nombre del equipo/mánager propietario de la elección."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Ronda"
                    sortKey="ronda"
                    activeSortKey={pickSort.sortKey}
                    sortDirection={pickSort.sortDir}
                    onSort={(k) => pickSort.toggleSort(k as VorPickSortKey)}
                    meaning="Ronda del draft en la que fue elegido el ciclista."
                    formula="Número de ronda (R1, R2...) registrada en el archivo de elecciones."
                    align="right"
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Puntos"
                    sortKey="puntos"
                    activeSortKey={pickSort.sortKey}
                    sortDirection={pickSort.sortDir}
                    onSort={(k) => pickSort.toggleSort(k as VorPickSortKey)}
                    meaning="Puntos totales conseguidos por el ciclista en la temporada."
                    formula="Suma de todos los puntos oficiales del corredor en la temporada activa."
                    align="right"
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Med. Ronda"
                    sortKey="roundMedian"
                    activeSortKey={pickSort.sortKey}
                    sortDirection={pickSort.sortDir}
                    onSort={(k) => pickSort.toggleSort(k as VorPickSortKey)}
                    meaning="Rendimiento típico esperado para un ciclista elegido en esa misma ronda."
                    formula="Mediana de puntos de todos los ciclistas seleccionados en la misma ronda (incluidos los que llevan 0 pts)."
                    align="right"
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="VOR"
                    sortKey="vor"
                    activeSortKey={pickSort.sortKey}
                    sortDirection={pickSort.sortDir}
                    onSort={(k) => pickSort.toggleSort(k as VorPickSortKey)}
                    meaning="Valor sobre la mediana de ronda (Value Over Round Median). Positivo = Robo; Negativo = Bluff."
                    formula="VOR = Puntos del ciclista − Mediana de puntos de su ronda."
                    align="right"
                    className="py-2.5 pl-3 pr-4"
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                {rankedPicks.map((row, idx) => {
                  const isMyTeam = isMyTeamFn(row.nombreEquipo, row.jugador);
                  return (
                  <tr
                    key={`${row.ciclista}-${row.ronda}`}
                    className={cn(
                      "transition-colors",
                      isMyTeam ? MY_TEAM_ROW_CLASS : "hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60"
                    )}
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2 min-w-0">
                        {row.pais && (
                          <span className="text-sm shrink-0" aria-hidden="true">
                            {getFlagEmoji(row.pais)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {row.ciclista}
                          </div>
                          {row.equipoBreve && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {row.equipoBreve} · Pick #{row.eleccion}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {isMyTeam && <MyTeamBadge compact />}
                        <span>{row.nombreEquipo}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      R{row.ronda}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {row.puntos}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {row.roundMedian.toFixed(1)}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 pl-3 pr-4 text-right font-mono tabular-nums font-bold",
                        row.vor > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      )}
                    >
                      {formatSigned(row.vor)}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </ReportCard>

      {/* 2. Eficiencia Global de Draft por Mánager */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Eficiencia de Draft por Mánager (VOR Acumulado)</span>
            <MetricInfoHint description="Suma del VOR de toda la plantilla de cada equipo. Un VOR total positivo indica que el mánager ha extraído más puntos que la mediana de cada ronda; un VOR negativo indica rendimiento por debajo de lo esperado por sus picks." />
          </span>
        }
        subtitle="Quién ha sacado mayor rendimiento relativo a la posición de sus rondas."
        icon={<Award />}
        filename={`draft-vor-equipos-${season}`}
        toolbarProps={{
          onCopyText: handleCopyTeamVorText,
          isTextCopying: copyingKey === "team-vor",
        }}
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Evalúa qué mánager ha extraído más rendimiento relativo respecto al valor esperado de sus rondas, premiando los aciertos en rondas medias y tardías."
          formula="VOR Total = Suma del VOR de toda la plantilla · VOR / Pick = VOR Total ÷ nº de elecciones · Aciertos (>Med) = Picks que superan la mediana de su ronda."
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                <SortableHeader
                  label="Equipo"
                  sortKey="equipo"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamVorSortKey)}
                  meaning="Equipo fantasy evaluado por la eficiencia global de su draft."
                  formula="Nombre del mánager junto a sus puntos acumulados en la temporada."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="VOR Total"
                  sortKey="totalVor"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamVorSortKey)}
                  meaning="Balance global de valor generado por toda la plantilla respecto al valor esperado de sus rondas."
                  formula="Suma del VOR (Puntos − Mediana de su Ronda) de todos los ciclistas drafteados del equipo."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="VOR / Pick"
                  sortKey="avgVor"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamVorSortKey)}
                  meaning="Rendimiento medio sobre la mediana de ronda por cada elección del draft."
                  formula="VOR Total ÷ Número de ciclistas drafteados por el equipo."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Aciertos (>Med)"
                  sortKey="hitRate"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamVorSortKey)}
                  meaning="Proporción de elecciones de la plantilla que han superado la mediana de su ronda."
                  formula="(Picks con VOR > 0 ÷ Total de picks) × 100."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Mejor Robo"
                  sortKey="bestPick"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamVorSortKey)}
                  meaning="Ciclista del equipo que más supera la mediana de su ronda."
                  formula="Elección de la plantilla con el VOR positivo más alto (ordenado por su valor de VOR)."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Mayor Bluff"
                  sortKey="worstPick"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamVorSortKey)}
                  meaning="Ciclista del equipo que más se queda por debajo de la mediana de su ronda."
                  formula="Elección de la plantilla con el VOR negativo más pronunciado (ordenado por su valor de VOR)."
                  className="py-2.5 pl-3 pr-4"
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
              {sortedTeamVor.map((team, idx) => {
                const isMyTeam = isMyTeamFn(team.nombreEquipo, team.jugador);
                const hitRate =
                  team.picksCount > 0
                    ? Math.round((team.positiveVorCount / team.picksCount) * 100)
                    : 0;
                return (
                  <tr
                    key={team.jugador}
                    className={cn(
                      "transition-colors",
                      isMyTeam ? MY_TEAM_ROW_CLASS : "hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60"
                    )}
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {isMyTeam && <MyTeamBadge compact />}
                        <span>{team.nombreEquipo}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {team.totalPoints.toLocaleString()} pts totales
                      </div>
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-mono tabular-nums font-bold",
                        team.totalVor > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : team.totalVor < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-slate-500 dark:text-slate-400"
                      )}
                    >
                      {formatSigned(team.totalVor)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {formatSigned(team.avgVor)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {team.positiveVorCount}/{team.picksCount}{" "}
                      <span className="text-slate-400 dark:text-slate-500">({hitRate}%)</span>
                    </td>
                    <td className="py-2.5 px-3 text-xs">
                      {team.bestPick && team.bestPick.vor > 0 ? (
                        <div className="whitespace-nowrap">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {team.bestPick.ciclista}
                          </span>{" "}
                          <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                            R{team.bestPick.ronda} ({formatSigned(team.bestPick.vor, 0)})
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-xs">
                      {team.worstPick && team.worstPick.vor < 0 ? (
                        <div className="whitespace-nowrap">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {team.worstPick.ciclista}
                          </span>{" "}
                          <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400 font-semibold">
                            R{team.worstPick.ronda} ({formatSigned(team.worstPick.vor, 0)})
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ReportCard>
    </div>
  );
};
