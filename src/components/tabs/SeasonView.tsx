import React, { Suspense } from "react";
import { Navigate } from "react-router-dom";
import { SeasonViewProvider } from "./season/SeasonViewProvider";
import { SeasonMilestones } from "./season/SeasonMilestones";
import {
  PixelBarChart,
  PixelTrophy,
  PixelCheckeredFlag,
  PixelGauge,
  PixelSwords,
  PixelTimeline,
  PixelClapperboard,
  PixelBadgeShield,
} from "../ui/PixelArtIcons";
import { cn } from "../../lib/utils";
import { useUrlState } from "../../hooks/useUrlState";
import { motion } from "motion/react";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import { useShallow } from "zustand/react/shallow";
import { useAuth } from "../../lib/auth/AuthContext";
import { useRecapVisibility } from "../../lib/config/recapConfig";
import { RecapLockedCard } from "../recap/RecapLockedCard";
import { TableSkeleton } from "../ui/Skeleton";
import { lazyWithRetry } from "../../lib/utils/lazyWithRetry";
import { EyeOff } from "lucide-react";

const SeasonPointsTab = lazyWithRetry(() => import("./season/SeasonPointsTab").then(m => ({ default: m.SeasonPointsTab })));
const SeasonWinsTab = lazyWithRetry(() => import("./season/SeasonWinsTab").then(m => ({ default: m.SeasonWinsTab })));
const SeasonPerformanceTab = lazyWithRetry(() => import("./season/performance/SeasonPerformanceTab").then(m => ({ default: m.SeasonPerformanceTab })));
const SeasonH2HTab = lazyWithRetry(() => import("./season/h2h/SeasonH2HTab").then(m => ({ default: m.SeasonH2HTab })));
const SeasonMultiSeasonTab = lazyWithRetry(() => import("./season/multiseason/SeasonMultiSeasonTab").then(m => ({ default: m.SeasonMultiSeasonTab })));
const SeasonRecapTab = lazyWithRetry(() => import("./season/recap/SeasonRecapTab").then(m => ({ default: m.SeasonRecapTab })));
const SeasonAchievementsTab = lazyWithRetry(() => import("../achievements/SeasonAchievementsTab").then(m => ({ default: m.SeasonAchievementsTab })));

