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
import { Gauge, Scale } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { ChartTooltip } from "../../../ui/ChartTooltip";
import { useTheme } from "../../../../lib/theme/ThemeContext";
import { cn } from "../../../../lib/utils";
import { MetricInfoHint } from "../../draft/strategy/MetricInfoHint";
import { MetricExplanationBox } from "../../draft/strategy/MetricExplanationBox";
import { SortableHeader } from "../../../ui/SortableHeader";
import { useTableSort, compareNumbers, compareStrings } from "../../../../hooks/useTableSort";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";
import type {
  ParityCategoryRow,
  RaceMarginHighlight,
  TeamProjectionRow,
} from "./useSeasonPerformanceData";

type ProjSortKey = "equipo" | "current" | "projected" | "avg" | "recent5" | "led";
type ParitySortKey = "category" | "races" | "avgWinner" | "avgMargin" | "avgMarginPct" | "tightest" | "blowout";

const PROJ_ASC: readonly ProjSortKey[] = ["equipo"];
const PARITY_ASC: readonly ParitySortKey[] = ["category", "tightest"];

interface PerformanceProjectionParitySectionProps {
  season: string;
  totalCalendarRaces: number;
  completedRacesCount: number;
  progressPct: number;
  teamProjections: TeamProjectionRow[];
  parityByCategory: ParityCategoryRow[];
  overallAvgMarginPts: number;
  overallAvgMarginPct: number;
  tightestRaceOverall: RaceMarginHighlight | null;
  biggestBlowoutOverall: RaceMarginHighlight | null;
}

export const PerformanceProjectionParitySection: React.FC<
  PerformanceProjectionParitySectionProps
