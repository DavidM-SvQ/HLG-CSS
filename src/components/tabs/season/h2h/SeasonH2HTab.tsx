import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Swords,
  Trophy,
  Grid3X3,
  TrendingUp,
  Flame,
  ShieldAlert,
  Database,
} from "lucide-react";
import { useUrlState } from "../../../../hooks/useUrlState";
import { cn } from "../../../../lib/utils";
import { EmptyState } from "../../../ui/EmptyState";
import { MetricKpiCard } from "../../../ui/MetricKpiCard";
import { MetricInfoHint } from "../../draft/strategy/MetricInfoHint";
import type { AppState, PlayerScore } from "../../../../lib/types";
import {
  useSeasonH2HData,
  type H2HCategoryFilter,
  type H2HGranularity,
} from "./useSeasonH2HData";
import { H2HStandingsTable } from "./H2HStandingsTable";
import { H2HRivalryMatrix } from "./H2HRivalryMatrix";
import { H2HDuelInspector } from "./H2HDuelInspector";

export interface SeasonH2HTabProps {
  files: AppState;
  leaderboard: PlayerScore[];
  raceCategoryByName: Record<string, string>;
  selectedSeason: string;
}

type H2HSectionId = "clasificacion" | "matriz" | "duelo";

export const SeasonH2HTab: React.FC<SeasonH2HTabProps> = ({
  files,
  leaderboard,
  raceCategoryByName,
  selectedSeason,
}) => {
  const [section, setSection] = useUrlState<H2HSectionId>(
    "seasonH2HSection",
    "clasificacion"
  );
  const [granularity, setGranularity] = useState<H2HGranularity>("race");
  const [categoryFilter, setCategoryFilter] = useState<H2HCategoryFilter>("all");
  const [selectedPair, setSelectedPair] = useState<{
    playerA: string;
    playerB: string;
  } | null>(null);

  const data = useSeasonH2HData({
    files,
    leaderboard,
    raceCategoryByName,
    granularity,
    categoryFilter,
  });

  // Ensure we always have a valid pair for the duel inspector
  const effectivePair = useMemo(() => {
    const validIds = new Set(data.teams.map((t) => t.jugador));
    if (
      selectedPair &&
      validIds.has(selectedPair.playerA) &&
      validIds.has(selectedPair.playerB) &&
      selectedPair.playerA !== selectedPair.playerB
    ) {
      return selectedPair;
    }
    if (data.standings.length >= 2) {
      return {
        playerA: data.standings[0].jugador,
        playerB: data.standings[1].jugador,
      };
    }
    return null;
  }, [selectedPair, data.teams, data.standings]);

  const activeDuelCell = useMemo(() => {
    if (!effectivePair) return null;
    return data.matrix[effectivePair.playerA]?.[effectivePair.playerB] || null;
  }, [effectivePair, data.matrix]);

  const openDuelForPair = (playerA: string, playerB: string) => {
    setSelectedPair({ playerA, playerB });
    setSection("duelo");
  };

  const openDuelByOpponentName = (playerA: string, opponentTeamName: string) => {
    const opp = data.teams.find((t) => t.nombreEquipo === opponentTeamName);
    if (opp && opp.jugador !== playerA) {
      openDuelForPair(playerA, opp.jugador);
    }
  };

  if (!data.hasData && categoryFilter === "all") {
    return (
      <EmptyState
        icon={Database}
        title="Sin datos para duelos Cara a Cara"
        description="Carga resultados de al menos una carrera para generar la Liga Virtual H2H y la Matriz de Rivalidades."
      />
    );
  }

  const seasonLabel = selectedSeason || "2026";
  const categoryLabel =
    categoryFilter === "all" ? "Todas las categorías" : categoryFilter;
  const h2hLeader = data.standings[0] || null;
  const topOverperformer = data.topOverperformer;
  const tightest = data.tightestRivalry;
  const domination = data.biggestDomination;

  const navItems: { id: H2HSectionId; label: string; icon: React.ReactNode }[] = [
    {
      id: "clasificacion",
      label: "Clasificación H2H",
      icon: <Trophy className="w-3.5 h-3.5" />,
    },
    {
      id: "matriz",
      label: "Matriz N × N",
      icon: <Grid3X3 className="w-3.5 h-3.5" />,
    },
    {
      id: "duelo",
      label: "Cara a Cara (A vs B)",
      icon: <Swords className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top 4 H2H Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          variant="amber"
          icon={Trophy}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Líder Liga H2H</span>
              <MetricInfoHint
                description="Mánager con más puntos virtuales en enfrentamientos directos todos contra todos (Victoria = 3 pts, Empate = 1 pt)."
                align="left"
              />
            </span>
          }
          badge={h2hLeader ? `${h2hLeader.h2hPoints} pts` : undefined}
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {h2hLeader ? h2hLeader.nombreEquipo : "Sin datos"}
            </span>
          }
          subtitle={
            h2hLeader
              ? `${h2hLeader.wins}V-${h2hLeader.draws}E-${h2hLeader.losses}D · ${h2hLeader.winRatePct.toFixed(1)}% efectiv. · Domina ${h2hLeader.rivalsDominated}/${h2hLeader.totalRivals}`
              : "Sin duelos disputados"
          }
          onClick={() => setSection("clasificacion")}
        />

        <MetricKpiCard
          variant="emerald"
          icon={TrendingUp}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Mayor Sube vs Real</span>
              <MetricInfoHint description="Equipo que más puestos mejora en la Liga Virtual H2H respecto a su posición en la clasificación general por puntos totales (premia ganar duelos de forma regular)." />
            </span>
          }
          badge={topOverperformer ? `+${topOverperformer.rankDelta} pos.` : undefined}
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {topOverperformer ? topOverperformer.nombreEquipo : "Sin cambios"}
            </span>
          }
          subtitle={
            topOverperformer
              ? `#${topOverperformer.h2hRank} en H2H vs #${topOverperformer.realRank} real (${topOverperformer.winRatePct.toFixed(1)}%)`
              : "La tabla H2H coincide con la general"
          }
          onClick={() => setSection("clasificacion")}
        />

        <MetricKpiCard
          variant="blue"
          icon={Flame}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Rivalidad Más Reñida</span>
              <MetricInfoHint description="Pareja de equipos con el balance más equilibrado (mínima diferencia de victorias y de puntos acumulados entre ambos)." />
            </span>
          }
          badge={tightest ? `${tightest.winsA}-${tightest.winsB}` : undefined}
          value={
            <span className="truncate block font-bold text-sm sm:text-base">
              {tightest ? `${tightest.teamA} vs ${tightest.teamB}` : "Sin datos"}
            </span>
          }
          subtitle={
            tightest
              ? `${tightest.duels} duelos (${tightest.draws}E) · Dif. neta: ${Math.abs(tightest.netDiff)} pts`
              : "Mínimo 3 duelos disputados"
          }
          onClick={() =>
            tightest && openDuelForPair(tightest.playerA, tightest.playerB)
          }
        />

        <MetricKpiCard
          variant="rose"
          icon={ShieldAlert}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Mayor Dominio</span>
              <MetricInfoHint
                description="Enfrentamiento más desequilibrado de la temporada: el mayor saldo de victorias de un mánager sobre otro rival concreto."
                align="right"
              />
            </span>
          }
          badge={domination ? `${domination.winsA}-${domination.winsB}` : undefined}
          value={
            <span className="truncate block font-bold text-sm sm:text-base">
              {domination ? `${domination.teamA} > ${domination.teamB}` : "Sin datos"}
            </span>
          }
          subtitle={
            domination
              ? `Saldo +${domination.winsA - domination.winsB} duelos · +${domination.netDiff} pts netos`
              : "Sin duelos desequilibrados"
          }
          onClick={() =>
            domination && openDuelForPair(domination.playerA, domination.playerB)
          }
        />
      </div>

      {/* Controls & Section Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-[#2f3644] pb-3">
        {/* Sub-section segmented bar */}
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

        {/* Granularity, Category & 0-0 Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5">
            <button
              type="button"
              onClick={() => setGranularity("race")}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                granularity === "race"
                  ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              )}
            >
              Por Carrera
            </button>
            <button
              type="button"
              onClick={() => setGranularity("stage")}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                granularity === "stage"
                  ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              )}
            >
              Por Etapa / Jornada
            </button>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as H2HCategoryFilter)}
            aria-label="Filtrar categoría H2H"
            className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
          >
            <option value="all">Todas las categorías</option>
            {data.availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 px-1">
            {data.eventsCount} {granularity === "race" ? "carreras" : "jornadas"} ·{" "}
            {data.teams.length > 1 ? (data.teams.length - 1) * data.eventsCount : 0} duelos/equipo
          </span>
        </div>
      </div>

      {/* Active Section */}
      {!data.hasData ? (
        <EmptyState
          icon={Swords}
          title="Sin eventos en esta categoría"
          description="No hay resultados puntuados para el filtro de categoría seleccionado. Prueba con 'Todas las categorías'."
        />
      ) : (
        <motion.div
          key={`${section}-${granularity}-${categoryFilter}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          {section === "clasificacion" && (
            <H2HStandingsTable
              season={seasonLabel}
              granularity={granularity}
              categoryLabel={categoryLabel}
              eventsCount={data.eventsCount}
              standings={data.standings}
              onInspectRivalry={openDuelByOpponentName}
            />
          )}

          {section === "matriz" && (
            <H2HRivalryMatrix
              season={seasonLabel}
              granularity={granularity}
              categoryLabel={categoryLabel}
              standings={data.standings}
              matrix={data.matrix}
              selectedPair={effectivePair}
              onSelectPair={openDuelForPair}
            />
          )}

          {section === "duelo" && effectivePair && (
            <H2HDuelInspector
              season={seasonLabel}
              granularity={granularity}
              categoryLabel={categoryLabel}
              teams={data.teams}
              playerA={effectivePair.playerA}
              playerB={effectivePair.playerB}
              onChangePair={(a, b) => setSelectedPair({ playerA: a, playerB: b })}
              cell={activeDuelCell}
            />
          )}
        </motion.div>
      )}
    </div>
  );
};
