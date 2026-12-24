import React from "react";
import { RaceAdminReport } from "./RaceAdminReport";
import { RacePodium } from "./RacePodium";
import { RaceTeamsList } from "./RaceTeamsList";
import { RaceStats } from "./RaceStats";
import { RaceAnalysis } from "./RaceAnalysis";
import { useRaceAnalysisData } from "./analysis";
import { RaceAiChroniclePanel } from "./analysis/RaceAiChroniclePanel";
import { RaceRecapSubTab } from "./RaceRecapSubTab";
import { useUrlState } from "../../../hooks/useUrlState";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useDataStore } from "../../../lib/stores/useDataStore";
import { useRecapVisibility } from "../../../lib/config/recapConfig";
import { RecapLockedCard } from "../../recap/RecapLockedCard";
import { cn } from "../../../lib/utils";
import { PixelCheckeredFlag, PixelClapperboard, PixelQuill } from "../../ui/PixelArtIcons";
import { EyeOff } from "lucide-react";

export interface RaceResultsProps {
  isAdminReport: boolean;
  selectedRace: string;
  leaderboard: any[];
  raceDataObj: any;
}

const RaceAiChronicleSubTab: React.FC<{
  raceDataObj: any;
  selectedRace: string;
  leaderboard: any[];
}> = ({ raceDataObj, selectedRace, leaderboard }) => {
  const data = useRaceAnalysisData({
    raceDataObj,
    selectedRace,
    leaderboard,
  });

  return (
    <RaceAiChroniclePanel
      selectedRace={selectedRace}
      isFinished={data.isFinished}
      rankedTeams={data.rankedTeams}
      stageWinnerSummary={data.stageWinnerSummary}
      retiredCyclists={data.retiredCyclists}
      sortedRetiredTeams={data.sortedRetiredTeams}
      teamsScoredAllStages={data.teamsScoredAllStages}
      teamsWithMaxStreak={data.teamsWithMaxStreak}
      maxStreakVal={data.maxStreakVal}
      teamsWithMaxActiveStreak={data.teamsWithMaxActiveStreak}
      maxActiveStreakVal={data.maxActiveStreakVal}
      teamsNeverScored={data.teamsNeverScored}
      teamsWithMaxDrought={data.teamsWithMaxDrought}
      maxDroughtVal={data.maxDroughtVal}
      lateDraftHighScores={data.lateDraftHighScores}
      earlyDraftLowScores={data.earlyDraftLowScores}
      topCyclists={data.topCyclists}
      getTeamLabel={data.getTeamLabel}
      getCyclistLabel={data.getCyclistLabel}
    />
  );
};

export const RaceResults = ({
  isAdminReport,
  selectedRace,
  leaderboard,
  raceDataObj,
}: RaceResultsProps) => {
  const { isAdmin } = useAuth();
  const selectedSeason = useDataStore((s) => s.selectedSeason);
  const { config: recapConfig, availability: recapAvailability } = useRecapVisibility();
  const canSeeRaceRecap = recapAvailability.isRaceRecapVisible || isAdmin;

  const [raceSubTab, setRaceSubTab] = useUrlState<"clasificacion" | "recap" | "cronista_ia">(
    "raceSubTab",
    "clasificacion"
  );

  if (!raceDataObj) return null;

  const {
    raceTeams,
    rankedTeams,
    maxUniqueCyclists,
    minUniqueCyclists,
    maxRacePoints,
    minRacePoints,
    maxRacePartialWins,
    minRacePartialWins,
    finalColumns,
    teamStagePoints,
    maxPointsByCol,
    raceCyclists,
    maxCyclistRacePoints,
    minCyclistRacePoints,
    maxCyclistPointsByCol,
    __textValue,
    retiredCyclists,
  } = raceDataObj;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Race Results Sub-tabs Navigation */}
      <div className="flex bg-slate-200/75 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] p-1 rounded-xl w-full sm:w-fit overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] gap-1">
        {[
          { id: "clasificacion", label: "Clasificación y Análisis", icon: PixelCheckeredFlag, visible: true },
          {
            id: "recap",
            label: "Recap Visual",
            icon: PixelClapperboard,
            visible: canSeeRaceRecap,
            hiddenForPublic: isAdmin && !recapAvailability.isRaceRecapVisible,
          },
          { id: "cronista_ia", label: "Cronista IA", icon: PixelQuill, visible: true },
        ]
          .filter((tab) => tab.visible)
          .map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setRaceSubTab(tab.id as "clasificacion" | "recap" | "cronista_ia")}
            className={cn(
              "flex-1 sm:flex-none flex items-center justify-center gap-1.5 md:gap-2 px-4 sm:px-5 py-2 rounded-lg font-bold text-xs md:text-sm transition-all duration-150 whitespace-nowrap cursor-pointer",
              raceSubTab === tab.id
                ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-[#2c3240]"
            )}
          >
            <tab.icon className="w-4 h-4 shrink-0" />
            <span>{tab.label}</span>
            {"hiddenForPublic" in tab && tab.hiddenForPublic && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-200 dark:bg-[#343b4a] text-[10px] font-bold text-slate-600 dark:text-slate-300">
                <EyeOff className="w-2.5 h-2.5" />
                Oculto
              </span>
            )}
          </button>
        ))}
      </div>

      {raceSubTab === "clasificacion" ? (
        <div className="space-y-10">
          <RaceAdminReport
            isAdminReport={isAdminReport}
            rankedTeams={rankedTeams}
            raceCyclists={raceCyclists}
            textValue={__textValue}
          />

          <RacePodium rankedTeams={rankedTeams} />

          <RaceTeamsList
            rankedTeams={rankedTeams}
            maxUniqueCyclists={maxUniqueCyclists}
            minRacePoints={minRacePoints}
            maxRacePoints={maxRacePoints}
            minRacePartialWins={minRacePartialWins}
            maxRacePartialWins={maxRacePartialWins}
          />

          <RaceStats
            raceCyclists={raceCyclists}
            minCyclistRacePoints={minCyclistRacePoints}
            maxCyclistRacePoints={maxCyclistRacePoints}
            maxCyclistPointsByCol={maxCyclistPointsByCol}
            finalColumns={finalColumns}
            teamStagePoints={teamStagePoints}
            maxPointsByCol={maxPointsByCol}
            retiredCyclists={retiredCyclists}
            raceTeams={raceTeams}
            selectedRace={selectedRace}
            leaderboard={leaderboard}
          />

          <RaceAnalysis
            raceDataObj={raceDataObj}
            selectedRace={selectedRace}
            leaderboard={leaderboard}
          />
        </div>
      ) : raceSubTab === "recap" ? (
        canSeeRaceRecap ? (
          <RaceRecapSubTab
            raceDataObj={raceDataObj}
            selectedRace={selectedRace}
            leaderboard={leaderboard}
          />
        ) : (
          <RecapLockedCard
            season={selectedSeason}
            availability={recapAvailability}
            enableBrowserNotification={recapConfig.enableBrowserNotification}
            onBack={() => setRaceSubTab("clasificacion")}
            backLabel="Volver a Clasificación de la carrera"
          />
        )
      ) : (
        <RaceAiChronicleSubTab
          raceDataObj={raceDataObj}
          selectedRace={selectedRace}
          leaderboard={leaderboard}
        />
      )}
    </div>
  );
};
