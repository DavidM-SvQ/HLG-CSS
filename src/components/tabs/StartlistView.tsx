import { StartlistFilters } from "./season/StartlistFilters";
import { StartlistTable } from "./season/StartlistTable";
import { StartlistPointsTable } from "./season/StartlistPointsTable";
import React, { useRef, useEffect } from "react";
import { List } from "lucide-react";
import { RacePredictorPanel } from "./startlist/predictor/RacePredictorPanel";
import { RaceAiPreviewCard } from "./startlist/predictor/RaceAiPreviewCard";
import { cn } from "../../lib/utils";
import {
  formatNumberSpanish,
  getVal,
  isSameRace,
} from "../../lib/data-processing";
import { calculatePages } from "./season/hooks/useStartlistUtils";
import { useStartlistExports } from "./season/hooks/useStartlistExports";
import { useStartlistData } from "../../hooks/useStartlistData";
import { useStartlistState } from "./season/hooks/useStartlistState";
import { useUrlState } from "../../hooks/useUrlState";
import { trackEvent } from "../../lib/analytics/trackEvent";
import { ReportCard } from "../ui/ReportCard";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import { useShallow } from "zustand/react/shallow";
import { getRaceTheme } from "../../lib/utils/themeUtils";
import { SearchableRaceSelect } from "../ui/SearchableRaceSelect";
import { PixelClipboard, PixelQuill } from "../ui/PixelArtIcons";

