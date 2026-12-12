import { useMemo } from "react";
import {
  norm,
  getVal,
  buildRaceMonthsMap,
  aggregateBaseSeasonStats,
  buildRaceWinnersAndTopTeams,
} from "./helpers/seasonReportCore";
import {
  buildCyclistStatsAndNoDraft,
  buildPanenkitaSection,
} from "./helpers/seasonReportCyclists";
import {
  buildMinMaxAndBestPicks,
  buildRoundGridAndDetails,
} from "./helpers/seasonReportRounds";

export { norm, getVal };

export function useSeasonReportData({
  files,
  leaderboard,
  selectedMonths,
  requireSelectedMonths,
}: any) {
  const raceMonths = useMemo(
    () => buildRaceMonthsMap(files?.carreras?.data),
    [files?.carreras?.data]
  );

  const availableMonths = useMemo(() => {
    return Array.from(new Set(Object.values(raceMonths)) as Set<number>).sort(
      (a, b) => a - b
    );
  }, [raceMonths]);

  const visibleRaces = useMemo(() => {
    if (requireSelectedMonths && (!selectedMonths || selectedMonths.length === 0)) {
      return new Set<string>();
    }
    if (selectedMonths && selectedMonths.length > 0) {
      const selected = selectedMonths.map(Number);
      return new Set(
        Object.keys(raceMonths).filter((race) => selected.includes(raceMonths[race]))
      );
    }
    return new Set(Object.keys(raceMonths));
  }, [raceMonths, selectedMonths, requireSelectedMonths]);

  const monthReportData = useMemo(() => {
    if (requireSelectedMonths && (!selectedMonths || selectedMonths.length === 0)) {
      return null;
    }

    const agg = aggregateBaseSeasonStats(leaderboard, visibleRaces, raceMonths);
    const { raceWinners, topTeams } = buildRaceWinnersAndTopTeams(
      files,
      leaderboard,
      visibleRaces,
      agg
    );
    const {
      cyclistStats,
      monthlyCyclistTeamMap,
      topCyclists,
      eleccionesList,
      topNoDraftCyclists,
    } = buildCyclistStatsAndNoDraft(files, leaderboard, visibleRaces, agg);
    const { minMaxTeam, minMaxRound, bestPicks } = buildMinMaxAndBestPicks(
      leaderboard,
      agg,
      monthlyCyclistTeamMap,
      eleccionesList
    );
    const { panenkitaTopTeams, panenkitaTopCyclists, bestPanenkitaTeams } =
      buildPanenkitaSection(leaderboard, visibleRaces, agg);
    const {
      allRounds,
      roundStats,
      allTeams,
      roundTeamCyclistDetails,
      roundTeamPoints,
    } = buildRoundGridAndDetails(leaderboard, visibleRaces, agg, cyclistStats, topTeams);

    return {
      topTeams,
      raceWinners,
      topCyclists,
      roundTeamPoints,
      roundTeamCyclistDetails,
      minMaxTeam,
      minMaxRound,
      bestPicks,
      topNoDraftCyclists,
      panenkitaTopTeams,
      panenkitaTopCyclists,
      bestPanenkitaTeams,
      roundStats,
      allRounds,
      allTeams,
    };
  }, [
    selectedMonths,
    leaderboard,
    visibleRaces,
    raceMonths,
    files?.carreras?.data,
    files?.ciclistas?.data,
    files?.equipos?.data,
    files?.resultados?.data,
    files?.elecciones?.data,
    requireSelectedMonths,
  ]);

  return { availableMonths, monthReportData };
}
