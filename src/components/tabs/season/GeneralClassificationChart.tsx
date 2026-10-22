import React from "react";
import { Crown, Trophy, Camera, CheckCircle2, CloudDownload, Flag } from "lucide-react";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import {
  useGeneralClassificationData,
  ClassificationControlsHeader,
  ClassificationPodiumCard,
  ClassificationTable,
  ClassificationBarChart,
  ClassificationExpandedModal,
} from "./classification";

export function GeneralClassificationChart() {
  const {
    filteredLeaderboard,
    completedRaces,
    totalRaces,
    viewMode,
    setViewMode,
    searchTerm,
    setSearchTerm,
    isChartExpanded,
    setIsChartExpanded,
    tableDensity,
    setTableDensity,
    chartRef,
    modalContentRef,
    tableContainerRef,
    modalTableContainerRef,
    isMainTableCopying,
    isMainTableDownloading,
    isModalTableCopying,
    isModalTableDownloading,
    handleCopyTableOnly,
    handleDownloadTableOnly,
    enrichedLeaderboard,
    displayedTeams,
    chartData,
    top1,
    top2,
    top3,
  } = useGeneralClassificationData();

  return (
    <>
      <div
        ref={chartRef}
        className="bg-white border border-neutral-200 rounded-2xl p-4 sm:p-6 shadow-sm relative group"
      >
        {/* Header Bar with search, view modes, and export */}
        <ClassificationControlsHeader
          totalTeamsCount={filteredLeaderboard.length}
          totalRaces={totalRaces}
          completedRaces={completedRaces}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          viewMode={viewMode}
          setViewMode={setViewMode}
          chartRef={chartRef}
          onExpand={() => setIsChartExpanded(true)}
        />

        {/* Content View */}
        {viewMode === "leaderboard" ? (
          <div className="space-y-6">
            {/* Top 3 Podium (Only when search is empty to highlight leaders) */}
            {!searchTerm.trim() && enrichedLeaderboard.length >= 2 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-600 flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-amber-500" />
                    Podio de Honor
                  </span>
                  <span className="text-xs text-neutral-600">Top 3 de la temporada</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 items-end">
                  <ClassificationPodiumCard team={top2} position={2} />
                  <ClassificationPodiumCard team={top1} position={1} />
                  <ClassificationPodiumCard team={top3} position={3} />
                </div>
              </div>
            )}

            {/* General Classification Table Container */}
            <div
              ref={tableContainerRef}
              className="bg-white rounded-xl sm:rounded-2xl border border-neutral-200/90 p-3.5 sm:p-5 shadow-2xs space-y-3 group"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-neutral-100">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-800">
                      {searchTerm.trim() ? "Resultados de búsqueda" : "Tabla Completa de Posiciones"}
                    </span>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 border border-neutral-200/60">
                    {displayedTeams.length} {displayedTeams.length === 1 ? "equipo" : "equipos"}
                  </span>
                  {totalRaces > 0 && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70 hidden sm:inline-flex items-center gap-1">
                      <Flag className="w-3 h-3 text-blue-500" />
                      {completedRaces}/{totalRaces} carreras
                    </span>
                  )}
                </div>

                {/* Actions: Density selector & Table Export buttons */}
                <div className="copy-button-ignore flex flex-wrap items-center gap-2">
                  {/* Density selector */}
                  <div className="flex items-center bg-neutral-100 p-0.5 rounded-lg border border-neutral-200/70 text-xs">
                    <button
                      type="button"
                      onClick={() => setTableDensity("compact")}
                      className={cn(
                        "px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer text-[11px]",
                        tableDensity === "compact"
                          ? "bg-white text-neutral-800 shadow-2xs font-bold"
                          : "text-neutral-500 hover:text-neutral-800"
                      )}
                      title="Vista condensada para ver más equipos a la vez"
                    >
                      Condensada
                    </button>
                    <button
                      type="button"
                      onClick={() => setTableDensity("comfortable")}
                      className={cn(
                        "px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer text-[11px]",
                        tableDensity === "comfortable"
                          ? "bg-white text-neutral-800 shadow-2xs font-bold"
                          : "text-neutral-500 hover:text-neutral-800"
                      )}
                      title="Vista amplia"
                    >
                      Amplia
                    </button>
                  </div>

                  <div className="h-4 w-px bg-neutral-200 hidden sm:block" />

                  {/* Dedicated Table Copy & Download buttons */}
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyTableOnly(false)}
                      disabled={isMainTableCopying}
                      className={cn(
                        "h-7 px-2.5 text-xs font-medium gap-1.5 transition-all shadow-2xs rounded-lg cursor-pointer",
                        isMainTableCopying
                          ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                          : "bg-white hover:bg-neutral-50 text-neutral-700 border-neutral-200"
                      )}
                      title="Copiar imagen de solo la tabla al portapapeles"
                    >
                      {isMainTableCopying ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 animate-in zoom-in-50" />
                          <span className="font-bold text-emerald-700">¡Copiada!</span>
                        </>
                      ) : (
                        <>
                          <Camera className="w-3.5 h-3.5 text-neutral-500" />
                          <span className="hidden sm:inline">Copiar tabla</span>
                          <span className="sm:hidden">Copiar</span>
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadTableOnly(false)}
                      disabled={isMainTableDownloading}
                      className={cn(
                        "h-7 px-2.5 text-xs font-medium gap-1.5 transition-all shadow-2xs rounded-lg cursor-pointer",
                        isMainTableDownloading
                          ? "bg-blue-50 text-blue-700 border-blue-300"
                          : "bg-white hover:bg-neutral-50 text-neutral-700 border-neutral-200"
                      )}
                      title="Descargar imagen de solo la tabla (PNG)"
                    >
                      {isMainTableDownloading ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 animate-in zoom-in-50" />
                          <span className="font-bold text-blue-700">Descargando...</span>
                        </>
                      ) : (
                        <>
                          <CloudDownload className="w-3.5 h-3.5 text-neutral-500" />
                          <span className="hidden sm:inline">Descargar tabla</span>
                          <span className="sm:hidden">Descargar</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
              <ClassificationTable
                displayedTeams={displayedTeams}
                tableDensity={tableDensity}
              />
            </div>
          </div>
        ) : (
          <ClassificationBarChart
            chartData={chartData}
            displayedTeams={displayedTeams}
            isExpandedModal={false}
          />
        )}
      </div>

      {/* Fullscreen Expanded Modal */}
      <ClassificationExpandedModal
        isOpen={isChartExpanded}
        onClose={() => setIsChartExpanded(false)}
        modalContentRef={modalContentRef}
        modalTableContainerRef={modalTableContainerRef}
        totalRaces={totalRaces}
        completedRaces={completedRaces}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        viewMode={viewMode}
        setViewMode={setViewMode}
        tableDensity={tableDensity}
        setTableDensity={setTableDensity}
        handleCopyTableOnly={handleCopyTableOnly}
        handleDownloadTableOnly={handleDownloadTableOnly}
        isModalTableCopying={isModalTableCopying}
        isModalTableDownloading={isModalTableDownloading}
        displayedTeams={displayedTeams}
        enrichedLeaderboard={enrichedLeaderboard}
        chartData={chartData}
        top1={top1}
        top2={top2}
        top3={top3}
      />
    </>
  );
}
