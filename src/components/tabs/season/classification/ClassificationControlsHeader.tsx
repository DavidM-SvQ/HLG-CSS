import React from "react";
import { Trophy, Flag, Search, X, LayoutDashboard, BarChart3 } from "lucide-react";
import { ExportToolbar } from "../../../ui/ExportToolbar";
import { cn } from "../../../../lib/utils";
import { ClassificationViewMode } from "./types";

export interface ClassificationControlsHeaderProps {
  totalTeamsCount: number;
  totalRaces: number;
  completedRaces: number;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  viewMode: ClassificationViewMode;
  setViewMode: (mode: ClassificationViewMode) => void;
  chartRef: React.RefObject<HTMLDivElement | null>;
  onExpand: () => void;
}

export const ClassificationControlsHeader: React.FC<ClassificationControlsHeaderProps> = ({
  totalTeamsCount,
  totalRaces,
  completedRaces,
  searchTerm,
  setSearchTerm,
  viewMode,
  setViewMode,
  chartRef,
  onExpand,
}) => {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 pb-4 border-b border-neutral-100">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/50">
          <Trophy className="w-5 h-5 text-amber-500" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-neutral-800 tracking-tight">
              Clasificación General
            </h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 border border-neutral-200">
              {totalTeamsCount} equipos
            </span>
            {totalRaces > 0 && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1.5">
                <Flag className="w-3 h-3 text-blue-500" />
                <span>
                  <strong>{completedRaces}</strong> / {totalRaces} carreras terminadas
                </span>
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 hidden sm:block">
            Puntuación acumulada, podio y distancia respecto al líder
          </p>
        </div>
      </div>

      {/* Action controls */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {/* Search Input */}
        <div className="relative flex-1 sm:flex-initial min-w-[140px] sm:min-w-[180px]">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar equipo..."
            className="w-full pl-8 pr-7 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white transition-all text-neutral-800 placeholder:text-neutral-400"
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

        {/* View Mode Toggle */}
        <div className="flex items-center bg-neutral-100 p-0.5 rounded-lg border border-neutral-200/70 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("leaderboard")}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer",
              viewMode === "leaderboard"
                ? "bg-white text-neutral-800 shadow-2xs font-bold"
                : "text-neutral-500 hover:text-neutral-800"
            )}
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-blue-600" />
            <span>Tablero</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("chart")}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer",
              viewMode === "chart"
                ? "bg-white text-neutral-800 shadow-2xs font-bold"
                : "text-neutral-500 hover:text-neutral-800"
            )}
          >
            <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Gráfico</span>
          </button>
        </div>

        {/* Export Toolbar (card scope) */}
        <div className="copy-button-ignore shrink-0">
          <ExportToolbar
            targetRef={chartRef as any}
            filename="clasificacion-general-completa"
            isExpanded={false}
            onExpand={onExpand}
          />
        </div>
      </div>
    </div>
  );
};