> = ({
  season,
  totalCalendarRaces,
  completedRacesCount,
  progressPct,
  teamProjections,
  parityByCategory,
  overallAvgMarginPts,
  overallAvgMarginPct,
  tightestRaceOverall,
  biggestBlowoutOverall,
}) => {
  const { isDark } = useTheme();
  const isMyTeamFn = useIsMyTeam();
  const [copyingKey, setCopyingKey] = useState<string | null>(null);

  const projSort = useTableSort<ProjSortKey>("projected", "desc", PROJ_ASC);
  const paritySort = useTableSort<ParitySortKey>("races", "desc", PARITY_ASC);

  const isSeasonComplete =
    totalCalendarRaces > 0 && completedRacesCount >= totalCalendarRaces;

  const sortedProjections = useMemo(() => {
    const dir = projSort.sortDir === "asc" ? 1 : -1;
    return [...teamProjections].sort((a, b) => {
      let cmp = 0;
      switch (projSort.sortKey) {
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "current":
          cmp = compareNumbers(a.currentPoints, b.currentPoints);
          break;
        case "projected":
          cmp = compareNumbers(a.projectedPoints, b.projectedPoints);
          break;
        case "avg":
          cmp = compareNumbers(a.avgPerRace, b.avgPerRace);
          break;
        case "recent5":
          cmp = compareNumbers(a.recent5Avg, b.recent5Avg);
          break;
        case "led":
          cmp = compareNumbers(a.racesLed, b.racesLed);
          break;
      }
      return cmp * dir || compareNumbers(b.projectedPoints, a.projectedPoints);
    });
  }, [teamProjections, projSort.sortKey, projSort.sortDir]);

  const sortedParity = useMemo(() => {
    const dir = paritySort.sortDir === "asc" ? 1 : -1;
    return [...parityByCategory].sort((a, b) => {
      let cmp = 0;
      switch (paritySort.sortKey) {
        case "category":
          cmp = compareStrings(a.category, b.category);
          break;
        case "races":
          cmp = compareNumbers(a.racesCount, b.racesCount);
          break;
        case "avgWinner":
          cmp = compareNumbers(a.avgWinnerPts, b.avgWinnerPts);
          break;
        case "avgMargin":
          cmp = compareNumbers(a.avgMarginPts, b.avgMarginPts);
          break;
        case "avgMarginPct":
          cmp = compareNumbers(a.avgMarginPct, b.avgMarginPct);
          break;
        case "tightest":
          cmp = compareNumbers(a.tightestMargin, b.tightestMargin);
          break;
        case "blowout":
          cmp = compareNumbers(a.biggestBlowoutMargin, b.biggestBlowoutMargin);
          break;
      }
      return cmp * dir || compareNumbers(b.racesCount, a.racesCount);
    });
  }, [parityByCategory, paritySort.sortKey, paritySort.sortDir]);

  const projectionChartData = useMemo(() => {
    return teamProjections.map((t) => ({
      equipo:
        t.nombreEquipo.length > 16
          ? `${t.nombreEquipo.slice(0, 15)}…`
          : t.nombreEquipo,
      fullName: t.nombreEquipo,
      "Puntos actuales": t.currentPoints,
      "Restante proyectado": Math.max(0, t.projectedPoints - t.currentPoints),
    }));
  }, [teamProjections]);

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

  const handleCopyProjectionText = () => {
    const lines = [
      `📈 RITMO PROYECTADO Y JORNADAS DE LÍDER — Temporada ${season}`,
      `Progreso: ${completedRacesCount}/${totalCalendarRaces} carreras (${progressPct.toFixed(0)}%)`,
      "",
      ...sortedProjections.map(
        (t, i) =>
          `${i + 1}. ${t.nombreEquipo} — Actual: ${t.currentPoints} pts | Proyección: ${t.projectedPoints} pts (${t.avgPerRace.toFixed(1)}/carr.) | Líder: ${t.racesLed} carr.`
      ),
    ];
    copyTextBlock("projection", lines.join("\n"));
  };

  const handleCopyParityText = () => {
    const lines = [
      `⚖️ PARIDAD DE LA LIGA (MARGEN MEDIO 1º VS 2º) — Temporada ${season}`,
      `Margen medio global: ${overallAvgMarginPts.toFixed(1)} pts (${overallAvgMarginPct.toFixed(1)}%)`,
      "",
      ...sortedParity.map(
        (c) =>
          `• ${c.category} (${c.racesCount} carr.): Margen medio ${c.avgMarginPts.toFixed(1)} pts (${c.avgMarginPct.toFixed(1)}%) | Más apretada: ${c.tightestRace} (${c.tightestMargin} pts)`
      ),
    ];
    copyTextBlock("parity", lines.join("\n"));
  };

  const gridStroke = isDark ? "#2f3644" : "#e2e8f0";
  const axisTickColor = isDark ? "#cbd5e1" : "#334155";
  const chartHeight = Math.max(280, teamProjections.length * 30 + 60);

  return (
    <div className="space-y-6">
      {/* 1. Ritmo Proyectado y Jornadas Vestido de Líder */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Ritmo Proyectado y Jornadas de Líder</span>
            <MetricInfoHint description="Proyecta los puntos finales de cada equipo si mantiene su ritmo medio actual hasta completar el calendario, y contabiliza cuántas carreras ha terminado cada equipo en el 1er puesto acumulado (Maillot Amarillo de la liga)." />
          </span>
        }
        subtitle={
          isSeasonComplete
            ? `Temporada completada (${completedRacesCount} carreras disputadas).`
            : `Basado en ${completedRacesCount} de ${totalCalendarRaces} carreras del calendario (${progressPct.toFixed(0)}% completado).`
        }
        icon={<Gauge />}
        filename={`ritmo-proyectado-lider-${season}`}
        toolbarProps={{
          onCopyText: handleCopyProjectionText,
          isTextCopying: copyingKey === "projection",
        }}
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Muestra cuántos puntos alcanzaría cada equipo al final de la temporada a su ritmo actual, su estado de forma reciente (últimas 5 carreras) y cuántas pruebas ha liderado la clasificación general."
          formula="Proyección = Puntos actuales × (Total carreras calendario ÷ Carreras disputadas) · Carreras Líder = nº de pruebas (en orden cronológico) tras las cuales el equipo ocupó el 1º puesto acumulado · Últ. 5 = media de puntos en las 5 carreras más recientes."
        />

        {completedRacesCount === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Gauge}
              title="Sin carreras disputadas todavía"
              description="Cuando se registre al menos una carrera terminada verás la proyección final y las jornadas de líder."
            />
          </div>
        ) : (
          <>
            <div className="p-5 sm:p-6 border-b border-slate-200/80 dark:border-[#2f3644]">
              <div style={{ height: `${chartHeight}px` }} className="w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={projectionChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={gridStroke}
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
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
                          formatter={(val: number) =>
                            `${Number(val).toLocaleString()} pts`
                          }
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                    <Bar
                      dataKey="Puntos actuales"
                      stackId="proj"
                      fill={isDark ? "#fbbf24" : "#0284c7"}
                    />
                    {!isSeasonComplete && (
                      <Bar
                        dataKey="Restante proyectado"
                        stackId="proj"
                        fill={isDark ? "#334155" : "#cbd5e1"}
                        radius={[0, 4, 4, 0]}
                      />
                    )}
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
                      activeSortKey={projSort.sortKey}
                      sortDirection={projSort.sortDir}
                      onSort={(k) => projSort.toggleSort(k as ProjSortKey)}
                      meaning="Nombre del equipo fantasy y su distancia actual respecto al líder de la general."
                      formula="Diferencia = Puntos del líder actual − Puntos actuales del equipo."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Actual"
                      sortKey="current"
                      activeSortKey={projSort.sortKey}
                      sortDirection={projSort.sortDir}
                      onSort={(k) => projSort.toggleSort(k as ProjSortKey)}
                      align="right"
                      meaning="Puntos fantasy acumulados hasta la fecha en las carreras ya terminadas."
                      formula="Suma total de puntos conseguidos en las pruebas disputadas de la temporada."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Proyección"
                      sortKey="projected"
                      activeSortKey={projSort.sortKey}
                      sortDirection={projSort.sortDir}
                      onSort={(k) => projSort.toggleSort(k as ProjSortKey)}
                      align="right"
                      meaning="Puntuación final estimada al terminar todo el calendario manteniendo el ritmo medio actual."
                      formula="Puntos actuales × (Total carreras calendario ÷ Carreras disputadas)."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Media / Carr."
                      sortKey="avg"
                      activeSortKey={projSort.sortKey}
                      sortDirection={projSort.sortDir}
                      onSort={(k) => projSort.toggleSort(k as ProjSortKey)}
                      align="right"
                      meaning="Ritmo medio de puntuación por carrera completada en la liga."
                      formula="Puntos actuales ÷ Total de carreras disputadas en el calendario."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Últ. 5"
                      sortKey="recent5"
                      activeSortKey={projSort.sortKey}
                      sortDirection={projSort.sortDir}
                      onSort={(k) => projSort.toggleSort(k as ProjSortKey)}
                      align="right"
                      meaning="Inercia reciente del equipo: verde si supera su media en >5%, rojo si está por debajo."
                      formula="Media de puntos obtenidos en las 5 carreras disputadas más recientes."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Carr. de Líder"
                      sortKey="led"
                      activeSortKey={projSort.sortKey}
                      sortDirection={projSort.sortDir}
                      onSort={(k) => projSort.toggleSort(k as ProjSortKey)}
                      align="right"
                      meaning="Cuántas carreras ha terminado el equipo vestido con el Maillot Amarillo de líder general."
                      formula="Recuento de jornadas (en orden cronológico) tras las que ocupó el 1er puesto acumulado (y % del total)."
                      className="py-2.5 pl-3 pr-4"
                    />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                  {sortedProjections.map((row, idx) => {
                    const trendUp = row.recent5Avg > row.avgPerRace * 1.05;
                    const trendDown = row.recent5Avg < row.avgPerRace * 0.95;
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
                          {row.gapToLeader > 0 ? (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              −{row.gapToLeader.toLocaleString()} pts del líder
                            </div>
                          ) : (
                            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                              Líder actual
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                          {row.currentPoints.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-sky-700 dark:text-sky-400">
                          {row.projectedPoints.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                          {row.avgPerRace.toFixed(1)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 px-3 text-right font-mono tabular-nums text-xs font-semibold",
                            trendUp
                              ? "text-emerald-600 dark:text-emerald-400"
                              : trendDown
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-slate-600 dark:text-slate-300"
                          )}
                        >
                          {row.recent5Avg.toFixed(1)}
                        </td>
                        <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums">
                          {row.racesLed > 0 ? (
                            <span className="font-bold text-amber-700 dark:text-amber-300">
                              {row.racesLed}{" "}
                              <span className="text-[11px] font-normal text-slate-400">
                                ({row.racesLedPct.toFixed(0)}%)
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </ReportCard>

      {/* 2. Paridad de la Liga por Categoría */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Paridad de la Liga por Categoría</span>
            <MetricInfoHint description="Mide lo reñidas que son las carreras en cada categoría calculando la diferencia media entre el 1er y el 2º equipo de cada prueba. Un margen pequeño indica máxima igualdad; uno grande indica victorias holgadas." />
          </span>
        }
        subtitle={`Margen medio de victoria (1º vs 2º): ${overallAvgMarginPts.toFixed(1)} pts (${overallAvgMarginPct.toFixed(1)}%).`}
        icon={<Scale />}
        filename={`paridad-liga-${season}`}
        toolbarProps={
          parityByCategory.length > 0
            ? {
                onCopyText: handleCopyParityText,
                isTextCopying: copyingKey === "parity",
              }
            : undefined
        }
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Mide la igualdad competitiva de la liga en cada tipo de carrera: cuanto menor es el margen entre el 1º y el 2º equipo, más disputadas y abiertas son las victorias."
          formula="En cada carrera disputada con ≥2 equipos puntuando: Margen = Puntos del 1º − Puntos del 2º · Margen % = (Margen ÷ Puntos del 1º) × 100. Se agrupa por categoría (Grandes Vueltas, Monumentos, WorldTour, ProSeries, etc.)."
        />

        {parityByCategory.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Scale}
              title="Sin datos suficientes de paridad"
              description="Se necesitan carreras completadas con al menos dos equipos puntuando para calcular márgenes de victoria."
            />
          </div>
        ) : (
          <>
            {(tightestRaceOverall || biggestBlowoutOverall) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-[#2f3644] border-b border-slate-200/80 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24]">
                {tightestRaceOverall && (
                  <div className="px-5 py-3.5 text-xs">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Victoria Más Apretada
                    </div>
                    <div className="mt-1 font-bold text-sm text-slate-900 dark:text-slate-100">
                      {tightestRaceOverall.raceName}{" "}
                      <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        ({tightestRaceOverall.marginPts === 0
                          ? "Empate"
                          : `+${tightestRaceOverall.marginPts} pts`})
                      </span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                      {tightestRaceOverall.winnerTeam} ({tightestRaceOverall.winnerPts}) vs{" "}
                      {tightestRaceOverall.runnerUpTeam} ({tightestRaceOverall.runnerUpPts})
                    </div>
                  </div>
                )}

                {biggestBlowoutOverall && (
                  <div className="px-5 py-3.5 text-xs">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      Mayor Diferencia en una Carrera
                    </div>
                    <div className="mt-1 font-bold text-sm text-slate-900 dark:text-slate-100">
                      {biggestBlowoutOverall.raceName}{" "}
                      <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        (+{biggestBlowoutOverall.marginPts} pts)
                      </span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                      {biggestBlowoutOverall.winnerTeam} ({biggestBlowoutOverall.winnerPts}) vs{" "}
                      {biggestBlowoutOverall.runnerUpTeam} ({biggestBlowoutOverall.runnerUpPts})
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <SortableHeader
                      label="Categoría"
                      sortKey="category"
                      activeSortKey={paritySort.sortKey}
                      sortDirection={paritySort.sortDir}
                      onSort={(k) => paritySort.toggleSort(k as ParitySortKey)}
                      meaning="Agrupación oficial del calendario ciclista (Grandes Vueltas, Monumentos, UWT, Pro, etc.)."
                      formula="Categoría oficial definida en el archivo de Carreras."
                      className="py-2.5 pl-4 pr-3"
                    />
                    <SortableHeader
                      label="Carreras"
                      sortKey="races"
                      activeSortKey={paritySort.sortKey}
                      sortDirection={paritySort.sortDir}
                      onSort={(k) => paritySort.toggleSort(k as ParitySortKey)}
                      align="right"
                      meaning="Número de pruebas terminadas de esta categoría incluidas en el análisis."
                      formula="Recuento de carreras completadas con al menos 2 equipos puntuando."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Pts Medios 1º"
                      sortKey="avgWinner"
                      activeSortKey={paritySort.sortKey}
                      sortDirection={paritySort.sortDir}
                      onSort={(k) => paritySort.toggleSort(k as ParitySortKey)}
                      align="right"
                      meaning="Puntuación media que suele necesitar un equipo para ganar una prueba de esta categoría."
                      formula="Media aritmética de los puntos del equipo ganador en las carreras de esta categoría."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Margen Medio"
                      sortKey="avgMargin"
                      activeSortKey={paritySort.sortKey}
                      sortDirection={paritySort.sortDir}
                      onSort={(k) => paritySort.toggleSort(k as ParitySortKey)}
                      align="right"
                      meaning="Diferencia media en puntos entre el 1er y el 2º equipo en esta categoría."
                      formula="Media de (Puntos del 1º − Puntos del 2º) en todas las pruebas de la categoría."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Margen %"
                      sortKey="avgMarginPct"
                      activeSortKey={paritySort.sortKey}
                      sortDirection={paritySort.sortDir}
                      onSort={(k) => paritySort.toggleSort(k as ParitySortKey)}
                      align="right"
                      meaning="Margen relativo respecto a la puntuación del ganador (permite comparar categorías de distinto bote)."
                      formula="Media de ((Puntos 1º − Puntos 2º) ÷ Puntos 1º) × 100."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Más Apretada"
                      sortKey="tightest"
                      activeSortKey={paritySort.sortKey}
                      sortDirection={paritySort.sortDir}
                      onSort={(k) => paritySort.toggleSort(k as ParitySortKey)}
                      meaning="Carrera de esta categoría que se resolvió por menor diferencia entre 1º y 2º."
                      formula="Prueba con el valor mínimo de (Puntos 1º − Puntos 2º) dentro de la categoría."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label="Mayor Ventaja"
                      sortKey="blowout"
                      activeSortKey={paritySort.sortKey}
                      sortDirection={paritySort.sortDir}
                      onSort={(k) => paritySort.toggleSort(k as ParitySortKey)}
                      meaning="Carrera de esta categoría donde el ganador sacó mayor renta al segundo."
                      formula="Prueba con el valor máximo de (Puntos 1º − Puntos 2º) dentro de la categoría."
                      className="py-2.5 pl-3 pr-4"
                    />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                  {sortedParity.map((row) => (
                    <tr
                      key={row.category}
                      className="hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors"
                    >
                      <td className="py-2.5 pl-4 pr-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {row.category}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                        {row.racesCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                        {row.avgWinnerPts.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                        {row.avgMarginPts.toFixed(1)} pts
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                        {row.avgMarginPct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {row.tightestRace}
                        </span>{" "}
                        <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          ({row.tightestMargin === 0 ? "0" : `+${row.tightestMargin}`})
                        </span>
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-xs whitespace-nowrap">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {row.biggestBlowoutRace}
                        </span>{" "}
                        <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                          (+{row.biggestBlowoutMargin})
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </ReportCard>
    </div>
  );
};
