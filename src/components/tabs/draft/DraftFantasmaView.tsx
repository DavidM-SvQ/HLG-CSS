import React, { useCallback, useState } from "react";
import {
  PixelGhost,
  PixelLayers,
  PixelRadar,
  PixelWand,
} from "../../ui/PixelArtIcons";
import { motion } from "motion/react";
import { useUrlState } from "../../../hooks/useUrlState";
import { cn } from "../../../lib/utils";
import { GhostDraftView } from "../tests/GhostDraftView";
import { useFreeAgentsAndWhatIfData } from "./hooks/useFreeAgentsAndWhatIfData";
import {
  WhatIfSimulatorPanel,
  type WhatIfPrefillRequest,
} from "./components/WhatIfSimulatorPanel";
import { FreeAgentsRadarPanel } from "./components/FreeAgentsRadarPanel";

type FantasmaSubTab = "puntos" | "rondas" | "simulador" | "radar";

export const DraftFantasmaView = ({
  files,
  leaderboard,
  cyclistMetadata,
  playerTeamMap,
  playerOrderMap,
  raceCategoryByName,
  selectedSeason,
}: any) => {
  const [subTab, setSubTab] = useUrlState<FantasmaSubTab>(
    "draftFantasmaSubtab",
    "puntos"
  );
  const [prefillRequest, setPrefillRequest] =
    useState<WhatIfPrefillRequest | null>(null);

  const seasonLabel = selectedSeason || "2026";

  const {
    seasonYear,
    freeAgents,
    totalFreeAgentPoints,
    monthlyLeaders,
    specialtySummaries,
    virtualTeam,
    availableMonths,
    availableCategories,
    teams,
    allCandidates,
  } = useFreeAgentsAndWhatIfData({
    files,
    leaderboard: leaderboard || [],
    cyclistMetadata: cyclistMetadata || {},
    playerTeamMap: playerTeamMap || {},
    playerOrderMap: playerOrderMap || {},
    raceCategoryByName: raceCategoryByName || {},
    selectedSeason: seasonLabel,
  });

  const handleSimulateOpportunity = useCallback(
    (jugador: string, pickNumber: number, replacementCyclist: string) => {
      setPrefillRequest({
        id: Date.now(),
        jugador,
        pickNumber,
        replacementCyclist,
      });
      setSubTab("simulador");
    },
    [setSubTab]
  );

  const handleSimulateFreeAgent = useCallback(
    (cyclistName: string) => {
      setPrefillRequest({
        id: Date.now(),
        replacementCyclist: cyclistName,
      });
      setSubTab("simulador");
    },
    [setSubTab]
  );

  const handleConsumePrefill = useCallback(() => {
    setPrefillRequest(null);
  }, []);

  const tabs: Array<{
    id: FantasmaSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "puntos", label: "Por puntos", icon: PixelGhost },
    { id: "rondas", label: "Por rondas", icon: PixelLayers },
    { id: "simulador", label: 'Simulador "¿Y si...?"', icon: PixelWand },
    { id: "radar", label: "Radar Agentes Libres", icon: PixelRadar },
  ];

  return (
    <div className="space-y-6">
      <div className="inline-flex flex-wrap bg-slate-200/75 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 p-1 rounded-xl gap-1 max-w-full">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5",
                isActive
                  ? "bg-white dark:bg-slate-900 text-slate-950 dark:text-amber-300 shadow-xs font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-700/50"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === "puntos" && (
        <motion.div
          key="puntos"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          <GhostDraftView
            files={files}
            cyclistMetadata={cyclistMetadata}
            playerTeamMap={playerTeamMap}
            playerOrderMap={playerOrderMap}
            mode="puntos"
            season={seasonLabel}
            onSimulateOpportunity={handleSimulateOpportunity}
          />
        </motion.div>
      )}

      {subTab === "rondas" && (
        <motion.div
          key="rondas"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          <GhostDraftView
            files={files}
            cyclistMetadata={cyclistMetadata}
            playerTeamMap={playerTeamMap}
            playerOrderMap={playerOrderMap}
            mode="rondas"
            season={seasonLabel}
            onSimulateOpportunity={handleSimulateOpportunity}
          />
        </motion.div>
      )}

      {subTab === "simulador" && (
        <motion.div
          key="simulador"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          <WhatIfSimulatorPanel
            season={seasonLabel}
            teams={teams}
            allCandidates={allCandidates}
            prefillRequest={prefillRequest}
            onConsumePrefill={handleConsumePrefill}
          />
        </motion.div>
      )}

      {subTab === "radar" && (
        <motion.div
          key="radar"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          <FreeAgentsRadarPanel
            season={seasonLabel}
            seasonYear={seasonYear}
            freeAgents={freeAgents}
            totalFreeAgentPoints={totalFreeAgentPoints}
            monthlyLeaders={monthlyLeaders}
            specialtySummaries={specialtySummaries}
            virtualTeam={virtualTeam}
            availableMonths={availableMonths}
            availableCategories={availableCategories}
            onSimulateCyclist={handleSimulateFreeAgent}
          />
        </motion.div>
      )}
    </div>
  );
};