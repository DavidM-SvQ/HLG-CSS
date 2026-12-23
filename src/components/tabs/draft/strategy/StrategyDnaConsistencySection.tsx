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
import type {
  TeamConcentrationRow,
  TeamConsistencyRow,
  TeamDnaBreakdown,
} from "./useManagerStrategyData";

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
  const { isDark } = useTheme();
  const [dnaMode, setDnaMode] = useState<"specialty" | "scoring">("specialty");
  const [primaryTeamKey, setPrimaryTeamKey] = useState<string>(
    teamDnaList[0]?.jugador || ""
  );
  const [compareTeamKey, setCompareTeamKey] = useState<string>("__LEAGUE_AVG__");
  const [concSort, setConcSort] = useState<"hhi" | "top1Pct" | "top3Pct" | "totalPoints">("hhi");
  const [consSort, setConsSort] = useState<"cv" | "meanPerRace" | "scoringRate" | "bestRaceSharePct">("cv");
  const [copyingKey, setCopyingKey] = useState<string | null>(null);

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

  const sortedConcentration = useMemo(() => {
    return [...teamConcentration].sort((a, b) => {
      if (concSort === "hhi") return a.hhi - b.hhi;
      if (concSort === "top1Pct") return b.top1Pct - a.top1Pct;
      if (concSort === "top3Pct") return b.top3Pct - a.top3Pct;
      return b.totalPoints - a.totalPoints;
    });
  }, [teamConcentration, concSort]);

  const sortedConsistency = useMemo(() => {
    return [...teamConsistency].sort((a, b) => {
      if (a.totalPoints === 0 && b.totalPoints > 0) return 1;
      if (b.totalPoints === 0 && a.totalPoints > 0) return -1;
      if (consSort === "cv") return a.cv - b.cv;
      if (consSort === "meanPerRace") return b.meanPerRace - a.meanPerRace;
      if (consSort === "scoringRate") return b.scoringRate - a.scoringRate;
      return b.bestRaceSharePct - a.bestRaceSharePct;
    });
  }, [teamConsistency, consSort]);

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
                    <th className="py-2.5 px-3">Eje</th>
                    <th className="py-2.5 px-3 text-right truncate max-w-[110px]">
                      {primaryTeam?.nombreEquipo}
                    </th>
                    <th className="py-2.5 px-3 text-right truncate max-w-[110px]">
                      {compareTeamKey === "__LEAGUE_AVG__" ? "Liga" : compareTeam.nombreEquipo}
                    </th>
                    <th className="py-2.5 px-3 text-right">Dif.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#262c38]">
                  {radarData.map((row) => {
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
            value={concSort}
            onChange={(e) => setConcSort(e.target.value as any)}
            aria-label="Ordenar concentración"
            className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 copy-button-ignore"
          >
            <option value="hhi">Ordenar: Más bloque (HHI ↑)</option>
            <option value="top1Pct">Ordenar: Mayor Top-1 %</option>
            <option value="top3Pct">Ordenar: Mayor Top-3 %</option>
            <option value="totalPoints">Ordenar: Puntos totales</option>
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
                <th className="py-2.5 px-3">Equipo</th>
                <th className="py-2.5 px-3">Líder (Top-1)</th>
                <th className="py-2.5 px-3 text-right">
                  <MetricInfoHint
                    label="Top-1 %"
                    description="Porcentaje de los puntos totales del equipo aportados únicamente por su mejor ciclista."
                    align="right"
                  />
                </th>
                <th className="py-2.5 px-3 text-right">
                  <MetricInfoHint
                    label="Top-3 %"
                    description="Porcentaje de los puntos totales del equipo concentrados en sus 3 mejores corredores."
                    align="right"
                  />
                </th>
                <th className="py-2.5 px-3 text-right">
                  <MetricInfoHint
                    label="HHI"
                    description="Índice Herfindahl-Hirschman (suma de cuotas porcentuales al cuadrado). <1050 = Bloque sólido; >1650 = Alta dependencia."
                    align="right"
                  />
                </th>
                <th className="py-2.5 px-3 text-right">
                  <MetricInfoHint
                    label="Núcleo Ef."
                    description="Número efectivo de anotadores (10.000 / HHI). Cuanto mayor sea el número, más profunda y repartida es la plantilla."
                    align="right"
                  />
                </th>
                <th className="py-2.5 pl-3 pr-4">Perfil</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
              {sortedConcentration.map((row, idx) => (
                <tr
                  key={row.jugador}
                  className="hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors"
                >
                  <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {row.nombreEquipo}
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
              ))}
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
            value={consSort}
            onChange={(e) => setConsSort(e.target.value as any)}
            aria-label="Ordenar regularidad"
            className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 copy-button-ignore"
          >
            <option value="cv">Ordenar: Más regular (CV ↑)</option>
            <option value="meanPerRace">Ordenar: Media pts/carrera</option>
            <option value="scoringRate">Ordenar: % Carreras puntuando</option>
            <option value="bestRaceSharePct">Ordenar: Peso mejor carrera</option>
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
                <th className="py-2.5 px-3">Equipo</th>
                <th className="py-2.5 px-3 text-right">Media / Carr.</th>
                <th className="py-2.5 px-3 text-right">
                  <MetricInfoHint
                    label="Desv. (σ)"
                    description="Desviación estándar de puntos por carrera disputada en la temporada."
                    align="right"
                  />
                </th>
                <th className="py-2.5 px-3 text-right">
                  <MetricInfoHint
                    label="CV %"
                    description="Coeficiente de Variación (σ / Media × 100). Menor valor = equipo más regular ('Diésel'); mayor valor = más volátil y explosivo ('Francotirador')."
                    align="right"
                  />
                </th>
                <th className="py-2.5 px-3 text-right">Carr. Punt.</th>
                <th className="py-2.5 px-3">Pico Máximo</th>
                <th className="py-2.5 pl-3 pr-4">Estilo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
              {sortedConsistency.map((row, idx) => (
                <tr
                  key={row.jugador}
                  className="hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors"
                >
                  <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {row.nombreEquipo}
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
              ))}
            </tbody>
          </table>
        </div>
      </ReportCard>
    </div>
  );
};
