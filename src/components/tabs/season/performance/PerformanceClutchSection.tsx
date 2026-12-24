import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from "recharts";
import { Flame } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { ChartTooltip } from "../../../ui/ChartTooltip";
import { useTheme } from "../../../../lib/theme/ThemeContext";
import { cn } from "../../../../lib/utils";
import { getFlagEmoji } from "../../../../lib/data-processing";
import type { GrandTourKey } from "../../../../lib/cyclingDomain";
import { MetricInfoHint } from "../../draft/strategy/MetricInfoHint";
import { MetricExplanationBox } from "../../draft/strategy/MetricExplanationBox";
import { SortableHeader } from "../../../ui/SortableHeader";
import { useTableSort, compareNumbers, compareStrings } from "../../../../hooks/useTableSort";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";
import type { CyclistClutchRow, TeamClutchRow } from "./useSeasonPerformanceData";

type ClutchTeamSortKey = "equipo" | "s1" | "s2" | "s3" | "cg" | "delta" | "clutch";
type ClutchCyclistSortKey = "ciclista" | "equipo" | "s1" | "s2" | "s3" | "cg" | "clutch";

const CLUTCH_TEAM_ASC: readonly ClutchTeamSortKey[] = ["equipo"];
const CLUTCH_CYCLIST_ASC: readonly ClutchCyclistSortKey[] = ["ciclista", "equipo"];

interface PerformanceClutchSectionProps {
  season: string;
  availableGrandTours: { key: GrandTourKey; label: string }[];
  clutchByGt: Record<
    "all" | GrandTourKey,
    {
      teams: TeamClutchRow[];
      cyclists: CyclistClutchRow[];
      totalPoints: number;
    }
  >;
}

