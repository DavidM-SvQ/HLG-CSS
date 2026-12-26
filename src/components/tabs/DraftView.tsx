import React, { Suspense } from 'react';
import { useUrlState } from '../../hooks/useUrlState';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';
import { getFlagEmoji } from '../../lib/data-processing';
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import { useShallow } from "zustand/react/shallow";
import { useDraftViewData } from './draft/hooks/useDraftViewData';
import { TableSkeleton } from '../ui/Skeleton';
import { MetricKpiCard } from "../ui/MetricKpiCard";
import { Zap, Award, CheckCircle2, Users } from "lucide-react";
import {
  PixelClipboard,
  PixelSpreadsheet,
  PixelSwords,
  PixelTarget,
  PixelGhost,
} from "../ui/PixelArtIcons";
import { getVal } from '../../lib/data-processing';
import { ScrollableTabStrip } from '../ui/ScrollableTabStrip';
import { lazyWithRetry } from '../../lib/utils/lazyWithRetry';

const DraftElections = lazyWithRetry(() => import('./draft/DraftElections').then(m => ({ default: m.DraftElections })));
const DraftDatos = lazyWithRetry(() => import('./draft/DraftDatos').then(m => ({ default: m.DraftDatos })));
const DraftComparaciones = lazyWithRetry(() => import('./draft/DraftComparaciones').then(m => ({ default: m.DraftComparaciones })));
const DraftFantasmaView = lazyWithRetry(() => import('./draft/DraftFantasmaView').then(m => ({ default: m.DraftFantasmaView })));
const DraftStrategyTab = lazyWithRetry(() => import('./draft/strategy/DraftStrategyTab').then(m => ({ default: m.DraftStrategyTab })));

