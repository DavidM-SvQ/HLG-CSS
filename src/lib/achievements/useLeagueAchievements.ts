import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useDataStore } from "../stores/useDataStore";
import { useComputedStore } from "../stores/useComputedStore";
import { computeLeagueAchievements } from "./achievementsEngine";
import {
  AchievementsCriteriaMap,
  parseAchievementsCriteria,
} from "./achievementsConfig";
import { LeagueAchievementsReport } from "./types";

interface UseLeagueAchievementsOptions {
  overrideCriteria?: AchievementsCriteriaMap;
  includeDisabled?: boolean;
}

export function useLeagueAchievements(
  options?: UseLeagueAchievementsOptions
): LeagueAchievementsReport {
  const { files, selectedSeason } = useDataStore(
    useShallow((s) => ({
      files: s.files,
      selectedSeason: s.selectedSeason,
    }))
  );

  const {
    leaderboard,
    uniqueRaces,
    raceWinners,
    cyclistMetadata,
    playerByCyclist,
    cyclistRoundMap,
    raceCategoryByName,
    globalTeamWinsCount,
    globalTeamPartialWinsCount,
  } = useComputedStore(
    useShallow((s) => ({
      leaderboard: s.leaderboard,
      uniqueRaces: s.uniqueRaces,
      raceWinners: s.raceWinners,
      cyclistMetadata: s.cyclistMetadata,
      playerByCyclist: s.playerByCyclist,
      cyclistRoundMap: s.cyclistRoundMap,
      raceCategoryByName: s.raceCategoryByName,
      globalTeamWinsCount: s.globalTeamWinsCount,
      globalTeamPartialWinsCount: s.globalTeamPartialWinsCount,
    }))
  );

  const storedCriteria = useMemo(
    () => parseAchievementsCriteria(files.configuracion?.data),
    [files.configuracion?.data]
  );

  const effectiveCriteria = options?.overrideCriteria ?? storedCriteria;
  const includeDisabled = options?.includeDisabled ?? false;

  return useMemo(
    () =>
      computeLeagueAchievements({
        season: selectedSeason,
        files,
        leaderboard,
        uniqueRaces,
        raceWinners,
        cyclistMetadata,
        playerByCyclist,
        cyclistRoundMap,
        raceCategoryByName,
        globalTeamWinsCount,
        globalTeamPartialWinsCount,
        criteria: effectiveCriteria,
        includeDisabled,
      }),
    [
      selectedSeason,
      files,
      leaderboard,
      uniqueRaces,
      raceWinners,
      cyclistMetadata,
      playerByCyclist,
      cyclistRoundMap,
      raceCategoryByName,
      globalTeamWinsCount,
      globalTeamPartialWinsCount,
      effectiveCriteria,
      includeDisabled,
    ]
  );
}
