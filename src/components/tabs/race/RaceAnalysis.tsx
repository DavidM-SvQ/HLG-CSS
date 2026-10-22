import React, { useState } from "react";
import { FileText, TrendingUp, Image } from "lucide-react";
import {
  RaceAnalysisProps,
  useRaceAnalysisData,
  RaceAutoAnalysisView,
  RaceInfographicView,
} from "./analysis";

export type { RaceAnalysisProps };

export const RaceAnalysis: React.FC<RaceAnalysisProps> = ({
  raceDataObj,
  selectedRace,
  leaderboard,
}) => {
  const [activeTab, setActiveTab] = useState<"auto" | "infographic">("auto");

  const data = useRaceAnalysisData({
    raceDataObj,
    selectedRace,
    leaderboard,
  });

  if (!raceDataObj) return null;

  return (
    <div
      id="race-report-analysis"
      className="bg-white border border-neutral-200 rounded-3xl shadow-sm overflow-hidden p-6 md:p-8 space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
        <div>
          <div className="flex items-center gap-2 text-blue-600 text-sm font-semibold tracking-wider uppercase mb-1">
            <FileText className="w-4 h-4" />
            Análisis de Rendimiento
          </div>
          <h3 className="text-xl md:text-2xl font-black text-neutral-900">
            Crónica y Análisis del Reporte
          </h3>
          <p className="text-neutral-500 text-xs md:text-sm mt-0.5">
            Evaluación dinámica de la clasificación de equipos, conceptos clave y abandonos de {selectedRace}.
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-neutral-100 p-1 rounded-xl shrink-0 self-start md:self-auto">
          <button
            onClick={() => setActiveTab("auto")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs md:text-sm font-bold transition-all duration-200 ${
              activeTab === "auto"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-neutral-500 hover:text-neutral-800"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Análisis de Datos
          </button>
          <button
            onClick={() => setActiveTab("infographic")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs md:text-sm font-bold transition-all duration-200 ${
              activeTab === "infographic"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-neutral-500 hover:text-neutral-800"
            }`}
          >
            <Image className="w-4 h-4 text-purple-500" />
            Infografía
          </button>
        </div>
      </div>

      {/* AUTO TAB */}
      {activeTab === "auto" && (
        <RaceAutoAnalysisView
          isFinished={data.isFinished}
          totalPointsAwarded={data.totalPointsAwarded}
          avgPointsPerTeam={data.avgPointsPerTeam}
          winnerTeam={data.winnerTeam}
          runnerUpTeam={data.runnerUpTeam}
          thirdPlaceTeam={data.thirdPlaceTeam}
          mostRetiredTeam={data.mostRetiredTeam}
          mostRetiredCount={data.mostRetiredCount}
          retiredCyclists={data.retiredCyclists}
          finalColumns={data.finalColumns}
          stageWinnerSummary={data.stageWinnerSummary}
          stageCols={data.stageCols}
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
          sortedRetiredTeams={data.sortedRetiredTeams}
          getTeamLabel={data.getTeamLabel}
          getCyclistLabel={data.getCyclistLabel}
        />
      )}

      {/* INFOGRAPHIC TAB */}
      {activeTab === "infographic" && (
        <RaceInfographicView
          selectedRace={selectedRace}
          isFinished={data.isFinished}
          totalPointsAwarded={data.totalPointsAwarded}
          totalTeams={data.totalTeams}
          avgPointsPerTeam={data.avgPointsPerTeam}
          winnerTeam={data.winnerTeam}
          runnerUpTeam={data.runnerUpTeam}
          thirdPlaceTeam={data.thirdPlaceTeam}
          rankedTeams={data.rankedTeams}
          topCyclists={data.topCyclists}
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
          stageWinnerSummary={data.stageWinnerSummary}
          leaderboard={leaderboard}
          getTeamLabel={data.getTeamLabel}
        />
      )}
    </div>
  );
};
