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
import { Sparkles } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { ChartTooltip } from "../../../ui/ChartTooltip";
import { useTheme } from "../../../../lib/theme/ThemeContext";
import { MetricInfoHint } from "./MetricInfoHint";
import { MetricExplanationBox } from "./MetricExplanationBox";
import { SortableHeader } from "../../../ui/SortableHeader";
import { useTableSort, compareNumbers, compareStrings } from "../../../../hooks/useTableSort";
import type { TeamGenerationalRow } from "./useManagerStrategyData";
import { cn } from "../../../../lib/utils";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";

interface StrategyGenerationalSectionProps {
  season: string;
  seasonYear: number;
  teamGenerational: TeamGenerationalRow[];
}

export const StrategyGenerationalSection: React.FC<StrategyGenerationalSectionProps> = ({
  season,
  seasonYear,
  teamGenerational,
}) => {
  const isMyTeamFn = useIsMyTeam();
  const { isDark } = useTheme();
  const [chartUnit, setChartUnit] = useState<"pct" | "pts">("pct");
  const [copyingKey, setCopyingKey] = useState<string | null>(null);

  type GenSortKey =
    | "equipo"
    | "u25Points"
    | "primePoints"
    | "veteranPoints"
    | "avgAgeWeighted"
    | "topU25Points";
  const genSort = useTableSort<GenSortKey>("u25Points", "desc", [
    "equipo",
    "avgAgeWeighted",
  ]);

  const hasAgeData = useMemo(
    () =>
      teamGenerational.some(
        (t) => t.u25Count > 0 || t.primeCount > 0 || t.veteranCount > 0
      ),
    [teamGenerational]
  );

  const sortedGenerational = useMemo(() => {
    const dir = genSort.sortDir === "asc" ? 1 : -1;
    return [...teamGenerational].sort((a, b) => {
      if (genSort.sortKey === "avgAgeWeighted") {
        if (a.avgAgeWeighted === null && b.avgAgeWeighted !== null) return 1;
        if (b.avgAgeWeighted === null && a.avgAgeWeighted !== null) return -1;
      }
      let cmp = 0;
      switch (genSort.sortKey) {
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "u25Points":
          cmp = compareNumbers(a.u25Points, b.u25Points);
          break;
        case "primePoints":
          cmp = compareNumbers(a.primePoints, b.primePoints);
          break;
        case "veteranPoints":
          cmp = compareNumbers(a.veteranPoints, b.veteranPoints);
          break;
        case "avgAgeWeighted":
          cmp = compareNumbers(a.avgAgeWeighted ?? 0, b.avgAgeWeighted ?? 0);
          break;
        case "topU25Points":
          cmp = compareNumbers(a.topU25Points, b.topU25Points);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(b.u25Points, a.u25Points);
    });
  }, [teamGenerational, genSort.sortKey, genSort.sortDir]);

  const chartData = useMemo(() => {
    return sortedGenerational.map((t) => ({
      equipo:
        t.nombreEquipo.length > 16
          ? `${t.nombreEquipo.slice(0, 15)}…`
          : t.nombreEquipo,
      fullName: t.nombreEquipo,
      "Sub-25":
        chartUnit === "pct" ? Number(t.u25Pct.toFixed(1)) : t.u25Points,
      "26–29":
        chartUnit === "pct" ? Number(t.primePct.toFixed(1)) : t.primePoints,
      "30+":
        chartUnit === "pct" ? Number(t.veteranPct.toFixed(1)) : t.veteranPoints,
    }));
  }, [sortedGenerational, chartUnit]);

  const handleCopyText = async () => {
    try {
      setCopyingKey("gen");
      const lines = [
        `⚪ MAILLOT BLANCO DE MÁNAGERS (SUB-25) — Temporada ${season}`,
        "Puntos por tramo de edad (Sub-25 / 26-29 / 30+)",
        "",
        ...sortedGenerational.map(
          (t, i) =>
            `${i + 1}. ${t.nombreEquipo} — Sub-25: ${t.u25Points} pts (${t.u25Pct.toFixed(1)}%) | 26-29: ${t.primePoints} pts | 30+: ${t.veteranPoints} pts${t.topU25Name !== "-" ? ` | Líder Sub-25: ${t.topU25Name} (${t.topU25Points} pts)` : ""}`
        ),
      ];
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Clasificación generacional copiada al portapapeles");
    } catch {
      toast.error("No se pudo copiar el texto");
    } finally {
      setTimeout(() => setCopyingKey(null), 1200);
    }
  };

  if (!hasAgeData) {
    return (
      <EmptyState
        icon={Sparkles}
        title="Sin datos de edad disponibles"
        description="Asegúrate de que los ciclistas tengan informada su Edad o año de nacimiento (Nacido) en Elecciones o Resultados."
      />
    );
  }

  const gridStroke = isDark ? "#2f3644" : "#e2e8f0";
  const axisTickColor = isDark ? "#cbd5e1" : "#334155";
  const chartHeight = Math.max(280, teamGenerational.length * 32 + 60);

  return (
    <div className="space-y-6">
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Maillot Blanco de Mánagers (Clasificación Generacional Sub-25)</span>
            <MetricInfoHint
              description={`Divide los puntos de cada equipo en tres generaciones usando la edad en ${seasonYear}: Sub-25 (≤25 años, criterio oficial del Maillot Blanco), Plenitud (26–29 años) y Veteranos (30+ años).`}
            />
          </span>
        }
        subtitle={`Puntos aportados por Sub-25 (≤25), Plenitud (26–29) y Veteranos (30+) en ${seasonYear}.`}
        icon={<Sparkles />}
        filename={`maillot-blanco-generacional-${season}`}
        toolbarProps={{
          onCopyText: handleCopyText,
          isTextCopying: copyingKey === "gen",
        }}
        headerExtra={
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5 copy-button-ignore">
            <button
              type="button"
              onClick={() => setChartUnit("pct")}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                chartUnit === "pct"
                  ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              % Cuota
            </button>
            <button
              type="button"
              onClick={() => setChartUnit("pts")}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                chartUnit === "pts"
                  ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              Puntos
            </button>
          </div>
        }
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Premia la apuesta por el talento joven (Maillot Blanco, ciclistas ≤25 años, criterio oficial UCI/Grandes Vueltas) y muestra el equilibrio generacional de cada plantilla."
          formula={`Suma todos los puntos de la temporada de ciclistas drafteados agrupados por edad en ${seasonYear} (Sub-25: ≤25, Plenitud: 26–29, Veteranos: 30+). Edad Media* = Σ (Edad × Puntos) ÷ Puntos totales. Nota: en el Salón de la Fama, el premio 'Mejor Joven' prioriza los puntos de la clasificación oficial de Jóvenes si existen en el Excel, y si no, aplica exactamente este ranking Sub-25.`}
        />

        {/* Stacked Horizontal BarChart */}
        <div className="p-5 sm:p-6 border-b border-slate-200/80 dark:border-[#2f3644]">
          <div style={{ height: `${chartHeight}px` }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={gridStroke}
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  domain={chartUnit === "pct" ? [0, 100] : [0, "auto"]}
                  tickFormatter={(v) => (chartUnit === "pct" ? `${v}%` : String(v))}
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
                        chartUnit === "pct"
                          ? `${Number(val).toFixed(1)}%`
                          : `${Number(val).toLocaleString()} pts`
                      }
                    />
                  }
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Bar
                  dataKey="Sub-25"
                  stackId="age"
                  fill={isDark ? "#38bdf8" : "#0284c7"}
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="26–29"
                  stackId="age"
                  fill={isDark ? "#10b981" : "#059669"}
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="30+"
                  stackId="age"
                  fill={isDark ? "#f59e0b" : "#d97706"}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Ranking Table ordered by Maillot Blanco (Sub-25 pts) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                <SortableHeader
                  label="Equipo"
                  sortKey="equipo"
                  activeSortKey={genSort.sortKey}
                  sortDirection={genSort.sortDir}
                  onSort={(k) => genSort.toggleSort(k as GenSortKey)}
                  meaning="Equipo fantasy junto a la composición por franjas de edad de su plantilla."
                  formula="Nombre del equipo y número de ciclistas Sub-25, 26–29 y 30+ en plantilla."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Sub-25 (≤25)"
                  sortKey="u25Points"
                  activeSortKey={genSort.sortKey}
                  sortDirection={genSort.sortDir}
                  onSort={(k) => genSort.toggleSort(k as GenSortKey)}
                  meaning="Puntos aportados por los ciclistas jóvenes (25 años o menos). Define el Maillot Blanco de Mánagers."
                  formula={`Suma de puntos y % sobre el total conseguidos por corredores con edad ≤ 25 años en ${seasonYear}.`}
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="26–29 años"
                  sortKey="primePoints"
                  activeSortKey={genSort.sortKey}
                  sortDirection={genSort.sortDir}
                  onSort={(k) => genSort.toggleSort(k as GenSortKey)}
                  meaning="Puntos aportados por los ciclistas en plenitud deportiva (entre 26 y 29 años)."
                  formula={`Suma de puntos y % sobre el total de corredores de 26 a 29 años en ${seasonYear}.`}
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="30+ años"
                  sortKey="veteranPoints"
                  activeSortKey={genSort.sortKey}
                  sortDirection={genSort.sortDir}
                  onSort={(k) => genSort.toggleSort(k as GenSortKey)}
                  meaning="Puntos aportados por los ciclistas veteranos (30 años o más)."
                  formula={`Suma de puntos y % sobre el total de corredores con edad ≥ 30 años en ${seasonYear}.`}
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Edad Media*"
                  sortKey="avgAgeWeighted"
                  activeSortKey={genSort.sortKey}
                  sortDirection={genSort.sortDir}
                  onSort={(k) => genSort.toggleSort(k as GenSortKey)}
                  meaning="Juventud real del bloque que genera los puntos del equipo."
                  formula="Edad ponderada por puntos = Σ (Edad del ciclista × Puntos del ciclista) ÷ Puntos totales."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Mejor Sub-25"
                  sortKey="topU25Points"
                  activeSortKey={genSort.sortKey}
                  sortDirection={genSort.sortDir}
                  onSort={(k) => genSort.toggleSort(k as GenSortKey)}
                  meaning="Joven promesa que más puntos suma para este equipo en la temporada."
                  formula="Ciclista ≤ 25 años con mayor puntuación de la plantilla (ordenado por sus puntos)."
                  className="py-2.5 pl-3 pr-4"
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
              {sortedGenerational.map((row, idx) => {
                const isMyTeam = isMyTeamFn(row.nombreEquipo, row.jugador);
                return (
                <tr
                  key={row.jugador}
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
                      <span>{row.nombreEquipo}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {row.u25Count} Sub-25 · {row.primeCount} (26-29) · {row.veteranCount} (30+)
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    <div className="font-bold text-sky-700 dark:text-sky-400">
                      {row.u25Points.toLocaleString()} pts
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {row.u25Pct.toFixed(1)}%
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    <div>{row.primePoints.toLocaleString()}</div>
                    <div className="text-[11px] text-slate-400">
                      {row.primePct.toFixed(1)}%
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    <div>{row.veteranPoints.toLocaleString()}</div>
                    <div className="text-[11px] text-slate-400">
                      {row.veteranPct.toFixed(1)}%
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                    {row.avgAgeWeighted !== null
                      ? `${row.avgAgeWeighted.toFixed(1)} años`
                      : "—"}
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-xs whitespace-nowrap">
                    {row.topU25Name !== "-" ? (
                      <>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {row.topU25Name}
                        </span>{" "}
                        <span className="font-mono tabular-nums text-sky-700 dark:text-sky-400">
                          ({row.topU25Points} pts{row.topU25Age ? `, ${row.topU25Age}a` : ""})
                        </span>
                      </>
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