export const DraftView = () => {
  const files = useDataStore((s) => s.files);
  const selectedSeason = useDataStore((s) => s.selectedSeason);
  const { 
    cyclistMetadata,
    leaderboard,
    teamToPlayerMap,
    playerTeamMap,
    playerOrderMap,
    cyclistRoundMap,
    raceCategoryByName,
    playerByCyclist,
  } = useComputedStore(useShallow((s) => ({
    cyclistMetadata: s.cyclistMetadata,
    leaderboard: s.leaderboard,
    teamToPlayerMap: s.teamToPlayerMap,
    playerTeamMap: s.playerTeamMap,
    playerOrderMap: s.playerOrderMap,
    cyclistRoundMap: s.cyclistRoundMap,
    raceCategoryByName: s.raceCategoryByName,
    playerByCyclist: s.playerByCyclist,
  })));

  const [draftSubTab, setDraftSubTab] = useUrlState<"elecciones" | "datos" | "comparaciones" | "estrategia" | "fantasma">("draftSubTab", "elecciones");

  const { teamTotalPoints, draftCyclistStats, draftComputedData } = useDraftViewData(files, leaderboard, cyclistMetadata);

  const draftSummary = React.useMemo(() => {
    let totalPts = 0;
    let maxPts = 0;
    let mvp = { name: "Ninguno", puntos: 0, victorias: 0, equipo: "" };
    const totalPicks = files.elecciones?.data?.length || 0;
    let debuts = 0;
    let scored = 0;

    files.elecciones?.data?.forEach((row: any) => {
      const ciclista = (getVal(row, "Ciclista") || "").trim();
      if (!ciclista) return;
      const stats = draftCyclistStats[ciclista] || { puntos: 0, victorias: 0 };
      const meta = cyclistMetadata[ciclista];
      
      totalPts += stats.puntos;
      if (stats.puntos > 0) scored++;
      if (meta && meta.diasCompeticion > 0) debuts++;

      if (stats.puntos > maxPts) {
        maxPts = stats.puntos;
        const eq = getVal(row, "Nombre_Equipo") || getVal(row, "Nombre_TG") || "";
        mvp = { name: ciclista, puntos: stats.puntos, victorias: stats.victorias, equipo: eq };
      }
    });

    return {
      totalDraftPoints: totalPts,
      totalPicksCount: totalPicks,
      topDraftCyclist: mvp,
      debutCount: debuts,
      scoredCount: scored,
    };
  }, [files.elecciones?.data, draftCyclistStats, cyclistMetadata]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            Draft {selectedSeason || "2026"}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Información y resultados del draft.
          </p>
        </div>
        <ScrollableTabStrip
          ariaLabel="Subsecciones de Draft"
          fadeSurface="pill"
          className="bg-slate-200/75 dark:bg-surface-elevated border border-slate-200/80 dark:border-border-strong p-1 rounded-xl self-stretch md:self-start max-w-full"
          innerClassName="gap-1"
        >
          {[
            { id: "elecciones", label: "Elecciones", icon: PixelClipboard },
            { id: "datos", label: "Datos", icon: PixelSpreadsheet },
            { id: "comparaciones", label: "Comparaciones", icon: PixelSwords },
            { id: "estrategia", label: "Estrategia", icon: PixelTarget },
            { id: "fantasma", label: "Draft fantasma", icon: PixelGhost },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDraftSubTab(tab.id as "elecciones" | "datos" | "comparaciones" | "estrategia" | "fantasma")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70",
                  draftSubTab === tab.id
                    ? "bg-surface-card text-foreground dark:text-amber-300 shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground hover:bg-surface-card/60 dark:hover:bg-surface-hover",
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </ScrollableTabStrip>
      </div>

      {/* Draft Global Summary Cards */}
      {draftSummary.totalPicksCount > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricKpiCard
            variant="blue"
            icon={Zap}
            title="Puntos Totales Draft"
            value={draftSummary.totalDraftPoints.toLocaleString()}
            unit="pts"
            subtitle={`Media de ${(draftSummary.totalDraftPoints / (draftSummary.totalPicksCount || 1)).toFixed(1)} pts por elección`}
          />
          <MetricKpiCard
            variant="amber"
            icon={Award}
            title="MVP del Draft"
            badge={draftSummary.topDraftCyclist.puntos > 0 ? `${draftSummary.topDraftCyclist.puntos} pts` : undefined}
            value={<span className="truncate block font-bold text-base sm:text-lg">{draftSummary.topDraftCyclist.name}</span>}
            subtitle={draftSummary.topDraftCyclist.equipo ? `Equipo: ${draftSummary.topDraftCyclist.equipo}` : "Mayor anotador"}
          />
          <MetricKpiCard
            variant="emerald"
            icon={CheckCircle2}
            title="Efectividad Anotadora"
            value={draftSummary.totalPicksCount > 0 ? `${((draftSummary.scoredCount / draftSummary.totalPicksCount) * 100).toFixed(1)}%` : "0%"}
            badge={`${draftSummary.scoredCount} de ${draftSummary.totalPicksCount}`}
            subtitle="Elecciones con al menos 1 punto"
            progress={draftSummary.totalPicksCount > 0 ? Math.round((draftSummary.scoredCount / draftSummary.totalPicksCount) * 100) : 0}
          />
          <MetricKpiCard
            variant="purple"
            icon={Users}
            title="Ciclistas con Debut"
            value={draftSummary.debutCount}
            unit={`/ ${draftSummary.totalPicksCount}`}
            subtitle={`${draftSummary.totalPicksCount - draftSummary.debutCount} corredores aún sin debutar`}
            progress={draftSummary.totalPicksCount > 0 ? Math.round((draftSummary.debutCount / draftSummary.totalPicksCount) * 100) : 0}
          />
        </div>
      )}

      {draftSubTab === "elecciones" && (
        <motion.div
          key="elecciones"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          <Suspense fallback={<TableSkeleton rows={8} />}>
            <DraftElections 
              files={files}
              cyclistMetadata={cyclistMetadata}
              leaderboard={leaderboard}
              getFlagEmoji={getFlagEmoji}
              teamTotalPoints={teamTotalPoints}
              draftCyclistStats={draftCyclistStats}
              draftComputedData={draftComputedData}
            />
          </Suspense>
        </motion.div>
      )}

      {draftSubTab === "datos" && (
        <motion.div
          key="datos"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          <Suspense fallback={<TableSkeleton rows={8} />}>
            <DraftDatos 
              files={files}
              leaderboard={leaderboard}
              cyclistMetadata={cyclistMetadata}
              teamToPlayerMap={teamToPlayerMap}
              playerOrderMap={playerOrderMap}
            />
          </Suspense>
        </motion.div>
      )}

      {draftSubTab === "comparaciones" && (
        <motion.div
          key="comparaciones"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          <Suspense fallback={<TableSkeleton rows={8} />}>
            <DraftComparaciones 
              files={files}
              leaderboard={leaderboard}
              cyclistMetadata={cyclistMetadata}
              playerTeamMap={playerTeamMap}
              playerOrderMap={playerOrderMap}
            />
          </Suspense>
        </motion.div>
      )}

      {draftSubTab === "estrategia" && (
        <motion.div
          key="estrategia"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          <Suspense fallback={<TableSkeleton rows={8} />}>
            <DraftStrategyTab
              files={files}
              leaderboard={leaderboard}
              cyclistMetadata={cyclistMetadata}
              cyclistRoundMap={cyclistRoundMap}
              raceCategoryByName={raceCategoryByName}
              playerByCyclist={playerByCyclist}
              playerTeamMap={playerTeamMap}
              selectedSeason={selectedSeason}
            />
          </Suspense>
        </motion.div>
      )}

      {draftSubTab === "fantasma" && (
        <motion.div
          key="fantasma"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          <Suspense fallback={<TableSkeleton rows={8} />}>
            <DraftFantasmaView 
              files={files}
              leaderboard={leaderboard}
              cyclistMetadata={cyclistMetadata}
              playerTeamMap={playerTeamMap}
              playerOrderMap={playerOrderMap}
              raceCategoryByName={raceCategoryByName}
              selectedSeason={selectedSeason}
            />
          </Suspense>
        </motion.div>
      )}
    </div>
  );
};
