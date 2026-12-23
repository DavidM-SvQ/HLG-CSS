import React from "react";
import { motion } from "motion/react";
import {
  TrendingUp,
  ShieldCheck,
  Activity,
  Sparkles,
  Compass,
  ClipboardCheck,
  Database,
} from "lucide-react";
import { useUrlState } from "../../../../hooks/useUrlState";
import { cn } from "../../../../lib/utils";
import { EmptyState } from "../../../ui/EmptyState";
import { MetricKpiCard } from "../../../ui/MetricKpiCard";
import type { AppState, CyclistMetadata, PlayerScore } from "../../../../lib/types";
import { useManagerStrategyData } from "./useManagerStrategyData";
import { StrategyVorSection } from "./StrategyVorSection";
import { StrategyDnaConsistencySection } from "./StrategyDnaConsistencySection";
import { StrategyStartlistBadLuckSection } from "./StrategyStartlistBadLuckSection";
import { StrategyGenerationalSection } from "./StrategyGenerationalSection";
import { MetricInfoHint } from "./MetricInfoHint";

export interface DraftStrategyTabProps {
  files: AppState;
  leaderboard: PlayerScore[];
  cyclistMetadata: Record<string, CyclistMetadata>;
  cyclistRoundMap: Record<string, string>;
  raceCategoryByName: Record<string, string>;
  playerByCyclist: Record<string, string>;
  playerTeamMap: Record<string, string>;
  selectedSeason: string;
}

type StrategySectionId = "vor" | "adn" | "startlist" | "generacional";