export const StartlistView = () => {
  const files = useDataStore((s) => s.files);
  const {
    cyclistMetadata,
    cyclistRoundMap,
    playerTeamMap,
    playerOrderMap,
  } = useComputedStore(
    useShallow((s) => ({
      cyclistMetadata: s.cyclistMetadata,
      cyclistRoundMap: s.cyclistRoundMap,
      playerTeamMap: s.playerTeamMap,
      playerOrderMap: s.playerOrderMap,
    }))
  );

  const [startlistSubTab, setStartlistSubTab] = useUrlState<"startlist" | "previa_ia">(
    "startlistSubTab",
    "startlist"
  );

  const {
    publicStartlistRace,
    setPublicStartlistRace,
    startlistSortCol,
    setStartlistSortCol,
    startlistSortDir,
    setStartlistSortDir,
    startlistFilterTeam,
    setStartlistFilterTeam,
    startlistFilterRondas,
    setStartlistFilterRondas,
    startlistFilterDiasMin,
    setStartlistFilterDiasMin,
    startlistFilterDiasMax,
    setStartlistFilterDiasMax,
    startlistFilterDebut,
    setStartlistFilterDebut,
    startlistFilterPuntosMin,
    setStartlistFilterPuntosMin,
    startlistFilterPuntosMax,
    setStartlistFilterPuntosMax,
    isStartlistTableExpanded,
    setIsStartlistTableExpanded,
    isPointsExpanded,
    setIsPointsExpanded,
  } = useStartlistState();

  const { startlistArray, raceCategory, racePoints, memoizedData } = useStartlistData(
    files,
    publicStartlistRace,
    setPublicStartlistRace,
    cyclistMetadata,
    cyclistRoundMap,
    playerTeamMap,
    playerOrderMap,
    startlistFilterTeam,
    startlistFilterRondas,
    startlistFilterDiasMin,
    startlistFilterDiasMax,
    startlistFilterDebut,
    startlistFilterPuntosMin,
    startlistFilterPuntosMax,
    startlistSortCol,
    startlistSortDir
  );

  const lastTrackedStartlistRef = useRef<string | null>(null);

  useEffect(() => {
    if (publicStartlistRace && publicStartlistRace !== lastTrackedStartlistRef.current) {
      lastTrackedStartlistRef.current = publicStartlistRace;
      trackEvent("page_view", {
        page: "app_navigation",
        publicTab: "startlist",
        baseTab: "startlist",
        selectedRace: publicStartlistRace,
      });
    }
  }, [publicStartlistRace]);

  const startlistTableRef = useRef<HTMLDivElement>(null);
  const startlistScrollRef = useRef<HTMLDivElement>(null);
  const startlistTeamsTableRef = useRef<HTMLDivElement>(null);
  const pointsTableRef = useRef<HTMLDivElement>(null);

  const {
    isStartlistCopying,
    isStartlistTextCopying,
    isPointsTextCopying,
    isPointsImageCopying,
    handleCopyStartlist,
    handleDownloadStartlist,
    handleCopyStartlistText,
    handleCopyPoints,
    handleCopyPointsImage,
    handleDownloadPointsImage,
  } = useStartlistExports(
    startlistTableRef,
    startlistTeamsTableRef,
    pointsTableRef,
    publicStartlistRace
  );

  const pointsPagination = calculatePages(racePoints, 50);

  const configuracionData = files.configuracion?.data || [];
  const initialThemesEnabled = configuracionData.find(
    (item: any) => item.key === "themes_enabled"
  )?.value;
  const isThemesEnabled =
    initialThemesEnabled !== undefined
      ? initialThemesEnabled === "true" || initialThemesEnabled === true
      : true;

  const selectedStartlistCategory = React.useMemo(() => {
    if (!publicStartlistRace || !files?.carreras?.data) return "";
    const match = files.carreras.data.find((r: any) =>
      isSameRace(getVal(r, "Carrera"), publicStartlistRace)
    );
    return match ? getVal(match, "Categoría") || "" : "";
  }, [publicStartlistRace, files?.carreras?.data]);

  const { containerClasses, themeBadge, tagInfo } = getRaceTheme(
    publicStartlistRace,
    isThemesEnabled,
    selectedStartlistCategory
  );

  const toggleSort = (
    col:
      | "jugador"
      | "dorsal"
      | "ciclista"
      | "pais"
      | "equipo"
      | "ronda"
      | "dias"
      | "debut"
      | "puntos"
      | "victorias"
  ) => {
    if (startlistSortCol === col) {
      setStartlistSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setStartlistSortCol(col);
      const descDefault = col === "puntos" || col === "dias" || col === "victorias" || col === "debut";
      setStartlistSortDir(descDefault ? "desc" : "asc");
    }
  };

  const toggleRonda = (ronda: string) => {
    setStartlistFilterRondas((prev) => {
      const arr = Array.isArray(prev) ? prev : prev ? [prev] : [];
      return arr.includes(ronda) ? arr.filter((r) => r !== ronda) : [...arr, ronda];
    });
  };

  const hasStartlistRows =
    memoizedData.filteredRows.length > 0 || memoizedData.teamRows.length > 0;

  const filteredRowPagination = calculatePages(
    memoizedData.filteredRows,
    50,
    "jugador"
  );

  const startlistParticipantsSection = hasStartlistRows ? (
    <div className="space-y-4">
      <div className={cn("copy-button-ignore", isStartlistTableExpanded && "hidden")}>
        <StartlistFilters
          startlistFilterTeam={startlistFilterTeam}
          setStartlistFilterTeam={setStartlistFilterTeam}
          uniqueTeams={memoizedData.uniqueTeams}
          startlistFilterRondas={startlistFilterRondas}
          setStartlistFilterRondas={setStartlistFilterRondas}
          uniqueRondas={memoizedData.uniqueRondas}
          toggleRonda={toggleRonda}
          startlistFilterDiasMin={startlistFilterDiasMin}
          setStartlistFilterDiasMin={setStartlistFilterDiasMin}
          startlistFilterDiasMax={startlistFilterDiasMax}
          setStartlistFilterDiasMax={setStartlistFilterDiasMax}
          startlistFilterPuntosMin={startlistFilterPuntosMin}
          setStartlistFilterPuntosMin={setStartlistFilterPuntosMin}
          startlistFilterPuntosMax={startlistFilterPuntosMax}
          setStartlistFilterPuntosMax={setStartlistFilterPuntosMax}
          startlistFilterDebut={startlistFilterDebut}
          setStartlistFilterDebut={setStartlistFilterDebut}
        />
      </div>
      <ReportCard
        title={`[${publicStartlistRace}] Ciclistas participantes (${memoizedData.filteredRows.length})`}
        filename="startlist-ciclistas"
        ref={startlistTableRef}
        className={cn(
          isStartlistTableExpanded &&
            "fixed inset-4 z-50 shadow-2xl overflow-y-auto"
        )}
        style={isStartlistTableExpanded ? { width: "auto", maxHeight: "none" } : {}}
        toolbarProps={{
          isExpanded: isStartlistTableExpanded,
          onExpand: () => setIsStartlistTableExpanded(!isStartlistTableExpanded),
          onCopyText: handleCopyStartlistText,
          isTextCopying: isStartlistTextCopying,
          onCopyImage: handleCopyStartlist,
          isImageCopying: isStartlistCopying,
          onDownloadImage: handleDownloadStartlist,
          numBlocks: filteredRowPagination.totalPages,
        }}
        bodyClassName="p-0 border-t border-neutral-100"
      >
        <StartlistTable
          startlistScrollRef={startlistScrollRef}
          startlistSortCol={startlistSortCol}
          startlistSortDir={startlistSortDir}
          toggleSort={toggleSort}
          filteredRowPagination={filteredRowPagination}
          filteredRows={memoizedData.filteredRows}
          memoizedData={memoizedData}
          setStartlistFilterTeam={setStartlistFilterTeam}
          setStartlistFilterRondas={setStartlistFilterRondas}
          setStartlistFilterDiasMin={setStartlistFilterDiasMin}
          setStartlistFilterDiasMax={setStartlistFilterDiasMax}
          setStartlistFilterDebut={setStartlistFilterDebut}
          setStartlistFilterPuntosMin={setStartlistFilterPuntosMin}
          setStartlistFilterPuntosMax={setStartlistFilterPuntosMax}
          isStartlistCopying={isStartlistCopying}
          formatNumberSpanish={formatNumberSpanish}
          isExpanded={isStartlistTableExpanded}
        />
      </ReportCard>
    </div>
  ) : null;

  return (
    <div
      className={`border rounded-2xl shadow-sm p-6 min-h-[600px] relative transition-colors duration-500 ${containerClasses}`}
    >
      {themeBadge}
      <div className="relative z-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 border-b border-slate-200/80 dark:border-slate-800 pb-4 gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Startlist y Previa xPts
              </h2>
              {tagInfo && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs shadow-2xs ${tagInfo.badgeClasses}`}
                >
                  {tagInfo.icon && <span>{tagInfo.icon}</span>}
                  <span>{tagInfo.label}</span>
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Previa completa antes de la salida: proyección xPts por equipo, lista de participantes y baremo oficial.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <List className="w-5 h-5 text-amber-600 dark:text-amber-400 hidden md:block shrink-0" />
            {startlistArray.length > 0 && (
              <SearchableRaceSelect
                races={startlistArray
                  .filter((sl: any) => sl && sl.carrera)
                  .map((sl: any) => sl.carrera)}
                selectedRace={publicStartlistRace}
                onSelectRace={setPublicStartlistRace}
                files={files}
                placeholder="-- Selecciona carrera --"
                widthClass="w-72"
                showTagInTrigger={false}
              />
            )}
          </div>
        </div>

        {startlistArray.length === 0 ? (
          <div className="text-center py-20 text-slate-500 dark:text-slate-400 italic">
            No hay startlists cargadas actualmente.
          </div>
        ) : !publicStartlistRace ? (
          <div className="text-center py-20 text-slate-500 dark:text-slate-400 flex flex-col items-center gap-4">
            <List className="w-12 h-12 text-slate-300 dark:text-slate-700" />
            <p>
              Selecciona una carrera en el menú superior para ver la previa y los participantes.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Startlist Sub-tabs Navigation */}
            <div className="flex bg-slate-200/75 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] p-1 rounded-xl w-full sm:w-fit overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] gap-1">
              {[
                { id: "startlist", label: "Startlist y Predictor xPts", icon: PixelClipboard },
                { id: "previa_ia", label: "Previa IA", icon: PixelQuill },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStartlistSubTab(tab.id as "startlist" | "previa_ia")}
                  className={cn(
                    "flex-1 sm:flex-none flex items-center justify-center gap-1.5 md:gap-2 px-4 sm:px-5 py-2 rounded-lg font-bold text-xs md:text-sm transition-all duration-150 whitespace-nowrap cursor-pointer",
                    startlistSubTab === tab.id
                      ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-[#2c3240]"
                  )}
                >
                  <tab.icon className="w-4 h-4 shrink-0" />
                  {tab.label}
                </button>
              ))}
            </div>

            {startlistSubTab === "startlist" ? (
              <>
                <RacePredictorPanel
                  publicStartlistRace={publicStartlistRace}
                  startlistSlot={startlistParticipantsSection}
                />

                <StartlistPointsTable
                  racePoints={racePoints}
                  raceCategory={raceCategory}
                  isPointsExpanded={isPointsExpanded}
                  setIsPointsExpanded={setIsPointsExpanded}
                  handleCopyPoints={handleCopyPoints}
                  isPointsTextCopying={isPointsTextCopying}
                  handleCopyPointsImage={handleCopyPointsImage}
                  isPointsImageCopying={isPointsImageCopying}
                  pointsPagination={pointsPagination}
                  handleDownloadPointsImage={handleDownloadPointsImage}
                  pointsTableRef={pointsTableRef}
                />
              </>
            ) : (
              <RaceAiPreviewCard publicStartlistRace={publicStartlistRace} />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
