import React from "react";
import { AlertCircle } from "lucide-react";
import { RaceAnalysisMetricsGrid } from "./RaceAnalysisMetricsGrid";
import { RaceNarrativeCard } from "./RaceNarrativeCard";
import { RacePodiumSidebar } from "./RacePodiumSidebar";
import { StageWinnerSummaryItem, SortedRetiredTeamItem } from "./types";

export interface RaceAutoAnalysisViewProps {
  isFinished: boolean;
  totalPointsAwarded: number;
  avgPointsPerTeam: number;
  winnerTeam: any;
  runnerUpTeam: any;
  thirdPlaceTeam: any;
  mostRetiredTeam: string;
  mostRetiredCount: number;
  retiredCyclists: any[];
  finalColumns: any[];
  stageWinnerSummary: StageWinnerSummaryItem[];
  stageCols: any[];
  teamsScoredAllStages: any[];
  teamsWithMaxStreak: any[];
  maxStreakVal: number;
  teamsWithMaxActiveStreak: any[];
  maxActiveStreakVal: number;
  teamsNeverScored: any[];
  teamsWithMaxDrought: any[];
  maxDroughtVal: number;
  lateDraftHighScores: any[];
  earlyDraftLowScores: any[];
  topCyclists: any[];
  sortedRetiredTeams: SortedRetiredTeamItem[];
  getTeamLabel: (t: any) => string;
  getCyclistLabel: (c: any) => string;
}

export const RaceAutoAnalysisView: React.FC<RaceAutoAnalysisViewProps> = ({
  isFinished,
  totalPointsAwarded,
  avgPointsPerTeam,
  winnerTeam,
  runnerUpTeam,
  thirdPlaceTeam,
  mostRetiredTeam,
  mostRetiredCount,
  retiredCyclists,
  finalColumns,
  stageWinnerSummary,
  stageCols,
  teamsScoredAllStages,
  teamsWithMaxStreak,
  maxStreakVal,
  teamsWithMaxActiveStreak,
  maxActiveStreakVal,
  teamsNeverScored,
  teamsWithMaxDrought,
  maxDroughtVal,
  lateDraftHighScores,
  earlyDraftLowScores,
  topCyclists,
  sortedRetiredTeams,
  getTeamLabel,
  getCyclistLabel,
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {!isFinished && (
        <div className="flex items-start gap-3 bg-amber-50/70 border border-amber-200/80 p-4 rounded-2xl text-xs md:text-sm text-amber-800 shadow-sm">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong className="font-extrabold text-amber-900 block">Carrera en Curso</strong>
            <p className="mt-0.5 leading-relaxed text-neutral-600">
              Este reporte corresponde a una carrera que aún no ha concluido oficialmente. Todos los datos, estadísticas, estrellas de la carrera y análisis mostrados a continuación son provisionales y se actualizarán dinámicamente según se registren nuevos resultados.
            </p>
          </div>
        </div>
      )}

      {/* Key Metric Badges */}
      <RaceAnalysisMetricsGrid
        totalPointsAwarded={totalPointsAwarded}
        avgPointsPerTeam={avgPointsPerTeam}
        isFinished={isFinished}
        winnerTeam={winnerTeam}
        mostRetiredTeam={mostRetiredTeam}
        mostRetiredCount={mostRetiredCount}
        retiredCyclistsCount={retiredCyclists.length}
        getTeamLabel={getTeamLabel}
      />

      {/* Deep Analytical Insight Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <RaceNarrativeCard
          isFinished={isFinished}
          winnerTeam={winnerTeam}
          runnerUpTeam={runnerUpTeam}
          thirdPlaceTeam={thirdPlaceTeam}
          finalColumns={finalColumns}
          stageWinnerSummary={stageWinnerSummary}
          stageCols={stageCols}
          teamsScoredAllStages={teamsScoredAllStages}
          teamsWithMaxStreak={teamsWithMaxStreak}
          maxStreakVal={maxStreakVal}
          teamsWithMaxActiveStreak={teamsWithMaxActiveStreak}
          maxActiveStreakVal={maxActiveStreakVal}
          teamsNeverScored={teamsNeverScored}
          teamsWithMaxDrought={teamsWithMaxDrought}
          maxDroughtVal={maxDroughtVal}
          lateDraftHighScores={lateDraftHighScores}
          earlyDraftLowScores={earlyDraftLowScores}
          retiredCyclists={retiredCyclists}
          mostRetiredTeam={mostRetiredTeam}
          mostRetiredCount={mostRetiredCount}
          getTeamLabel={getTeamLabel}
          getCyclistLabel={getCyclistLabel}
        />

        {/* Right Sidebar stats */}
        <RacePodiumSidebar
          topCyclists={topCyclists}
          retiredCyclists={retiredCyclists}
          sortedRetiredTeams={sortedRetiredTeams}
          getCyclistLabel={getCyclistLabel}
        />
      </div>
    </div>
  );
};