export const SeasonView = () => {
  const files = useDataStore((s) => s.files);
  const selectedSeason = useDataStore((s) => s.selectedSeason);
  const { 
    leaderboard, 
    raceWinners, 
    uniqueRaces, 
    cyclistMetadata,
    playerTeamMap,
    playerByCyclist,
    globalTeamPartialWinsCount,
    globalTeamWinsCount,
    cyclistRoundMap,
    playerOrderMap,
    raceCategoryByName,
  } = useComputedStore(useShallow((s) => ({
    leaderboard: s.leaderboard,
    raceWinners: s.raceWinners,
    uniqueRaces: s.uniqueRaces,
    cyclistMetadata: s.cyclistMetadata,
    playerTeamMap: s.playerTeamMap,
    playerByCyclist: s.playerByCyclist,
    globalTeamPartialWinsCount: s.globalTeamPartialWinsCount,
    globalTeamWinsCount: s.globalTeamWinsCount,
    cyclistRoundMap: s.cyclistRoundMap,
    playerOrderMap: s.playerOrderMap,
    raceCategoryByName: s.raceCategoryByName,
  })));

  const { isAdmin } = useAuth();
  const { config: recapConfig, availability: recapAvailability } = useRecapVisibility();
  const canSeeRecapTab = recapAvailability.isSeasonRecapVisible || isAdmin;

  const [seasonSubTab, setSeasonSubTab] = useUrlState<"puntos" | "victorias" | "rendimiento" | "h2h" | "multitemporada" | "recap" | "logros" | "ciclistas">("seasonSubTab", "puntos");

  if (seasonSubTab === "ciclistas") {
    return <Navigate to="/cyclists" replace />;
  }

  return (
    <SeasonViewProvider 
      files={files}
      leaderboard={leaderboard}
      raceWinners={raceWinners}
      uniqueRaces={uniqueRaces}
      cyclistMetadata={cyclistMetadata}
      playerTeamMap={playerTeamMap}
      playerByCyclist={playerByCyclist}
      globalTeamPartialWinsCount={globalTeamPartialWinsCount}
      globalTeamWinsCount={globalTeamWinsCount}
      cyclistRoundMap={cyclistRoundMap}
      playerOrderMap={playerOrderMap}
    >
      <div className="space-y-8">
        {/* Season Sub-tabs Navigation & Race Progress */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-4 md:mb-6">
          {/* Sub-tabs Navigation */}
          <div className="flex bg-slate-200/75 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] p-1 rounded-xl w-full sm:w-auto overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] gap-1">
            {[
              { id: "puntos", label: "Puntos", icon: PixelBarChart, visible: true },
              { id: "victorias", label: "Victorias", icon: PixelTrophy, visible: true },
              { id: "rendimiento", label: "Rendimiento", icon: PixelGauge, visible: true },
              { id: "h2h", label: "Rivalidades (H2H)", icon: PixelSwords, visible: true },
              { id: "multitemporada", label: "Multi-Temporada", icon: PixelTimeline, visible: true },
              {
                id: "recap",
                label: "Recap",
                icon: PixelClapperboard,
                visible: canSeeRecapTab,
                hiddenForPublic: isAdmin && !recapAvailability.isSeasonRecapVisible,
              },
              { id: "logros", label: "Logros", icon: PixelBadgeShield, visible: true },
            ]
              .filter((tab) => tab.visible)
              .map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setSeasonSubTab(tab.id as "puntos" | "victorias" | "rendimiento" | "h2h" | "multitemporada" | "recap" | "logros")}
                className={cn(
                  "flex-1 sm:flex-none flex items-center justify-center gap-1.5 md:gap-2 px-4 sm:px-5 py-2 rounded-lg font-bold text-xs md:text-sm transition-all duration-150 whitespace-nowrap cursor-pointer",
                  seasonSubTab === tab.id
                    ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-[#2c3240]"
                )}
              >
                <tab.icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {"hiddenForPublic" in tab && tab.hiddenForPublic && (
                  <span
                    title="Oculto al público (vista previa de administrador)"
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-200 dark:bg-[#343b4a] text-[10px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    <EyeOff className="w-2.5 h-2.5" />
                    Oculto
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Carreras Terminadas Metric (solo vistas de temporada única) */}
          {seasonSubTab !== "multitemporada" && (
            <div className="flex items-center gap-3 px-4 py-2 bg-white dark:bg-[#1a1d24] rounded-xl border border-slate-200 dark:border-[#2f3644] shadow-2xs self-start sm:self-auto">
              <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-400/15 flex items-center justify-center font-bold shrink-0 border border-amber-200/70 dark:border-amber-400/30">
                <PixelCheckeredFlag className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Carreras Terminadas
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-base font-black text-slate-900 dark:text-slate-50 tabular-nums">
                    {uniqueRaces?.length || 0}
                  </span>
                  <span className="text-xs font-bold text-slate-400 dark:text-slate-500 tabular-nums">
                    / {files?.carreras?.data?.length || 0}
                  </span>
                  {files?.carreras?.data?.length ? (
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 ml-1 tabular-nums">
                      ({Math.round(((uniqueRaces?.length || 0) / files.carreras.data.length) * 100)}%)
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </div>

        {seasonSubTab === "puntos" && (
          <motion.div
            key="puntos"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="w-full"
          >
            <Suspense fallback={<TableSkeleton rows={12} />}>
              <SeasonPointsTab />
            </Suspense>
          </motion.div>
        )}
        {seasonSubTab === "victorias" && (
          <motion.div
            key="victorias"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="w-full"
          >
            <Suspense fallback={<TableSkeleton rows={12} />}>
              <SeasonWinsTab />
            </Suspense>
          </motion.div>
        )}
        {seasonSubTab === "rendimiento" && (
          <motion.div
            key="rendimiento"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="w-full"
          >
            <Suspense fallback={<TableSkeleton rows={10} />}>
              <SeasonPerformanceTab
                files={files}
                leaderboard={leaderboard}
                cyclistMetadata={cyclistMetadata}
                raceCategoryByName={raceCategoryByName}
                playerByCyclist={playerByCyclist}
                playerTeamMap={playerTeamMap}
                selectedSeason={selectedSeason}
              />
            </Suspense>
          </motion.div>
        )}
        {seasonSubTab === "h2h" && (
          <motion.div
            key="h2h"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="w-full"
          >
            <Suspense fallback={<TableSkeleton rows={10} />}>
              <SeasonH2HTab
                files={files}
                leaderboard={leaderboard}
                raceCategoryByName={raceCategoryByName}
                selectedSeason={selectedSeason}
              />
            </Suspense>
          </motion.div>
        )}
        {seasonSubTab === "multitemporada" && (
          <motion.div
            key="multitemporada"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="w-full"
          >
            <Suspense fallback={<TableSkeleton rows={10} />}>
              <SeasonMultiSeasonTab />
            </Suspense>
          </motion.div>
        )}
        {seasonSubTab === "recap" && (
          <motion.div
            key="recap"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="w-full space-y-4"
          >
            {canSeeRecapTab ? (
              <>
                {isAdmin && !recapAvailability.isSeasonRecapVisible && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#21252f] border border-slate-200 dark:border-[#343b4a] text-xs text-slate-700 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <EyeOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>
                        <strong>Vista previa de administrador:</strong> el Recap está oculto para los usuarios públicos ({recapAvailability.reasonLabel}).
                      </span>
                    </div>
                    <span className="font-semibold text-slate-500 dark:text-slate-400">
                      Editable en Admin → Configuración
                    </span>
                  </div>
                )}
                <Suspense fallback={<TableSkeleton rows={8} />}>
                  <SeasonRecapTab />
                </Suspense>
              </>
            ) : (
              <RecapLockedCard
                season={selectedSeason}
                availability={recapAvailability}
                enableBrowserNotification={recapConfig.enableBrowserNotification}
                onBack={() => setSeasonSubTab("puntos")}
              />
            )}
          </motion.div>
        )}
        {seasonSubTab === "logros" && (
          <motion.div
            key="logros"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="w-full"
          >
            <Suspense fallback={<TableSkeleton rows={8} />}>
              <SeasonAchievementsTab />
            </Suspense>
          </motion.div>
        )}

        {seasonSubTab !== "multitemporada" && seasonSubTab !== "recap" && seasonSubTab !== "logros" && (
          <SeasonMilestones leaderboard={leaderboard} files={files} cyclistMetadata={cyclistMetadata} raceWinners={raceWinners} />
        )}
      </div>
    </SeasonViewProvider>
  );
};

export default SeasonView;
