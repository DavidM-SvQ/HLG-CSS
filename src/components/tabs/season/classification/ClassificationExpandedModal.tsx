import React from "react";
import { createPortal } from "react-dom";
import {
  Trophy,
  Flag,
  Search,
  X,
  Camera,
  CheckCircle2,
  CloudDownload,
  Crown,
} from "lucide-react";
import { Button } from "../../../ui/button";
import { cn } from "../../../../lib/utils";
import { ClassificationPodiumCard } from "./ClassificationPodiumCard";
import { ClassificationTable } from "./ClassificationTable";
import { ClassificationBarChart } from "./ClassificationBarChart";
import {
  ClassificationViewMode,
  ClassificationTableDensity,
  EnrichedTeam,
  ChartTeamItem,
} from "./types";

export interface ClassificationExpandedModalProps {
  isOpen: boolean;
  onClose: () => void;
  modalContentRef: React.RefObject<HTMLDivElement | null>;
  modalTableContainerRef: React.RefObject<HTMLDivElement | null>;
  totalRaces: number;
  completedRaces: number;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  viewMode: ClassificationViewMode;
  setViewMode: (mode: ClassificationViewMode) => void;
  tableDensity: ClassificationTableDensity;
  setTableDensity: (d: ClassificationTableDensity) => void;
  handleCopyTableOnly: (isModal?: boolean) => Promise<void>;
  handleDownloadTableOnly: (isModal?: boolean) => Promise<void>;
  isModalTableCopying: boolean;
  isModalTableDownloading: boolean;
  displayedTeams: EnrichedTeam[];
  enrichedLeaderboard: EnrichedTeam[];
  chartData: ChartTeamItem[];
  top1?: EnrichedTeam;
  top2?: EnrichedTeam;
  top3?: EnrichedTeam;
}

export const ClassificationExpandedModal: React.FC<ClassificationExpandedModalProps> = ({
  isOpen,
  onClose,
  modalContentRef,
  modalTableContainerRef,
  totalRaces,
  completedRaces,
  searchTerm,
  setSearchTerm,
  viewMode,
  setViewMode,
  tableDensity,
  setTableDensity,
  handleCopyTableOnly,
  handleDownloadTableOnly,
  isModalTableCopying,
  isModalTableDownloading,
  displayedTeams,
  enrichedLeaderboard,
  chartData,
  top1,
  top2,
  top3,
}) => {
  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        ref={modalContentRef}
        className="bg-white w-full max-w-6xl max-h-[92vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-6 border-b border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-neutral-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/50">
              <Trophy className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-neutral-800 flex items-center gap-2">
                Clasificación General Completa
                {totalRaces > 0 && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    {completedRaces}/{totalRaces} carreras
                  </span>
                )}
              </h3>
              <p className="text-xs text-neutral-500">
                Vista expandida en alta resolución
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Search in modal */}
            <div className="relative min-w-[160px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar equipo..."
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* View toggle in modal */}
            <div className="flex items-center bg-neutral-200/70 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setViewMode("leaderboard")}
                className={cn(
                  "px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer",
                  viewMode === "leaderboard"
                    ? "bg-white text-neutral-800 shadow-2xs font-bold"
                    : "text-neutral-600 hover:text-neutral-900"
                )}
              >
                Tablero
              </button>
              <button
                type="button"
                onClick={() => setViewMode("chart")}
                className={cn(
                  "px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer",
                  viewMode === "chart"
                    ? "bg-white text-neutral-800 shadow-2xs font-bold"
                    : "text-neutral-600 hover:text-neutral-900"
                )}
              >
                Gráfico
              </button>
            </div>

            {/* Close Button */}
            <Button
              variant="outline"
              onClick={onClose}
              className="p-2 hover:bg-neutral-200 rounded-xl transition-colors text-neutral-500"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          {viewMode === "leaderboard" ? (
            <div className="space-y-6 max-w-5xl mx-auto">
              {!searchTerm.trim() && enrichedLeaderboard.length >= 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <ClassificationPodiumCard team={top2} position={2} />
                  <ClassificationPodiumCard team={top1} position={1} />
                  <ClassificationPodiumCard team={top3} position={3} />
                </div>
              )}
              {/* General Classification Table Container (Modal) */}
              <div
                ref={modalTableContainerRef}
                className="bg-white rounded-xl sm:rounded-2xl border border-neutral-200/90 p-4 sm:p-6 shadow-2xs space-y-3 group"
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

                  <div className="copy-button-ignore flex flex-wrap items-center gap-2">
                    {/* Density selector in modal */}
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
                      >
                        Amplia
                      </button>
                    </div>

                    <div className="h-4 w-px bg-neutral-200 hidden sm:block" />

                    {/* Modal Table Copy & Download buttons */}
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyTableOnly(true)}
                        disabled={isModalTableCopying}
                        className={cn(
                          "h-7 px-2.5 text-xs font-medium gap-1.5 transition-all shadow-2xs rounded-lg cursor-pointer",
                          isModalTableCopying
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                            : "bg-white hover:bg-neutral-50 text-neutral-700 border-neutral-200"
                        )}
                        title="Copiar imagen de solo la tabla al portapapeles"
                      >
                        {isModalTableCopying ? (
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
                        onClick={() => handleDownloadTableOnly(true)}
                        disabled={isModalTableDownloading}
                        className={cn(
                          "h-7 px-2.5 text-xs font-medium gap-1.5 transition-all shadow-2xs rounded-lg cursor-pointer",
                          isModalTableDownloading
                            ? "bg-blue-50 text-blue-700 border-blue-300"
                            : "bg-white hover:bg-neutral-50 text-neutral-700 border-neutral-200"
                        )}
                        title="Descargar imagen de solo la tabla (PNG)"
                      >
                        {isModalTableDownloading ? (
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
            <div className="max-w-5xl mx-auto">
              <ClassificationBarChart
                chartData={chartData}
                displayedTeams={displayedTeams}
                isExpandedModal={true}
              />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