export const PerformanceClutchSection: React.FC<PerformanceClutchSectionProps> = ({
  season,
  availableGrandTours,
  clutchByGt,
}) => {
  const { isDark } = useTheme();
  const isMyTeamFn = useIsMyTeam();
  const [selectedGt, setSelectedGt] = useState<"all" | GrandTourKey>("all");
  const [viewMode, setViewMode] = useState<"teams" | "cyclists">("teams");
  const [copying, setCopying] = useState(false);

  const teamSort = useTableSort<ClutchTeamSortKey>("clutch", "desc", CLUTCH_TEAM_ASC);
  const cyclistSort = useTableSort<ClutchCyclistSortKey>("clutch", "desc", CLUTCH_CYCLIST_ASC);

  const activeGtKey: "all" | GrandTourKey = useMemo(() => {
    if (selectedGt === "all") return "all";
    if (availableGrandTours.some((g) => g.key === selectedGt)) return selectedGt;
    return "all";
  }, [selectedGt, availableGrandTours]);

  const activeData = clutchByGt[activeGtKey];

  const sortedTeams = useMemo(() => {
    const dir = teamSort.sortDir === "asc" ? 1 : -1;
    return [...activeData.teams].sort((a, b) => {
      let cmp = 0;
      switch (teamSort.sortKey) {
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "s1":
          cmp = compareNumbers(a.week1Pts, b.week1Pts);
          break;
        case "s2":
          cmp = compareNumbers(a.week2Pts, b.week2Pts);
          break;
        case "s3":
          cmp = compareNumbers(a.week3StagePts, b.week3StagePts);
          break;
        case "cg":
          cmp = compareNumbers(a.finalClassPts, b.finalClassPts);
          break;
        case "delta":
          cmp = compareNumbers(a.stageClutchDelta, b.stageClutchDelta);
          break;
        case "clutch":
          cmp = compareNumbers(a.clutchPct, b.clutchPct) || compareNumbers(a.week3TotalPts, b.week3TotalPts);
          break;
      }
      return cmp * dir || compareNumbers(b.clutchPct, a.clutchPct);
    });
  }, [activeData.teams, teamSort.sortKey, teamSort.sortDir]);

  const sortedCyclists = useMemo(() => {
    const dir = cyclistSort.sortDir === "asc" ? 1 : -1;
    return [...activeData.cyclists].sort((a, b) => {
      let cmp = 0;
      switch (cyclistSort.sortKey) {
        case "ciclista":
          cmp = compareStrings(a.ciclista, b.ciclista);
          break;
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "s1":
          cmp = compareNumbers(a.week1Pts, b.week1Pts);
          break;
        case "s2":
          cmp = compareNumbers(a.week2Pts, b.week2Pts);
          break;
        case "s3":
          cmp = compareNumbers(a.week3StagePts, b.week3StagePts);
          break;
        case "cg":
          cmp = compareNumbers(a.finalClassPts, b.finalClassPts);
          break;
        case "clutch":
          cmp = compareNumbers(a.week3TotalPts, b.week3TotalPts) || compareNumbers(a.clutchPct, b.clutchPct);
          break;
      }
      return cmp * dir || compareNumbers(b.week3TotalPts, a.week3TotalPts);
    });
  }, [activeData.cyclists, cyclistSort.sortKey, cyclistSort.sortDir]);

  const chartData = useMemo(() => {
    return activeData.teams.map((t) => ({
      equipo:
        t.nombreEquipo.length > 16
          ? `${t.nombreEquipo.slice(0, 15)}…`
          : t.nombreEquipo,
      fullName: t.nombreEquipo,
      "Semana 1 (Et. 1–7)": Number(t.week1Pct.toFixed(1)),
      "Semana 2 (Et. 8–14)": Number(t.week2Pct.toFixed(1)),
      "Semana 3 + CG": Number(t.clutchPct.toFixed(1)),
    }));
  }, [activeData.teams]);

  const gtLabel =
    activeGtKey === "all"
      ? "Todas las Grandes Vueltas"
      : availableGrandTours.find((g) => g.key === activeGtKey)?.label || activeGtKey;

  const handleCopyText = async () => {
    try {
      setCopying(true);
      const lines =
        viewMode === "teams"
          ? [
              `🔥 FACTOR "CLUTCH" EN GRANDES VUELTAS (${gtLabel}) — ${season}`,
              "Semana 1 (Et. 1–7) vs Semana 2 (Et. 8–14) vs Semana 3 + CG/Maillots",
              "",
              ...sortedTeams.map(
                (t, i) =>
                  `${i + 1}. ${t.nombreEquipo} — Clutch S3+CG: ${t.clutchPct.toFixed(1)}% (${t.week3TotalPts} pts) | S1: ${t.week1Pts} | S2: ${t.week2Pts} | Total GV: ${t.totalGvPts} pts`
              ),
            ]
          : [
              `🔥 TOP CICLISTAS "CLUTCH" EN GV (${gtLabel}) — ${season}`,
              "",
              ...sortedCyclists.slice(0, 20).map(
                (c, i) =>
                  `${i + 1}. ${c.ciclista} (${c.nombreEquipo}) — S3+CG: ${c.week3TotalPts} pts (${c.clutchPct.toFixed(1)}%) | S1: ${c.week1Pts} | S2: ${c.week2Pts} | Total GV: ${c.totalGvPts} pts`
              ),
            ];
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Factor Clutch copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el texto");
    } finally {
      setTimeout(() => setCopying(false), 1200);
    }
  };

  const gridStroke = isDark ? "#2f3644" : "#e2e8f0";
  const axisTickColor = isDark ? "#cbd5e1" : "#334155";
  const chartHeight = Math.max(260, activeData.teams.length * 32 + 60);

  return (
    <ReportCard
      title={
        <span className="inline-flex items-center gap-2">
          <span>Factor &ldquo;Clutch&rdquo; en Grandes Vueltas</span>
          <MetricInfoHint description="Mide qué porcentaje de los puntos de Grandes Vueltas (Giro, Tour, Vuelta) se consiguen en la decisiva tercera semana (Etapas 15–21 + Clasificación General y Maillots finales) frente al arranque (Semana 1) y la mitad (Semana 2)." />
        </span>
      }
      subtitle={`Rendimiento en Semana 1 (Et. 1–7) vs. Semana 2 (Et. 8–14) vs. Semana 3 + CG · ${gtLabel}.`}
      icon={<Flame />}
      filename={`factor-clutch-gv-${activeGtKey}-${season}`}
      toolbarProps={
        activeData.totalPoints > 0
          ? { onCopyText: handleCopyText, isTextCopying: copying }
          : undefined
      }
      headerExtra={
        availableGrandTours.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 copy-button-ignore">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("teams")}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  viewMode === "teams"
                    ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                Equipos
              </button>
              <button
                type="button"
                onClick={() => setViewMode("cyclists")}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  viewMode === "cyclists"
                    ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                Ciclistas
              </button>
            </div>

            <select
              value={activeGtKey}
              onChange={(e) => setSelectedGt(e.target.value as "all" | GrandTourKey)}
              aria-label="Seleccionar Gran Vuelta"
              className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">Todas las GV ({availableGrandTours.length})</option>
              {availableGrandTours.map((gt) => (
                <option key={gt.key} value={gt.key}>
                  {gt.label}
                </option>
              ))}
            </select>
          </div>
        ) : undefined
      }
      bodyClassName="p-0"
    >
      <MetricExplanationBox
        meaning="Revela quién remata mejor las Grandes Vueltas (Giro, Tour y Vuelta): distingue los equipos y ciclistas que crecen en la tercera semana decisiva y se llevan las Generales frente a los que suman sobre todo en el arranque."
        formula="Agrupa los puntos en Grandes Vueltas en Semana 1 (Et. 1–7), Semana 2 (Et. 8–14) y Semana 3 + CG (Et. 15–21 + General y Maillots finales). Clutch % = (Puntos S3 + CG ÷ Total puntos GV) × 100 · Δ Etapas S3−S1 compara únicamente puntos de etapa."
      />

      {activeData.totalPoints === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={Flame}
            title="Aún sin resultados de Grandes Vueltas"
            description="El Factor Clutch se activará automáticamente en cuanto se carguen etapas o clasificaciones del Giro d'Italia, Tour de France o Vuelta a España."
          />
        </div>
      ) : viewMode === "teams" ? (
        <>
          <div className="p-5 sm:p-6 border-b border-slate-200/80 dark:border-[#2f3644]">
            <div style={{ height: `${chartHeight}px` }} className="w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    stroke={gridStroke}
                  />
                  <YAxis
                    type="category"
                    dataKey="equipo"
                    width={126}
                    tick={{ fill: axisTickColor, fontSize: 11, fontWeight: 600 }}
                    stroke={gridStroke}
                  />
                  <RechartsTooltip
                    content={
                      <ChartTooltip
                        labelFormatter={(_label: string, payload: any[]) =>
                          payload?.[0]?.payload?.fullName || _label
                        }
                        formatter={(val: number) => `${Number(val).toFixed(1)}%`}
                      />
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                  <Bar
                    dataKey="Semana 1 (Et. 1–7)"
                    stackId="gv"
                    fill={isDark ? "#38bdf8" : "#0284c7"}
                  />
                  <Bar
                    dataKey="Semana 2 (Et. 8–14)"
                    stackId="gv"
                    fill={isDark ? "#f59e0b" : "#d97706"}
                  />
                  <Bar
                    dataKey="Semana 3 + CG"
                    stackId="gv"
                    fill={isDark ? "#10b981" : "#059669"}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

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
                    onSort={(k) => teamSort.toggleSort(k as ClutchTeamSortKey)}
                    meaning="Equipo fantasy y total de puntos acumulados en la(s) Gran(des) Vuelta(s) seleccionada(s)."
                    formula="Suma de todos los puntos obtenidos por la plantilla en Giro, Tour y/o Vuelta."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="S1 (Et. 1–7)"
                    sortKey="s1"
                    activeSortKey={teamSort.sortKey}
                    sortDirection={teamSort.sortDir}
                    onSort={(k) => teamSort.toggleSort(k as ClutchTeamSortKey)}
                    align="right"
                    meaning="Puntos logrados en la primera semana de competición (y su porcentaje sobre el total GV)."
                    formula="Suma de puntos en las Etapas 1 a 7 (prólogo incluido)."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="S2 (Et. 8–14)"
                    sortKey="s2"
                    activeSortKey={teamSort.sortKey}
                    sortDirection={teamSort.sortDir}
                    onSort={(k) => teamSort.toggleSort(k as ClutchTeamSortKey)}
                    align="right"
                    meaning="Puntos logrados en la segunda semana de carrera (y su cuota porcentual)."
                    formula="Suma de puntos conseguidos en las Etapas 8 a 14."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="S3 (Et. 15–21)"
                    sortKey="s3"
                    activeSortKey={teamSort.sortKey}
                    sortDirection={teamSort.sortDir}
                    onSort={(k) => teamSort.toggleSort(k as ClutchTeamSortKey)}
                    align="right"
                    meaning="Puntos conseguidos únicamente en etapas de la decisiva tercera semana."
                    formula="Suma de puntos en las Etapas 15 a 21 (sin incluir las clasificaciones finales)."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="CG / Maillots"
                    sortKey="cg"
                    activeSortKey={teamSort.sortKey}
                    sortDirection={teamSort.sortDir}
                    onSort={(k) => teamSort.toggleSort(k as ClutchTeamSortKey)}
                    align="right"
                    meaning="Puntos otorgados al término de la carrera por Clasificación General y clasificaciones secundarias."
                    formula="Suma de puntos de CG final, Regularidad, Montaña y Jóvenes."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Δ Et. S3−S1"
                    sortKey="delta"
                    activeSortKey={teamSort.sortKey}
                    sortDirection={teamSort.sortDir}
                    onSort={(k) => teamSort.toggleSort(k as ClutchTeamSortKey)}
                    align="right"
                    meaning="Evolución pura en etapas entre el final y el inicio de la Gran Vuelta. Positivo = remata más fuerte."
                    formula="Puntos en Etapas 15–21 menos Puntos en Etapas 1–7 (excluye CG y maillots)."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Clutch %"
                    sortKey="clutch"
                    activeSortKey={teamSort.sortKey}
                    sortDirection={teamSort.sortDir}
                    onSort={(k) => teamSort.toggleSort(k as ClutchTeamSortKey)}
                    align="right"
                    meaning="Proporción de puntos de Gran Vuelta conseguidos en el tramo decisivo final."
                    formula="((Puntos Etapas 15–21 + Puntos CG y Maillots) ÷ Total puntos GV) × 100."
                    className="py-2.5 pl-3 pr-4"
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                {sortedTeams.map((row, idx) => {
                  const isMyTeam = isMyTeamFn(row.nombreEquipo, row.jugador);
                  return (
                  <tr
                    key={row.jugador}
                    className={cn(
                      "transition-colors",
                      isMyTeam
                        ? MY_TEAM_ROW_CLASS
                        : "hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60"
                    )}
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap flex items-center gap-1.5">
                        {isMyTeam && <MyTeamBadge compact />}
                        <span>{row.nombreEquipo}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {row.totalGvPts.toLocaleString()} pts GV
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      <div>{row.week1Pts}</div>
                      <div className="text-[10px] text-slate-400">{row.week1Pct.toFixed(0)}%</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      <div>{row.week2Pts}</div>
                      <div className="text-[10px] text-slate-400">{row.week2Pct.toFixed(0)}%</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.week3StagePts}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.finalClassPts}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-mono tabular-nums text-xs font-semibold",
                        row.stageClutchDelta > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : row.stageClutchDelta < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-slate-400"
                      )}
                    >
                      {row.stageClutchDelta > 0
                        ? `+${row.stageClutchDelta}`
                        : row.stageClutchDelta}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                      <div>{row.clutchPct.toFixed(1)}%</div>
                      <div className="text-[10px] font-normal text-slate-400">
                        {row.week3TotalPts} pts
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                <SortableHeader
                  label="Ciclista"
                  sortKey="ciclista"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as ClutchCyclistSortKey)}
                  meaning="Corredor drafteado y total de puntos acumulados en Grandes Vueltas."
                  formula="Suma total de puntos del ciclista en la(s) Gran(des) Vuelta(s) filtrada(s)."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Equipo"
                  sortKey="equipo"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as ClutchCyclistSortKey)}
                  meaning="Equipo fantasy al que pertenece el ciclista."
                  formula="Asignación oficial según las Elecciones del draft."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="S1"
                  sortKey="s1"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as ClutchCyclistSortKey)}
                  align="right"
                  meaning="Puntos de la primera semana de Gran Vuelta."
                  formula="Suma de puntos obtenidos entre las Etapas 1 y 7."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="S2"
                  sortKey="s2"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as ClutchCyclistSortKey)}
                  align="right"
                  meaning="Puntos de la segunda semana de Gran Vuelta."
                  formula="Suma de puntos obtenidos entre las Etapas 8 y 14."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Et. S3"
                  sortKey="s3"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as ClutchCyclistSortKey)}
                  align="right"
                  meaning="Puntos logrados en etapas de la tercera semana."
                  formula="Suma de puntos obtenidos entre las Etapas 15 y 21."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="CG / Mail."
                  sortKey="cg"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as ClutchCyclistSortKey)}
                  align="right"
                  meaning="Puntos por Clasificación General y maillots secundarios finales."
                  formula="Suma de puntos de CG final, Puntos, Montaña y Jóvenes."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="S3 + CG (%)"
                  sortKey="clutch"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as ClutchCyclistSortKey)}
                  align="right"
                  meaning="Total de puntos decisivos (3ª semana + clasificaciones finales) y su porcentaje Clutch."
                  formula="Puntos Et. 15–21 + CG/Maillots; porcentaje = (S3 + CG) ÷ Total GV × 100."
                  className="py-2.5 pl-3 pr-4"
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
              {sortedCyclists.slice(0, 25).map((row, idx) => {
                const isMyTeam = isMyTeamFn(row.nombreEquipo, row.jugador);
                return (
                <tr
                  key={`${row.jugador}-${row.ciclista}`}
                  className={cn(
                    "transition-colors",
                    isMyTeam
                      ? MY_TEAM_ROW_CLASS
                      : "hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60"
                  )}
                >
                  <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      {row.pais && (
                        <span className="text-sm shrink-0">{getFlagEmoji(row.pais)}</span>
                      )}
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {row.ciclista}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {row.totalGvPts} pts GV
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      {isMyTeam && <MyTeamBadge compact />}
                      <span>{row.nombreEquipo}</span>
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.week1Pts}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.week2Pts}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.week3StagePts}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.finalClassPts}
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums">
                    <div className="font-bold text-emerald-700 dark:text-emerald-400">
                      {row.week3TotalPts} pts
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {row.clutchPct.toFixed(1)}%
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </ReportCard>
  );
};