export const DraftStrategyTab: React.FC<DraftStrategyTabProps> = ({
  files,
  leaderboard,
  cyclistMetadata,
  cyclistRoundMap,
  raceCategoryByName,
  playerByCyclist,
  playerTeamMap,
  selectedSeason,
}) => {
  const [section, setSection] = useUrlState<StrategySectionId>(
    "draftStrategySection",
    "vor"
  );

  const data = useManagerStrategyData({
    files,
    leaderboard,
    cyclistMetadata,
    cyclistRoundMap,
    raceCategoryByName,
    playerByCyclist,
    playerTeamMap,
    selectedSeason,
  });

  if (!data.hasDraftData) {
    return (
      <EmptyState
        icon={Database}
        title="Sin datos de estrategia"
        description="Carga las elecciones del draft y los resultados de la temporada para desbloquear el análisis de estrategia de mánagers."
      />
    );
  }

  const seasonLabel = selectedSeason || "2026";
  const topSteal = data.topSteals[0];
  const mostBalancedTeam = data.teamConcentration.find((t) => t.totalPoints > 0);
  const mostConsistentTeam = data.teamConsistency.find((t) => t.totalPoints > 0);
  const whiteJerseyLeader = data.teamGenerational.find((t) => t.u25Points > 0);

  const navItems: { id: StrategySectionId; label: string; icon: React.ReactNode }[] = [
    { id: "vor", label: "VOR y Draft", icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: "adn", label: "ADN y Perfil", icon: <Compass className="w-3.5 h-3.5" /> },
    {
      id: "startlist",
      label: "Startlist y Bajas",
      icon: <ClipboardCheck className="w-3.5 h-3.5" />,
    },
    {
      id: "generacional",
      label: "Maillot Blanco",
      icon: <Sparkles className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top 4 Strategy Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          variant="emerald"
          icon={TrendingUp}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Mayor Robo (VOR)</span>
              <MetricInfoHint
                description="Ciclista con mayor diferencia positiva entre sus puntos y la mediana de puntos de su ronda de draft (VOR = Puntos − Mediana de su Ronda)."
                align="left"
              />
            </span>
          }
          badge={topSteal ? `+${topSteal.vor.toFixed(0)} VOR` : undefined}
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {topSteal ? topSteal.ciclista : "Sin datos"}
            </span>
          }
          subtitle={
            topSteal
              ? `R${topSteal.ronda} · ${topSteal.nombreEquipo} (${topSteal.puntos} pts vs med. ${topSteal.roundMedian.toFixed(0)})`
              : "Aún sin diferencias sobre mediana"
          }
          onClick={() => setSection("vor")}
        />

        <MetricKpiCard
          variant="blue"
          icon={ShieldCheck}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Bloque Más Sólido</span>
              <MetricInfoHint description="Equipo con menor índice de concentración HHI (sus puntos están más repartidos entre toda la plantilla y depende menos de un solo líder)." />
            </span>
          }
          badge={mostBalancedTeam ? `HHI ${mostBalancedTeam.hhi}` : undefined}
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {mostBalancedTeam ? mostBalancedTeam.nombreEquipo : "Sin datos"}
            </span>
          }
          subtitle={
            mostBalancedTeam
              ? `Top-1: ${mostBalancedTeam.top1Pct.toFixed(1)}% · ${mostBalancedTeam.effectiveLeaders.toFixed(1)} líderes ef.`
              : "Pendiente de puntuaciones"
          }
          onClick={() => setSection("adn")}
        />

        <MetricKpiCard
          variant="amber"
          icon={Activity}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Equipo Más Regular</span>
              <MetricInfoHint description="Equipo con menor Coeficiente de Variación (CV = Desviación Estándar ÷ Media × 100) entre todas las carreras disputadas: el perfil 'Diésel' más estable." />
            </span>
          }
          badge={mostConsistentTeam ? `CV ${mostConsistentTeam.cv.toFixed(0)}%` : undefined}
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {mostConsistentTeam ? mostConsistentTeam.nombreEquipo : "Sin datos"}
            </span>
          }
          subtitle={
            mostConsistentTeam
              ? `Perfil ${mostConsistentTeam.profile} · Puntúa en ${mostConsistentTeam.scoringRaces}/${mostConsistentTeam.racesTotal} carr.`
              : "Pendiente de carreras"
          }
          onClick={() => setSection("adn")}
        />

        <MetricKpiCard
          variant="purple"
          icon={Sparkles}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Maillot Blanco (Sub-25)</span>
              <MetricInfoHint
                description="Equipo con más puntos acumulados en la temporada por corredores Sub-25 (≤25 años, criterio oficial del Maillot Blanco)."
                align="right"
              />
            </span>
          }
          badge={whiteJerseyLeader ? `${whiteJerseyLeader.u25Points} pts` : undefined}
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {whiteJerseyLeader ? whiteJerseyLeader.nombreEquipo : "Sin datos"}
            </span>
          }
          subtitle={
            whiteJerseyLeader
              ? `${whiteJerseyLeader.u25Pct.toFixed(1)}% de sus pts · Líder: ${whiteJerseyLeader.topU25Name}`
              : "Sin puntos Sub-25 todavía"
          }
          onClick={() => setSection("generacional")}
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

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {data.validTeamsCount} equipos analizados · Temporada {seasonLabel} (sin &ldquo;No draft&rdquo;)
        </p>
      </div>

      {/* Active Section Content */}
      <motion.div
        key={section}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: "easeOut" }}
      >
        {section === "vor" && (
          <StrategyVorSection
            season={seasonLabel}
            roundSummaries={data.roundSummaries}
            cyclistVorList={data.cyclistVorList}
            teamVorRanking={data.teamVorRanking}
          />
        )}

        {section === "adn" && (
          <StrategyDnaConsistencySection
            season={seasonLabel}
            teamDnaList={data.teamDnaList}
            leagueDnaAverage={data.leagueDnaAverage}
            teamConcentration={data.teamConcentration}
            teamConsistency={data.teamConsistency}
            leagueMedianCv={data.leagueMedianCv}
          />
        )}

        {section === "startlist" && (
          <StrategyStartlistBadLuckSection
            season={seasonLabel}
            teamStartlistConversion={data.teamStartlistConversion}
            startlistRacesCompletedCount={data.startlistRacesCompletedCount}
            startlistRacesTotalCount={data.startlistRacesTotalCount}
            teamBadLuck={data.teamBadLuck}
            totalLeagueRetirements={data.totalLeagueRetirements}
          />
        )}

        {section === "generacional" && (
          <StrategyGenerationalSection
            season={seasonLabel}
            seasonYear={data.seasonYear}
            teamGenerational={data.teamGenerational}
          />
        )}
      </motion.div>
    </div>
  );
};
