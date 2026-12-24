import React from "react";
import { motion } from "motion/react";
import {
  Flame,
  CalendarCheck2,
  Medal,
  Gauge,
  Database,
} from "lucide-react";
import { useUrlState } from "../../../../hooks/useUrlState";
import { cn } from "../../../../lib/utils";
import { EmptyState } from "../../../ui/EmptyState";
import { MetricKpiCard } from "../../../ui/MetricKpiCard";
import type { AppState, CyclistMetadata, PlayerScore } from "../../../../lib/types";
import { MetricInfoHint } from "../../draft/strategy/MetricInfoHint";
import { useSeasonPerformanceData } from "./useSeasonPerformanceData";
import { PerformanceClutchSection } from "./PerformanceClutchSection";
import { PerformanceScoringRateSection } from "./PerformanceScoringRateSection";
import { PerformancePoulidorSection } from "./PerformancePoulidorSection";
import { PerformanceProjectionParitySection } from "./PerformanceProjectionParitySection";

export interface SeasonPerformanceTabProps {
  files: AppState;
  leaderboard: PlayerScore[];
  cyclistMetadata: Record<string, CyclistMetadata>;
  raceCategoryByName: Record<string, string>;
  playerByCyclist: Record<string, string>;
  playerTeamMap: Record<string, string>;
  selectedSeason: string;
}

type PerformanceSectionId = "clutch" | "tasa" | "poulidor" | "proyeccion";

