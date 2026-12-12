import React, { Suspense } from "react";
import { Navigate } from "react-router-dom";
import { SeasonViewProvider } from "./season/SeasonViewProvider";
import { SeasonMilestones } from "./season/SeasonMilestones";
import { BarChart3, Trophy, Flag } from "lucide-react";
import { cn } from "../../lib/utils";
import { useUrlState } from "../../hooks/useUrlState";
import { motion } from "motion/react";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import { useShallow } from "zustand/react/shallow";
import { TableSkeleton } from "../ui/Skeleton";

const SeasonPointsTab = React.lazy(() => import("./season/SeasonPointsTab").then(m => ({ default: m.SeasonPointsTab })));
const SeasonWinsTab = React.lazy(() => import("./season/SeasonWinsTab").then(m => ({ default: m.SeasonWinsTab })));

export const SeasonView = () => {
  const files = useDataStore((s) => s.files);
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
    playerOrderMap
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
  })));

  const [seasonSubTab, setSeasonSubTab] = useUrlState<"puntos" | "victorias" | "ciclistas">("seasonSubTab", "puntos");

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
          <div className="flex bg-slate-200/75 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 p-1 rounded-xl w-full sm:w-auto overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] gap-1">
            {[
              { id: "puntos", label: "Puntos", icon: BarChart3 },
              { id: "victorias", label: "Victorias", icon: Trophy },
            ].map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setSeasonSubTab(tab.id as "puntos" | "victorias")}
                className={cn(
                  "flex-1 sm:flex-none flex items-center justify-center gap-1.5 md:gap-2 px-4 sm:px-6 py-2 rounded-lg font-bold text-xs md:text-sm transition-all duration-150 whitespace-nowrap cursor-pointer",
                  seasonSubTab === tab.id
                    ? "bg-white dark:bg-slate-900 text-slate-950 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-700/50"
                )}
              >
                <tab.icon className={cn("w-3.5 h-3.5 md:w-4 md:h-4", seasonSubTab === tab.id && "text-amber-600 dark:text-amber-400")} />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Carreras Terminadas Metric */}
          <div className="flex items-center gap-3 px-4 py-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs self-start sm:self-auto">
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-400/15 text-amber-700 dark:text-amber-400 flex items-center justify-center font-bold shrink-0 border border-amber-200/70 dark:border-amber-400/30">
              <Flag className="w-4 h-4" />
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

  <SeasonMilestones leaderboard={leaderboard} files={files} cyclistMetadata={cyclistMetadata} raceWinners={raceWinners} />
</div>
    </SeasonViewProvider>
  );
};

export default SeasonView;
