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
  const { eleccionesData, configuracionData, selectedSeason } = useDataStore(
    useShallow((s) => ({
      eleccionesData: s.files.elecciones?.data,
      configuracionData: s.files.configuracion?.data,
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
    workerAchievementsReport,
    workerAchievementsSignature,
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
      workerAchievementsReport: s.achievementsReport,
      workerAchievementsSignature: s.achievementsSignature,
    }))
  );

  const storedCriteria = useMemo(
    () => parseAchievementsCriteria(configuracionData),
    [configuracionData]
  );

  const hasCustomOptions = Boolean(options?.overrideCriteria || options?.includeDisabled);
  const effectiveCriteria = options?.overrideCriteria ?? storedCriteria;
  const includeDisabled = options?.includeDisabled ?? false;

  const expectedSignature = useMemo(() => {
    if (hasCustomOptions || !leaderboard.length) return "";
    return [
      selectedSeason,
      leaderboard.length,
      leaderboard[0]?.puntos ?? 0,
      uniqueRaces.length,
      eleccionesData?.length ?? 0,
      JSON.stringify(storedCriteria),
    ].join("|");
  }, [
    hasCustomOptions,
    selectedSeason,
    leaderboard,
    uniqueRaces.length,
    eleccionesData?.length,
    storedCriteria,
  ]);

  const canUseWorkerReport =
    !hasCustomOptions &&
    workerAchievementsReport !== null &&
    expectedSignature !== "" &&
    workerAchievementsSignature === expectedSignature;

  return useMemo(() => {
    if (canUseWorkerReport && workerAchievementsReport) {
      return workerAchievementsReport;
    }

    return computeLeagueAchievements({
      season: selectedSeason,
      elecciones: eleccionesData ?? [],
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
    });
  }, [
    canUseWorkerReport,
    workerAchievementsReport,
    selectedSeason,
    eleccionesData,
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
  ]);
}