export const SeasonPerformanceTab: React.FC<SeasonPerformanceTabProps> = ({
  files,
  leaderboard,
  cyclistMetadata,
  raceCategoryByName,
  playerByCyclist,
  playerTeamMap,
  selectedSeason,
}) => {
  const [section, setSection] = useUrlState<PerformanceSectionId>(
    "seasonPerfSection",
    "proyeccion"
  );

  const data = useSeasonPerformanceData({
    files,
    leaderboard,
    cyclistMetadata,
    raceCategoryByName,
    playerByCyclist,
    playerTeamMap,
  });

  if (!data.hasData) {
    return (
      <EmptyState
        icon={Database}
        title="Sin datos de rendimiento"
        description="Carga los archivos de la temporada para desbloquear el análisis de Factor Clutch, Tasa por Día, Índice Poulidor y Proyección."
      />
    );
  }

  const seasonLabel = selectedSeason || "2026";
  const topClutchTeam = data.clutchByGt.all.teams[0];
  const topDailyCyclist = data.cyclistScoringRates.find(
    (c) => c.diasCompetidos >= 5 && c.puntos > 0
  );
  const topPoulidorPure = data.cyclistPoulidorPure[0] || data.cyclistPoulidorAll[0];
  const topLeader = [...data.teamProjections].sort(
    (a, b) => b.racesLed - a.racesLed || b.currentPoints - a.currentPoints
  )[0];

  const navItems: { id: PerformanceSectionId; label: string; icon: React.ReactNode }[] = [
    { id: "proyeccion", label: "Proyección y Paridad", icon: <Gauge className="w-3.5 h-3.5" /> },
    { id: "tasa", label: "Tasa / Día", icon: <CalendarCheck2 className="w-3.5 h-3.5" /> },
    { id: "poulidor", label: "Índice Poulidor", icon: <Medal className="w-3.5 h-3.5" /> },
    { id: "clutch", label: "Clutch GV", icon: <Flame className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Top 4 Performance Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          variant="amber"
          icon={Gauge}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Más Jornadas Líder</span>
              <MetricInfoHint
                description="Equipo que más carreras ha cerrado ocupando el 1er puesto acumulado de la clasificación general. También muestra su proyección a final de temporada."
                align="left"
              />
            </span>
          }
          badge={
            topLeader && topLeader.racesLed > 0
              ? `${topLeader.racesLed} carr.`
              : undefined
          }
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {topLeader && topLeader.racesLed > 0 ? topLeader.nombreEquipo : "Sin datos"}
            </span>
          }
          subtitle={
            topLeader && topLeader.racesLed > 0
              ? `${topLeader.racesLedPct.toFixed(0)}% del año · Proy: ${topLeader.projectedPoints.toLocaleString()} pts`
              : "Pendiente de carreras disputadas"
          }
          onClick={() => setSection("proyeccion")}
        />

        <MetricKpiCard
          variant="blue"
          icon={CalendarCheck2}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Mayor Tasa / Día</span>
              <MetricInfoHint description="Ciclista drafteado (con al menos 5 días competidos) que puntúa en un mayor porcentaje de sus días de carrera (Días puntuando ÷ Días competidos × 100)." />
            </span>
          }
          badge={
            topDailyCyclist
              ? `${topDailyCyclist.scoringDayRate.toFixed(0)}%`
              : undefined
          }
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {topDailyCyclist ? topDailyCyclist.ciclista : "Sin datos"}
            </span>
          }
          subtitle={
            topDailyCyclist
              ? `${topDailyCyclist.diasPuntuando}/${topDailyCyclist.diasCompetidos} días · ${topDailyCyclist.nombreEquipo} (PPD ${topDailyCyclist.ppd.toFixed(2)})`
              : "Mínimo 5 días competidos"
          }
          onClick={() => setSection("tasa")}
        />

        <MetricKpiCard
          variant="rose"
          icon={Medal}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Rey &ldquo;Poulidor&rdquo;</span>
              <MetricInfoHint description="Ciclista sin victorias (o líder en casi-éxitos) con mayor Índice Poulidor = (2º × 3) + (3º × 2) + (4º–5º × 1)." />
            </span>
          }
          badge={
            topPoulidorPure ? `Índ. ${topPoulidorPure.poulidorIndex}` : undefined
          }
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {topPoulidorPure ? topPoulidorPure.ciclista : "Sin datos"}
            </span>
          }
          subtitle={
            topPoulidorPure
              ? `${topPoulidorPure.seconds}×2º · ${topPoulidorPure.thirds}×3º · ${topPoulidorPure.fourthFifth}×Top5 (${topPoulidorPure.nombreEquipo})`
              : "Sin podios sin victoria registrados"
          }
          onClick={() => setSection("poulidor")}
        />

        <MetricKpiCard
          variant="emerald"
          icon={Flame}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Más &ldquo;Clutch&rdquo; en GV</span>
              <MetricInfoHint
                description="Equipo con mayor porcentaje de puntos en Grandes Vueltas conseguidos en la decisiva Semana 3 (Etapas 15–21 + Clasificación General y Maillots)."
                align="right"
              />
            </span>
          }
          badge={
            topClutchTeam ? `${topClutchTeam.clutchPct.toFixed(0)}% S3+CG` : undefined
          }
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {topClutchTeam ? topClutchTeam.nombreEquipo : "Sin GV aún"}
            </span>
          }
          subtitle={
            topClutchTeam
              ? `${topClutchTeam.week3TotalPts} de ${topClutchTeam.totalGvPts} pts GV en S3 + CG`
              : "Se activa al iniciar Giro, Tour o Vuelta"
          }
          onClick={() => setSection("clutch")}
        />
      </div>

      {/* Section Segmented Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-[#2f3644] pb-3">
        <div className="flex items-center gap-1 overflow-x-auto max-w-full bg-slate-100 dark:bg-[#21252f] border border-slate-200/80 dark:border-[#2f3644] p-1 rounded-xl">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer",
                section === item.id
                  ? "bg-white dark:bg-[#15181e] text-slate-950 dark:text-amber-300 shadow-2xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          {data.completedRacesCount}/{data.totalCalendarRaces} carreras · Temporada {seasonLabel} (sin &ldquo;No draft&rdquo;)
        </p>
      </div>

      {/* Active Section Content */}
      <motion.div
        key={section}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: "easeOut" }}
      >
        {section === "proyeccion" && (
          <PerformanceProjectionParitySection
            season={seasonLabel}
            totalCalendarRaces={data.totalCalendarRaces}
            completedRacesCount={data.completedRacesCount}
            progressPct={data.progressPct}
            teamProjections={data.teamProjections}
            parityByCategory={data.parityByCategory}
            overallAvgMarginPts={data.overallAvgMarginPts}
            overallAvgMarginPct={data.overallAvgMarginPct}
            tightestRaceOverall={data.tightestRaceOverall}
            biggestBlowoutOverall={data.biggestBlowoutOverall}
          />
        )}

        {section === "tasa" && (
          <PerformanceScoringRateSection
            season={seasonLabel}
            cyclistScoringRates={data.cyclistScoringRates}
            teamScoringRates={data.teamScoringRates}
          />
        )}

        {section === "poulidor" && (
          <PerformancePoulidorSection
            season={seasonLabel}
            cyclistPoulidorAll={data.cyclistPoulidorAll}
            cyclistPoulidorPure={data.cyclistPoulidorPure}
            teamPoulidor={data.teamPoulidor}
          />
        )}

        {section === "clutch" && (
          <PerformanceClutchSection
            season={seasonLabel}
            availableGrandTours={data.availableGrandTours}
            clutchByGt={data.clutchByGt}
          />
        )}
      </motion.div>
    </div>
  );
};
