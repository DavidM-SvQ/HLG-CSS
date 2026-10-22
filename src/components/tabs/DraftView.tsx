import React, { Suspense } from 'react';
import { useUrlState } from '../../hooks/useUrlState';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';
import { getFlagEmoji } from '../../lib/data-processing';
import { Button } from "../ui/button";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import { useDraftViewData } from './draft/hooks/useDraftViewData';
import { TableSkeleton } from '../ui/Skeleton';
import { MetricKpiCard } from "../ui/MetricKpiCard";
import { Zap, Award, CheckCircle2, Users } from "lucide-react";
import { getVal } from '../../lib/data-processing';

const DraftElections = React.lazy(() => import('./draft/DraftElections').then(m => ({ default: m.DraftElections })));
const DraftDatos = React.lazy(() => import('./draft/DraftDatos').then(m => ({ default: m.DraftDatos })));
const DraftComparaciones = React.lazy(() => import('./draft/DraftComparaciones').then(m => ({ default: m.DraftComparaciones })));
const DraftFantasmaView = React.lazy(() => import('./draft/DraftFantasmaView').then(m => ({ default: m.DraftFantasmaView })));

export const DraftView = () => {
  const { files } = useDataStore();
  const { 
    cyclistMetadata,
    leaderboard,
    teamToPlayerMap,
    playerTeamMap,
    playerOrderMap
  } = useComputedStore();

  const [draftSubTab, setDraftSubTab] = useUrlState<"elecciones" | "datos" | "comparaciones" | "fantasma">("draftSubTab", "elecciones");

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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h2 className="text-xl font-bold text-neutral-900">
            Draft 2026
          </h2>
          <p className="text-sm text-neutral-500 mt-1">
            Información y resultados del draft.
          </p>
        </div>
        <div className="flex bg-neutral-100 p-1 rounded-lg self-start overflow-x-auto max-w-full">
          <Button variant="outline"
            onClick={() => setDraftSubTab("elecciones")}
            className={cn(
              "px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap",
              draftSubTab === "elecciones"
                ? "bg-white text-blue-600 shadow-sm font-bold"
                : "text-neutral-600 hover:text-neutral-900",
            )}
          >
            Elecciones
          </Button>
          <Button variant="outline"
            onClick={() => setDraftSubTab("datos")}
            className={cn(
              "px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap",
              draftSubTab === "datos"
                ? "bg-white text-blue-600 shadow-sm font-bold"
                : "text-neutral-600 hover:text-neutral-900",
            )}
          >
            Datos
          </Button>
          <Button variant="outline"
            onClick={() => setDraftSubTab("comparaciones")}
            className={cn(
              "px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap",
              draftSubTab === "comparaciones"
                ? "bg-white text-blue-600 shadow-sm font-bold"
                : "text-neutral-600 hover:text-neutral-900",
            )}
          >
            Comparaciones
          </Button>
          <Button variant="outline"
            onClick={() => setDraftSubTab("fantasma")}
            className={cn(
              "px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap",
              draftSubTab === "fantasma"
                ? "bg-white text-blue-600 shadow-sm font-bold"
                : "text-neutral-600 hover:text-neutral-900",
            )}
          >
            Draft fantasma
          </Button>
        </div>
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

      <AnimatePresence mode="wait">
        {draftSubTab === "elecciones" && (
          <motion.div
            key="elecciones"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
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
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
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
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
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

        {draftSubTab === "fantasma" && (
          <motion.div
            key="fantasma"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <Suspense fallback={<TableSkeleton rows={8} />}>
              <DraftFantasmaView 
                files={files}
                cyclistMetadata={cyclistMetadata}
                playerTeamMap={playerTeamMap}
                playerOrderMap={playerOrderMap}
              />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
