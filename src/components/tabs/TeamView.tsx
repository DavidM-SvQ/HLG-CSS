import React, { Suspense, useEffect } from "react";
import { CheckCircle2, Camera, CloudDownload, Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "../../lib/utils";
import { useTableScreenshot } from "../../hooks/useTableScreenshot";
import { useTeamData } from "./team/hooks/useTeamData";
import { useFormattedTeams } from "./team/hooks/useFormattedTeams";
import { TableSkeleton } from "../ui/Skeleton";
import { lazyWithRetry } from "../../lib/utils/lazyWithRetry";

const TeamKPIs = lazyWithRetry(() => import("./team/TeamKPIs").then(m => ({ default: m.TeamKPIs })));
const TeamTrophyRoom = lazyWithRetry(() => import("./team/TeamTrophyRoom").then(m => ({ default: m.TeamTrophyRoom })));
const TeamCyclistsTable = lazyWithRetry(() => import("./team/TeamCyclistsTable").then(m => ({ default: m.TeamCyclistsTable })));
import { TeamAchievementsStrip } from "../achievements/TeamAchievementsStrip";
import { TeamSelector } from "./team/TeamSelector";
import { Button } from "../ui/button";
import { useUrlState } from "../../hooks/useUrlState";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import { useMyTeamStore, isFavoriteTeamMatch } from "../../lib/stores/useMyTeamStore";
import { useShallow } from "zustand/react/shallow";

export const TeamView = () => {
  const files = useDataStore((s) => s.files);
  const { 
    leaderboard, 
    raceWinners, 
    globalTeamPartialWinsCount, 
    cyclistMetadata 
  } = useComputedStore(useShallow((s) => ({
    leaderboard: s.leaderboard,
    raceWinners: s.raceWinners,
    globalTeamPartialWinsCount: s.globalTeamPartialWinsCount,
    cyclistMetadata: s.cyclistMetadata,
  })));

  const [selectedTeam, setSelectedTeam] = useUrlState<string>("selected_team", "");
  const { favoriteTeamName, setFavoriteTeam, clearFavoriteTeam } = useMyTeamStore(
    useShallow((s) => ({
      favoriteTeamName: s.favoriteTeamName,
      setFavoriteTeam: s.setFavoriteTeam,
      clearFavoriteTeam: s.clearFavoriteTeam,
    }))
  );

  const { ref: teamGlobalRef, isCopying: isTeamGlobalCopying, handleCopyImage, handleDownloadImage } = useTableScreenshot<HTMLDivElement>();

  const formattedTeams = useFormattedTeams(files);

  // Auto-select user's favorite team when opening Equipos tab with no team selected
  useEffect(() => {
    if (!selectedTeam && favoriteTeamName && formattedTeams.length > 0) {
      const match = formattedTeams.find((t) =>
        isFavoriteTeamMatch(favoriteTeamName, t.value, t.label)
      );
      if (match) {
        setSelectedTeam(match.value);
      }
    }
  }, [selectedTeam, favoriteTeamName, formattedTeams, setSelectedTeam]);

  const isSelectedMyTeam = Boolean(
    selectedTeam && isFavoriteTeamMatch(favoriteTeamName, selectedTeam)
  );

  const teamComputedData = useTeamData({
    selectedTeam,
    leaderboard,
    raceWinners,
    globalTeamPartialWinsCount,
    files,
    formattedTeams,
    cyclistMetadata,
  });

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl shadow-sm p-6">
      <TeamSelector 
        selectedTeam={selectedTeam}
        setSelectedTeam={setSelectedTeam}
        formattedTeams={formattedTeams}
      />

      {selectedTeam && teamComputedData ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (isSelectedMyTeam) {
                  clearFavoriteTeam();
                  toast.info("Seguimiento de Mi Equipo desactivado");
                } else {
                  setFavoriteTeam(selectedTeam);
                  toast.success(`"${selectedTeam}" marcado como Mi Equipo`);
                }
              }}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold border transition-colors",
                isSelectedMyTeam
                  ? "bg-amber-50 dark:bg-amber-400/15 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-300 hover:bg-amber-100"
                  : "bg-neutral-50 dark:bg-[#242934] border-neutral-200 dark:border-[#343b4a] text-neutral-700 dark:text-slate-200 hover:bg-neutral-100"
              )}
              title="Marca este equipo como tu favorito para resaltarlo en toda la web y ver su resumen rápido"
            >
              <Star
                className={cn(
                  "w-4 h-4",
                  isSelectedMyTeam
                    ? "fill-amber-500 text-amber-500"
                    : "text-neutral-400"
                )}
              />
              {isSelectedMyTeam ? "Mi Equipo (activo)" : "Marcar como Mi Equipo"}
            </Button>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm"
                onClick={() => handleCopyImage()}
                className="flex items-center gap-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
                title="Copiar imagen"
              >
                {isTeamGlobalCopying ? (
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
                Copiar Imagen
              </Button>
              <Button variant="ghost" size="sm"
                onClick={() => handleDownloadImage({ fileName: `equipo-${selectedTeam.replace(/\s+/g, "-").toLowerCase()}.png` })}
                className="flex items-center gap-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
                title="Descargar"
              >
                <CloudDownload className="w-4 h-4" />
                Descargar
              </Button>
            </div>
          </div>
          <div
            ref={teamGlobalRef}
            className="space-y-8 bg-white p-6 -mx-6 -mt-6 sm:mx-0 sm:mt-0 sm:p-6 sm:bg-white sm:border sm:border-neutral-200 sm:shadow-sm rounded-2xl group"
          >
            {/* Title for image */}
            <div className="text-center mb-2">
              <h2 className="text-2xl font-bold text-neutral-900">
                {selectedTeam}
              </h2>
              <p className="text-sm text-neutral-500">
                Resumen de la temporada
              </p>
            </div>

            <Suspense fallback={<div className="p-4"><TableSkeleton rows={3} /></div>}>
              <TeamKPIs 
                teamPlayer={teamComputedData.teamPlayer}
                teamWins={teamComputedData.teamWins}
                teamPartialWins={teamComputedData.teamPartialWins}
                avgAge={teamComputedData.avgAge}
                unscoredCount={teamComputedData.unscoredCount}
                undebutedCount={teamComputedData.undebutedCount}
                currentPuesto={teamComputedData.currentPuesto}
                difConOrden={teamComputedData.difConOrden}
              />
            </Suspense>

            <div>
              <Suspense fallback={<div className="p-4"><TableSkeleton rows={4} /></div>}>
                <TeamTrophyRoom 
                  teamWins={teamComputedData.teamWins}
                  raceWinners={raceWinners}
                  selectedTeam={selectedTeam}
                  teamPlayer={teamComputedData.teamPlayer}
                  files={files}
                />
              </Suspense>

              <TeamAchievementsStrip selectedTeam={selectedTeam} />

              <h3 className="font-semibold text-xl text-neutral-900 border-b pb-3 mb-4 flex items-center gap-2">
                Plantilla del Equipo
              </h3>
              
              <Suspense fallback={<div className="p-4"><TableSkeleton rows={8} /></div>}>
                <TeamCyclistsTable cyclistStats={teamComputedData.cyclistStats} />
              </Suspense>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-neutral-500">
          Selecciona un equipo para ver sus estadísticas y plantilla.
        </div>
      )}
    </div>
  );
};
