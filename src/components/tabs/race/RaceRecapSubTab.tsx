import React, { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useDataStore } from "../../../lib/stores/useDataStore";
import { useComputedStore } from "../../../lib/stores/useComputedStore";
import { useMyTeamStore } from "../../../lib/stores/useMyTeamStore";
import { useRaceAnalysisData } from "./analysis";
import {
  buildRaceRecapDeck,
  findRaceCategoryFromCalendar,
} from "../../recap/recapDataBuilder";
import { RecapViewer } from "../../recap/RecapViewer";

interface RaceRecapSubTabProps {
  raceDataObj: any;
  selectedRace: string;
  leaderboard: any[];
}

export const RaceRecapSubTab: React.FC<RaceRecapSubTabProps> = ({
  raceDataObj,
  selectedRace,
  leaderboard,
}) => {
  const { selectedSeason, carrerasData } = useDataStore(
    useShallow((s) => ({
      selectedSeason: s.selectedSeason,
      carrerasData: s.files?.carreras?.data,
    }))
  );
  const raceCategoryByName = useComputedStore((s) => s.raceCategoryByName);
  const favoriteTeamName = useMyTeamStore((s) => s.favoriteTeamName);

  const data = useRaceAnalysisData({
    raceDataObj,
    selectedRace,
    leaderboard,
  });

  const raceCategory = useMemo(
    () =>
      findRaceCategoryFromCalendar(
        selectedRace,
        raceCategoryByName,
        carrerasData
      ),
    [selectedRace, raceCategoryByName, carrerasData]
  );

  const deck = useMemo(
    () =>
      buildRaceRecapDeck({
        selectedRace,
        selectedSeason,
        raceCategory,
        isFinished: data.isFinished,
        totalPointsAwarded: data.totalPointsAwarded,
        totalTeams: data.totalTeams,
        avgPointsPerTeam: data.avgPointsPerTeam,
        leadMargin: data.leadMargin,
        rankedTeams: data.rankedTeams,
        topCyclists: data.topCyclists,
        retiredCyclists: data.retiredCyclists,
        sortedRetiredTeams: data.sortedRetiredTeams,
        stageWinnerSummary: data.stageWinnerSummary,
        teamsWithMaxStreak: data.teamsWithMaxStreak,
        maxStreakVal: data.maxStreakVal,
        lateDraftHighScores: data.lateDraftHighScores,
        earlyDraftLowScores: data.earlyDraftLowScores,
        getTeamLabel: data.getTeamLabel,
        favoriteTeamName,
      }),
    [selectedRace, selectedSeason, raceCategory, data, favoriteTeamName]
  );

  return <RecapViewer deck={deck} favoriteTeamName={favoriteTeamName} />;
};
