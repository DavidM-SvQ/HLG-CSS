import React, { useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useDataStore } from "../../../../lib/stores/useDataStore";
import { useComputedStore } from "../../../../lib/stores/useComputedStore";
import { useMyTeamStore } from "../../../../lib/stores/useMyTeamStore";
import { buildSeasonRecapDeck } from "../../../recap/recapDataBuilder";
import { RecapViewer } from "../../../recap/RecapViewer";
import { PixelClapperboard } from "../../../ui/PixelArtIcons";

export const SeasonRecapTab: React.FC = () => {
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
    playerTeamMap,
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
      playerTeamMap: s.playerTeamMap,
      cyclistRoundMap: s.cyclistRoundMap,
      raceCategoryByName: s.raceCategoryByName,
      globalTeamWinsCount: s.globalTeamWinsCount,
      globalTeamPartialWinsCount: s.globalTeamPartialWinsCount,
    }))
  );

  const favoriteTeamName = useMyTeamStore((s) => s.favoriteTeamName);
  const [spotlightManager, setSpotlightManager] = useState<string | undefined>(
    undefined
  );

  const effectiveSpotlight = spotlightManager ?? (favoriteTeamName || "__league__");

  const deck = useMemo(
    () =>
      buildSeasonRecapDeck({
        selectedSeason,
        files,
        leaderboard,
        uniqueRaces,
        raceWinners,
        cyclistMetadata,
        playerByCyclist,
        playerTeamMap,
        cyclistRoundMap,
        raceCategoryByName,
        globalTeamWinsCount,
        globalTeamPartialWinsCount,
        spotlightManager: effectiveSpotlight,
        favoriteTeamName,
      }),
    [
      selectedSeason,
      files,
      leaderboard,
      uniqueRaces,
      raceWinners,
      cyclistMetadata,
      playerByCyclist,
      playerTeamMap,
      cyclistRoundMap,
      raceCategoryByName,
      globalTeamWinsCount,
      globalTeamPartialWinsCount,
      effectiveSpotlight,
      favoriteTeamName,
    ]
  );

  if (!leaderboard || leaderboard.length === 0) {
    return (
      <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-400/15 border border-amber-200/80 dark:border-amber-400/30 flex items-center justify-center mx-auto">
          <PixelClapperboard className="w-7 h-7" />
        </div>
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
          Aún no hay datos para generar el Recap {selectedSeason}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Cuando se carguen el draft y los primeros resultados de la temporada, aquí tendrás una presentación visual interactiva lista para descargar y compartir.
        </p>
      </div>
    );
  }

  return (
    <RecapViewer
      deck={deck}
      spotlightManager={effectiveSpotlight}
      onSpotlightManagerChange={setSpotlightManager}
      favoriteTeamName={favoriteTeamName}
    />
  );
};

export default SeasonRecapTab;
