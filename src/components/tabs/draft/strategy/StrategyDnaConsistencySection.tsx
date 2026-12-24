import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
} from "recharts";
import { Compass, ShieldCheck, Activity } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { ChartTooltip } from "../../../ui/ChartTooltip";
import { useTheme } from "../../../../lib/theme/ThemeContext";
import { cn } from "../../../../lib/utils";
import { MetricInfoHint } from "./MetricInfoHint";
import { MetricExplanationBox } from "./MetricExplanationBox";
import { SortableHeader } from "../../../ui/SortableHeader";
import { useTableSort, compareNumbers, compareStrings } from "../../../../hooks/useTableSort";
import type {
  TeamConcentrationRow,
  TeamConsistencyRow,
  TeamDnaBreakdown,
} from "./useManagerStrategyData";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";

interface StrategyDnaConsistencySectionProps {
  season: string;
  teamDnaList: TeamDnaBreakdown[];
  leagueDnaAverage: TeamDnaBreakdown;
  teamConcentration: TeamConcentrationRow[];
  teamConsistency: TeamConsistencyRow[];
  leagueMedianCv: number;
}

export const StrategyDnaConsistencySection: React.FC<StrategyDnaConsistencySectionProps> = ({
  season,
  teamDnaList,
  leagueDnaAverage,
  teamConcentration,
  teamConsistency,
  leagueMedianCv,
}) => {
  const isMyTeamFn = useIsMyTeam();
  const { isDark } = useTheme();
  const [dnaMode, setDnaMode] = useState<"specialty" | "scoring">("specialty");
  const [primaryTeamKey, setPrimaryTeamKey] = useState<string>(
    teamDnaList[0]?.jugador || ""
  );
  const [compareTeamKey, setCompareTeamKey] = useState<string>("__LEAGUE_AVG__");
  const [copyingKey, setCopyingKey] = useState<string | null>(null);

  type DnaSortKey = "axis" | "primary" | "compare" | "diff";
  const dnaSort = useTableSort<DnaSortKey>("primary", "desc", ["axis"]);

  type ConcSortKey =
    | "equipo"
    | "top1Name"
    | "top1Pct"
    | "top3Pct"
    | "hhi"
    | "effectiveLeaders"
    | "profile"
    | "totalPoints";
  const concSort = useTableSort<ConcSortKey>("hhi", "asc", [
    "equipo",
    "top1Name",
    "hhi",
    "profile",
  ]);

  type ConsSortKey =
    | "equipo"
    | "meanPerRace"
    | "stdDev"
    | "cv"
    | "scoringRate"
    | "maxRacePoints"
    | "bestRaceSharePct"
    | "profile";
  const consSort = useTableSort<ConsSortKey>("cv", "asc", [
    "equipo",
    "cv",
    "profile",
  ]);

  const effectivePrimaryKey = useMemo(() => {
    if (teamDnaList.some((t) => t.jugador === primaryTeamKey)) return primaryTeamKey;
    return teamDnaList[0]?.jugador || "";
  }, [teamDnaList, primaryTeamKey]);

  const primaryTeam = useMemo(
    () => teamDnaList.find((t) => t.jugador === effectivePrimaryKey) || teamDnaList[0],
    [teamDnaList, effectivePrimaryKey]
  );

  const compareTeam = useMemo(() => {
    if (compareTeamKey === "__LEAGUE_AVG__") return leagueDnaAverage;
    return teamDnaList.find((t) => t.jugador === compareTeamKey) || leagueDnaAverage;
  }, [teamDnaList, compareTeamKey, leagueDnaAverage]);

  const radarData = useMemo(() => {
    if (!primaryTeam) return [];
    if (dnaMode === "specialty") {
      return [
        {
          axis: "Grandes Vueltas",
          primary: Number(primaryTeam.grandesVueltasPct.toFixed(1)),
          compare: Number(compareTeam.grandesVueltasPct.toFixed(1)),
          primaryPts: primaryTeam.grandesVueltasPts,
          comparePts: compareTeam.grandesVueltasPts,
        },
        {
          axis: "Monumentos",
          primary: Number(primaryTeam.monumentosPct.toFixed(1)),
          compare: Number(compareTeam.monumentosPct.toFixed(1)),
          primaryPts: primaryTeam.monumentosPts,
          comparePts: compareTeam.monumentosPts,
        },
        {
          axis: "Clásicas 1.x",
          primary: Number(primaryTeam.clasicasPct.toFixed(1)),
          compare: Number(compareTeam.clasicasPct.toFixed(1)),
          primaryPts: primaryTeam.clasicasPts,
          comparePts: compareTeam.clasicasPts,
        },
        {
          axis: "Vueltas 1 Sem.",
          primary: Number(primaryTeam.vueltasPct.toFixed(1)),
          compare: Number(compareTeam.vueltasPct.toFixed(1)),
          primaryPts: primaryTeam.vueltasPts,
          comparePts: compareTeam.vueltasPts,
        },
      ];
    }
    return [
      {
        axis: "Etapas",
        primary: Number(primaryTeam.etapasPct.toFixed(1)),
        compare: Number(compareTeam.etapasPct.toFixed(1)),
        primaryPts: primaryTeam.etapasPts,
        comparePts: compareTeam.etapasPts,
      },
      {
        axis: "Generales (CG)",
        primary: Number(primaryTeam.generalesPct.toFixed(1)),
        compare: Number(compareTeam.generalesPct.toFixed(1)),
        primaryPts: primaryTeam.generalesPts,
        comparePts: compareTeam.generalesPts,
      },
      {
        axis: "Clásicas 1 Día",
        primary: Number(primaryTeam.clasicasDiaPct.toFixed(1)),
        compare: Number(compareTeam.clasicasDiaPct.toFixed(1)),
        primaryPts: primaryTeam.clasicasDiaPts,
        comparePts: compareTeam.clasicasDiaPts,
      },
      {
        axis: "Maillots / Sec.",
        primary: Number(primaryTeam.maillotsPct.toFixed(1)),
        compare: Number(compareTeam.maillotsPct.toFixed(1)),
        primaryPts: primaryTeam.maillotsPts,
        comparePts: compareTeam.maillotsPts,
      },
    ];
  }, [primaryTeam, compareTeam, dnaMode]);

  const sortedRadarRows = useMemo(() => {
    const dir = dnaSort.sortDir === "asc" ? 1 : -1;
    return [...radarData].sort((a, b) => {
      let cmp = 0;
      switch (dnaSort.sortKey) {
        case "axis":
          cmp = compareStrings(a.axis, b.axis);
          break;
        case "primary":
          cmp = compareNumbers(a.primary, b.primary);
          break;
        case "compare":
          cmp = compareNumbers(a.compare, b.compare);
          break;
        case "diff":
          cmp = compareNumbers(a.primary - a.compare, b.primary - b.compare);
          break;
      }
      return cmp * dir;
    });
  }, [radarData, dnaSort.sortKey, dnaSort.sortDir]);

  const sortedConcentration = useMemo(() => {
    const dir = concSort.sortDir === "asc" ? 1 : -1;
    return [...teamConcentration].sort((a, b) => {
      let cmp = 0;
      switch (concSort.sortKey) {
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "top1Name":
          cmp = compareStrings(a.top1Name, b.top1Name);
          break;
        case "top1Pct":
          cmp = compareNumbers(a.top1Pct, b.top1Pct);
          break;
        case "top3Pct":
          cmp = compareNumbers(a.top3Pct, b.top3Pct);
          break;
        case "hhi":
          cmp = compareNumbers(a.hhi, b.hhi);
          break;
        case "effectiveLeaders":
          cmp = compareNumbers(a.effectiveLeaders, b.effectiveLeaders);
          break;
        case "profile":
          cmp = compareStrings(a.profile, b.profile);
          break;
        case "totalPoints":
          cmp = compareNumbers(a.totalPoints, b.totalPoints);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(a.hhi, b.hhi);
    });
  }, [teamConcentration, concSort.sortKey, concSort.sortDir]);

  const sortedConsistency = useMemo(() => {
    const dir = consSort.sortDir === "asc" ? 1 : -1;
    return [...teamConsistency].sort((a, b) => {
      if (consSort.sortKey === "cv") {
        if (a.totalPoints === 0 && b.totalPoints > 0) return 1;
        if (b.totalPoints === 0 && a.totalPoints > 0) return -1;
      }
      let cmp = 0;
      switch (consSort.sortKey) {
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "meanPerRace":
          cmp = compareNumbers(a.meanPerRace, b.meanPerRace);
          break;
        case "stdDev":
          cmp = compareNumbers(a.stdDev, b.stdDev);
          break;
        case "cv":
          cmp = compareNumbers(a.cv, b.cv);
          break;
        case "scoringRate":
          cmp = compareNumbers(a.scoringRate, b.scoringRate) || compareNumbers(a.scoringRaces, b.scoringRaces);
          break;
        case "maxRacePoints":
          cmp = compareNumbers(a.maxRacePoints, b.maxRacePoints);
          break;
        case "bestRaceSharePct":
          cmp = compareNumbers(a.bestRaceSharePct, b.bestRaceSharePct);
          break;
        case "profile":
          cmp = compareStrings(a.profile, b.profile);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(b.meanPerRace, a.meanPerRace);
    });
  }, [teamConsistency, consSort.sortKey, consSort.sortDir]);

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

  const handleCopyDnaText = () => {
    if (!primaryTeam) return;
    const modeLabel =
      dnaMode === "specialty" ? "Especialidad de Carrera" : "Tipo de Puntuación";
    const lines = [
      `🧭 ADN DEL EQUIPO (${modeLabel}) — Temporada ${season}`,
      `${primaryTeam.nombreEquipo} vs ${compareTeam.nombreEquipo}`,
      "",
      ...radarData.map(
        (d) =>
          `• ${d.axis}: ${primaryTeam.nombreEquipo} ${d.primary}% (${d.primaryPts} pts) | ${compareTeam.nombreEquipo} ${d.compare}%`
      ),
    ];
    copyTextBlock("dna", lines.join("\n"));
  };

  const handleCopyConcentrationText = () => {
    const lines = [
      `🛡️ ÍNDICE DE DEPENDENCIA / CONCENTRACIÓN (HHI) — Temporada ${season}`,
      "Ordenado de bloque más sólido a mayor dependencia de un líder",
      "",
      ...sortedConcentration.map(
        (t, i) =>
          `${i + 1}. ${t.nombreEquipo} [${t.profile}] — Top-1: ${t.top1Pct.toFixed(1)}% (${t.top1Name}) | Top-3: ${t.top3Pct.toFixed(1)}% | HHI: ${t.hhi}`
      ),
    ];
    copyTextBlock("concentration", lines.join("\n"));
  };

  const handleCopyConsistencyText = () => {
    const lines = [
      `📈 REGULARIDAD VS EXPLOSIVIDAD (CV por carrera) — Temporada ${season}`,
      `Mediana liga CV: ${leagueMedianCv.toFixed(0)}% (menor CV = más regular / Diésel)`,
      "",
      ...sortedConsistency.map(
        (t, i) =>
          `${i + 1}. ${t.nombreEquipo} [${t.profile}] — CV: ${t.cv.toFixed(0)}% | Media: ${t.meanPerRace.toFixed(1)} pts/carrera | Puntúa en ${t.scoringRaces}/${t.racesTotal} | Pico: ${t.maxRacePoints} pts (${t.maxRaceName})`
      ),
    ];
    copyTextBlock("consistency", lines.join("\n"));
  };

  if (teamDnaList.length === 0) {
    return (
      <EmptyState
        icon={Compass}
        title="Sin puntuaciones todavía"
        description="Cuando haya resultados cargados podrás inspeccionar el ADN, la dependencia y la regularidad de cada equipo."
      />
    );
  }

  const gridStroke = isDark ? "#2f3644" : "#e2e8f0";
  const axisTickColor = isDark ? "#cbd5e1" : "#334155";
  const primaryColor = isDark ? "#fbbf24" : "#0284c7";
  const compareColor = isDark ? "#38bdf8" : "#64748b";

  return (
    <div className="space-y-6">
      {/* 1. ADN del Equipo (Radar Chart) */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>ADN del Equipo</span>
            <MetricInfoHint description="Distribución porcentual de los puntos de un equipo según el tipo de carrera (Grandes Vueltas, Monumentos, Clásicas 1.x y Vueltas de 1 semana) o según el origen de los puntos (Etapas, Generales CG, Clásicas de 1 día y Maillots secundarios)." />
          </span>
        }
        subtitle="Compara el perfil táctico de cualquier equipo frente a la media de la liga o un rival."
        icon={<Compass />}
        filename={`adn-equipo-${dnaMode}-${season}`}
        toolbarProps={{
          onCopyText: handleCopyDnaText,
          isTextCopying: copyingKey === "dna",
        }}
        headerExtra={
          <div className="flex flex-wrap items-center gap-2 copy-button-ignore">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5">
              <button
                type="button"
                onClick={() => setDnaMode("specialty")}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  dnaMode === "specialty"
                    ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                Tipo de Carrera
              </button>
              <button
                type="button"
                onClick={() => setDnaMode("scoring")}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  dnaMode === "scoring"
                    ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                Tipo de Puntos
              </button>
            </div>

            <select
              value={effectivePrimaryKey}
              onChange={(e) => setPrimaryTeamKey(e.target.value)}
              aria-label="Equipo principal"
              className="h-8 max-w-[165px] rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            >
              {teamDnaList.map((t) => (
                <option key={t.jugador} value={t.jugador}>
                  {t.nombreEquipo}
                </option>
              ))}
            </select>

            <span className="text-xs text-slate-400 font-medium">vs</span>

            <select
              value={compareTeamKey}
              onChange={(e) => setCompareTeamKey(e.target.value)}
              aria-label="Equipo a comparar"
              className="h-8 max-w-[165px] rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            >
              <option value="__LEAGUE_AVG__">Media de la Liga</option>
              {teamDnaList
                .filter((t) => t.jugador !== effectivePrimaryKey)
                .map((t) => (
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
          meaning="Muestra el perfil táctico del equipo: si puntúa sobre todo en Grandes Vueltas, Monumentos, Clásicas 1.x o Vueltas de 1 semana, y si sus puntos llegan por Etapas, Generales (CG), Clásicas de 1 día o Maillots."
          formula="% por eje = (Puntos del equipo en esa categoría ÷ Puntos totales del equipo) × 100, superpuesto contra la Media de la Liga o el rival seleccionado."
        />
        <div className="p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 h-[310px] sm:h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                <PolarGrid stroke={gridStroke} />
                <PolarAngleAxis
                  dataKey="axis"
                  tick={{ fill: axisTickColor, fontSize: 12, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, "auto"]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: isDark ? "#64748b" : "#94a3b8", fontSize: 10 }}
                  axisLine={false}
                />
                <Radar
                  name={primaryTeam?.nombreEquipo || "Equipo"}
                  dataKey="primary"
                  stroke={primaryColor}
                  fill={primaryColor}
                  fillOpacity={0.28}
                  strokeWidth={2.5}
                />
                <Radar
                  name={compareTeam.nombreEquipo}
                  dataKey="compare"
                  stroke={compareColor}
                  fill={compareColor}
                  fillOpacity={0.14}
                  strokeWidth={2}
                  strokeDasharray={compareTeamKey === "__LEAGUE_AVG__" ? "4 4" : undefined}
                />
                <RechartsTooltip
                  content={
                    <ChartTooltip
                      formatter={(val: number) => `${Number(val).toFixed(1)}%`}
                    />
                  }
                />
                <Legend
                  wrapperStyle={{
                    fontSize: "12px",
                    paddingTop: "8px",
                    color: axisTickColor,
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-5">
            <div className="border border-slate-200 dark:border-[#2f3644] rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#21252f] border-b border-slate-200 dark:border-[#2f3644] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <SortableHeader
                      label="Eje"
                      sortKey="axis"
                      activeSortKey={dnaSort.sortKey}
                      sortDirection={dnaSort.sortDir}
                      onSort={(k) => dnaSort.toggleSort(k as DnaSortKey)}
                      meaning="Categoría táctica analizada en el gráfico radar (tipo de carrera o tipo de puntuación)."
                      formula="Agrupa los puntos del equipo en los 4 ejes seleccionados."
                      className="py-2.5 px-3"
                    />
                    <SortableHeader
                      label={primaryTeam?.nombreEquipo || "Equipo"}
                      sortKey="primary"
                      activeSortKey={dnaSort.sortKey}
                      sortDirection={dnaSort.sortDir}
                      onSort={(k) => dnaSort.toggleSort(k as DnaSortKey)}
                      meaning="Porcentaje y volumen de puntos que el equipo principal obtiene en este eje."
                      formula="(Puntos del equipo en este eje ÷ Puntos totales del equipo) × 100."
                      align="right"
                      className="py-2.5 px-3 max-w-[130px]"
                    />
                    <SortableHeader
                      label={compareTeamKey === "__LEAGUE_AVG__" ? "Liga" : compareTeam.nombreEquipo}
                      sortKey="compare"
                      activeSortKey={dnaSort.sortKey}
                      sortDirection={dnaSort.sortDir}
                      onSort={(k) => dnaSort.toggleSort(k as DnaSortKey)}
                      meaning="Porcentaje de referencia de la Media de la Liga o del rival elegido."
                      formula="(Puntos de referencia en este eje ÷ Puntos totales de referencia) × 100."
                      align="right"
                      className="py-2.5 px-3 max-w-[130px]"
                    />
                    <SortableHeader
                      label="Dif."
                      sortKey="diff"
                      activeSortKey={dnaSort.sortKey}
                      sortDirection={dnaSort.sortDir}
                      onSort={(k) => dnaSort.toggleSort(k as DnaSortKey)}
                      meaning="Ventaja o déficit porcentual del equipo principal frente a la referencia."
                      formula="% del equipo principal − % de la referencia (en puntos porcentuales)."
                      align="right"
                      className="py-2.5 px-3"
                    />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#262c38]">
                  {sortedRadarRows.map((row) => {
                    const diff = row.primary - row.compare;
                    return (
                      <tr key={row.axis} className="hover:bg-slate-50/80 dark:hover:bg-[#21252f]/50">
                        <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                          {row.axis}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          <div className="font-bold text-slate-900 dark:text-slate-100">
                            {row.primary.toFixed(1)}%
                          </div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500">
                            {row.primaryPts} pts
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {row.compare.toFixed(1)}%
                        </td>
                        <td
                          className={cn(
                            "py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-xs",
                            diff > 2
                              ? "text-emerald-600 dark:text-emerald-400"
                              : diff < -2
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-slate-400"
                          )}
                        >
                          {diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2.5">
              Base del cálculo: {primaryTeam?.totalPoints.toLocaleString()} pts asignados a{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {primaryTeam?.nombreEquipo}
              </span>
              .
            </p>
          </div>
        </div>
        </div>
      </ReportCard>

      {/* 2. Índice de Dependencia / Concentración */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Índice de Dependencia y Concentración</span>
            <MetricInfoHint description="Mide si un equipo depende de un solo crack o funciona como bloque. HHI (Herfindahl-Hirschman) va de 0 a 10.000: cuanto más bajo, más repartidos están los puntos. 'Líderes Efectivos' (10.000 / HHI) estima cuántos ciclistas equivalentes sostienen la puntuación del equipo." />
          </span>
        }
        subtitle="Peso del Top-1 y Top-3 de la plantilla e índice Herfindahl (HHI)."
        icon={<ShieldCheck />}
        filename={`dependencia-concentracion-${season}`}
        toolbarProps={{
          onCopyText: handleCopyConcentrationText,
          isTextCopying: copyingKey === "concentration",
        }}
        headerExtra={
          <select
            value={
              ["hhi", "top1Pct", "top3Pct", "totalPoints"].includes(concSort.sortKey)
                ? concSort.sortKey
                : "__custom__"
            }
            onChange={(e) => {
              const val = e.target.value as "hhi" | "top1Pct" | "top3Pct" | "totalPoints";
              concSort.setSortKey(val);
              concSort.setSortDir(val === "hhi" ? "asc" : "desc");
            }}
            aria-label="Ordenar concentración"
            className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 copy-button-ignore"
          >
            <option value="hhi">Ordenar: Más bloque (HHI ↑)</option>
            <option value="top1Pct">Ordenar: Mayor Top-1 %</option>
            <option value="top3Pct">Ordenar: Mayor Top-3 %</option>
            <option value="totalPoints">Ordenar: Puntos totales</option>
            {!["hhi", "top1Pct", "top3Pct", "totalPoints"].includes(concSort.sortKey) && (
              <option value="__custom__" disabled>
                Orden por cabecera
              </option>
            )}
          </select>
        }
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Mide si un equipo funciona como Bloque Sólido (muchos ciclistas aportando) o es Dependiente de Líder (gran parte de los puntos recae en 1 o 2 estrellas)."
          formula="Top-1 % y Top-3 % = cuota del mejor y los 3 mejores ciclistas · HHI = Σ (% de cada ciclista)² (0–10.000; <1.050 Bloque Sólido, >1.650 Dependiente) · Núcleo Ef. = 10.000 ÷ HHI."
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                <SortableHeader
                  label="Equipo"
                  sortKey="equipo"
                  activeSortKey={concSort.sortKey}
                  sortDirection={concSort.sortDir}
                  onSort={(k) => concSort.toggleSort(k as ConcSortKey)}
                  meaning="Equipo fantasy junto a cuántos ciclistas de su plantilla han puntuado y su total de puntos."
                  formula="Nombre del equipo, anotadores activos sobre plantilla total y suma de puntos."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Líder (Top-1)"
                  sortKey="top1Name"
                  activeSortKey={concSort.sortKey}
                  sortDirection={concSort.sortDir}
                  onSort={(k) => concSort.toggleSort(k as ConcSortKey)}
                  meaning="Ciclista que más puntos aporta individualmente a este equipo."
                  formula="Corredor de la plantilla con el mayor total de puntos en la temporada."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Top-1 %"
                  sortKey="top1Pct"
                  activeSortKey={concSort.sortKey}
                  sortDirection={concSort.sortDir}
                  onSort={(k) => concSort.toggleSort(k as ConcSortKey)}
                  meaning="Peso que tiene el mejor ciclista sobre toda la puntuación del equipo."
                  formula="(Puntos del mejor ciclista ÷ Puntos totales del equipo) × 100."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Top-3 %"
                  sortKey="top3Pct"
                  activeSortKey={concSort.sortKey}
                  sortDirection={concSort.sortDir}
                  onSort={(k) => concSort.toggleSort(k as ConcSortKey)}
                  meaning="Concentración de puntos en el tridente principal del equipo."
                  formula="(Suma de puntos de los 3 mejores ciclistas ÷ Puntos totales del equipo) × 100."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="HHI"
                  sortKey="hhi"
                  activeSortKey={concSort.sortKey}
                  sortDirection={concSort.sortDir}
                  onSort={(k) => concSort.toggleSort(k as ConcSortKey)}
                  meaning="Índice Herfindahl-Hirschman de concentración (0–10.000). Cuanto más bajo, más repartido es el bloque."
                  formula="HHI = Σ (% de cuota de cada ciclista)². <1.050 Bloque Sólido; >1.650 Dependiente de Líder."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Núcleo Ef."
                  sortKey="effectiveLeaders"
                  activeSortKey={concSort.sortKey}
                  sortDirection={concSort.sortDir}
                  onSort={(k) => concSort.toggleSort(k as ConcSortKey)}
                  meaning="Número efectivo de corredores que sostienen la puntuación del equipo."
                  formula="10.000 ÷ HHI. Cuanto mayor sea el valor, mayor profundidad de plantilla."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Perfil"
                  sortKey="profile"
                  activeSortKey={concSort.sortKey}
                  sortDirection={concSort.sortDir}
                  onSort={(k) => concSort.toggleSort(k as ConcSortKey)}
                  meaning="Clasificación táctica según el grado de concentración de puntos."
                  formula="Bloque Sólido (HHI < 1.050), Equilibrado (1.050–1.650) o Dependiente de Líder (> 1.650)."
                  className="py-2.5 pl-3 pr-4"
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
              {sortedConcentration.map((row, idx) => {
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
                      {row.scoringCyclists}/{row.rosterSize} anotan · {row.totalPoints.toLocaleString()} pts
                    </div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {row.top1Name}
                    </span>{" "}
                    <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      ({row.top1Points} pts)
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {row.top1Pct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {row.top3Pct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                    {row.hhi.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                    {row.effectiveLeaders.toFixed(1)}
                  </td>
                  <td
                    className={cn(
                      "py-2.5 pl-3 pr-4 text-xs font-semibold whitespace-nowrap",
                      row.profile === "Bloque Sólido"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : row.profile === "Dependiente de Líder"
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-slate-600 dark:text-slate-400"
                    )}
                  >
                    {row.profile}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ReportCard>

      {/* 3. Regularidad vs. Explosividad */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Regularidad vs. Explosividad</span>
            <MetricInfoHint description="Analiza la variabilidad de puntos de cada equipo carrera a carrera. El Coeficiente de Variación (CV = Desviación Estándar / Media × 100) distingue equipos 'Diésel' (puntúan de forma constante, CV bajo) de equipos 'Francotirador' (alternan ceros con grandes picos, CV alto)." />
          </span>
        }
        subtitle={`Desviación estándar y coeficiente de variación (CV) frente a la mediana de la liga (${leagueMedianCv.toFixed(0)}%).`}
        icon={<Activity />}
        filename={`regularidad-explosividad-${season}`}
        toolbarProps={{
          onCopyText: handleCopyConsistencyText,
          isTextCopying: copyingKey === "consistency",
        }}
        headerExtra={
          <select
            value={
              ["cv", "meanPerRace", "scoringRate", "bestRaceSharePct"].includes(consSort.sortKey)
                ? consSort.sortKey
                : "__custom__"
            }
            onChange={(e) => {
              const val = e.target.value as "cv" | "meanPerRace" | "scoringRate" | "bestRaceSharePct";
              consSort.setSortKey(val);
              consSort.setSortDir(val === "cv" ? "asc" : "desc");
            }}
            aria-label="Ordenar regularidad"
            className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 copy-button-ignore"
          >
            <option value="cv">Ordenar: Más regular (CV ↑)</option>
            <option value="meanPerRace">Ordenar: Media pts/carrera</option>
            <option value="scoringRate">Ordenar: % Carreras puntuando</option>
            <option value="bestRaceSharePct">Ordenar: Peso mejor carrera</option>
            {!["cv", "meanPerRace", "scoringRate", "bestRaceSharePct"].includes(consSort.sortKey) && (
              <option value="__custom__" disabled>
                Orden por cabecera
              </option>
            )}
          </select>
        }
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Distingue equipos 'Diésel' (puntúan casi todas las semanas con poca variación) de equipos 'Francotirador' (alternan carreras a cero con grandes picos de puntos)."
          formula="Sobre todas las carreras disputadas (incluyendo ceros): σ = desviación estándar por carrera · CV % = (σ ÷ Media/carrera) × 100. Diésel si CV ≤ 90% de la mediana de la liga; Francotirador si CV ≥ 110%."
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                <SortableHeader
                  label="Equipo"
                  sortKey="equipo"
                  activeSortKey={consSort.sortKey}
                  sortDirection={consSort.sortDir}
                  onSort={(k) => consSort.toggleSort(k as ConsSortKey)}
                  meaning="Equipo fantasy analizado por su consistencia carrera a carrera."
                  formula="Nombre oficial del equipo en la temporada."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Media / Carr."
                  sortKey="meanPerRace"
                  activeSortKey={consSort.sortKey}
                  sortDirection={consSort.sortDir}
                  onSort={(k) => consSort.toggleSort(k as ConsSortKey)}
                  meaning="Promedio de puntos obtenidos por carrera disputada del calendario."
                  formula="Puntos totales del equipo ÷ Total de carreras disputadas (incluyendo carreras con 0 pts)."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Desv. (σ)"
                  sortKey="stdDev"
                  activeSortKey={consSort.sortKey}
                  sortDirection={consSort.sortDir}
                  onSort={(k) => consSort.toggleSort(k as ConsSortKey)}
                  meaning="Dispersión absoluta de la puntuación entre una carrera y otra."
                  formula="Desviación estándar poblacional de los puntos conseguidos en cada carrera de la temporada."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="CV %"
                  sortKey="cv"
                  activeSortKey={consSort.sortKey}
                  sortDirection={consSort.sortDir}
                  onSort={(k) => consSort.toggleSort(k as ConsSortKey)}
                  meaning="Coeficiente de Variación: mide la volatilidad relativa. Menor CV = más regular ('Diésel'); mayor CV = más explosivo ('Francotirador')."
                  formula="(Desviación estándar σ ÷ Media por carrera) × 100."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Carr. Punt."
                  sortKey="scoringRate"
                  activeSortKey={consSort.sortKey}
                  sortDirection={consSort.sortDir}
                  onSort={(k) => consSort.toggleSort(k as ConsSortKey)}
                  meaning="Frecuencia con la que el equipo consigue sumar puntos a lo largo del calendario."
                  formula="Carreras con al menos 1 punto ÷ Total de carreras disputadas (% entre paréntesis)."
                  align="right"
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Pico Máximo"
                  sortKey="maxRacePoints"
                  activeSortKey={consSort.sortKey}
                  sortDirection={consSort.sortDir}
                  onSort={(k) => consSort.toggleSort(k as ConsSortKey)}
                  meaning="Mejor actuación del equipo en una sola carrera y qué peso supone sobre su total."
                  formula="Máximo de puntos en una prueba individual junto al % que representa sobre el total del equipo."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Estilo"
                  sortKey="profile"
                  activeSortKey={consSort.sortKey}
                  sortDirection={consSort.sortDir}
                  onSort={(k) => consSort.toggleSort(k as ConsSortKey)}
                  meaning="Etiqueta de perfil de regularidad comparada con la mediana de la liga."
                  formula="Diésel (CV ≤ 90% mediana), Equilibrado (90–110%) o Francotirador (CV ≥ 110% mediana)."
                  className="py-2.5 pl-3 pr-4"
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
              {sortedConsistency.map((row, idx) => {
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
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {isMyTeam && <MyTeamBadge compact />}
                      <span>{row.nombreEquipo}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {row.meanPerRace.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                    {row.stdDev.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                    {row.totalPoints > 0 ? `${row.cv.toFixed(0)}%` : "—"}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                    {row.scoringRaces}/{row.racesTotal}{" "}
                    <span className="text-slate-400 dark:text-slate-500">
                      ({row.scoringRate.toFixed(0)}%)
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                    {row.maxRacePoints > 0 ? (
                      <>
                        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                          {row.maxRacePoints} pts
                        </span>{" "}
                        <span className="text-slate-500 dark:text-slate-400">
                          · {row.maxRaceName} ({row.bestRaceSharePct.toFixed(0)}%)
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td
                    className={cn(
                      "py-2.5 pl-3 pr-4 text-xs font-semibold whitespace-nowrap",
                      row.profile === "Diésel"
                        ? "text-sky-600 dark:text-sky-400"
                        : row.profile === "Francotirador"
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-slate-600 dark:text-slate-400"
                    )}
                  >
                    {row.profile}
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
