import React from "react";
import { TrendingUp, Calendar } from "lucide-react";
import { Button } from "../../../ui/button";
import { ExportToolbar } from "../../../ui/ExportToolbar";
import { EvolutionDateFilter } from "../EvolutionDateFilter";
import { cn } from "../../../../lib/utils";
import { EvolutionMode, EvolutionMainView, AvailableDateRange } from "./types";

export interface EvolutionControlsHeaderProps {
  mainView: EvolutionMainView;
  setMainView: (v: EvolutionMainView) => void;
  evolutionMode: EvolutionMode;
  setEvolutionMode: (m: EvolutionMode) => void;
  evolutionTimeFilter: string;
  setEvolutionTimeFilter: (f: string) => void;
  availableDateRange?: AvailableDateRange;
  evolutionChartRef: React.RefObject<HTMLDivElement | null>;
  onExpand: () => void;
}

export const EvolutionControlsHeader: React.FC<EvolutionControlsHeaderProps> = ({
  mainView,
  setMainView,
  evolutionMode,
  setEvolutionMode,
  evolutionTimeFilter,
  setEvolutionTimeFilter,
  availableDateRange,
  evolutionChartRef,
  onExpand,
}) => {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between border-b pb-3 mb-6 gap-4">
      <div className="flex flex-wrap items-center gap-3 min-w-0 shrink-0">
        <h3 className="font-semibold text-xl text-neutral-900 flex items-center gap-2 min-w-0">
          <TrendingUp className="w-5 h-5 text-blue-600 shrink-0" />
          <span className="truncate">Evolución por fechas</span>
        </h3>

        {/* View Switcher: Gráfico vs Tabla Diaria */}
        <div className="flex items-center bg-neutral-100 p-0.5 rounded-lg border border-neutral-200 text-xs">
          <button
            type="button"
            onClick={() => setMainView("grafico")}
            className={cn(
              "px-3 py-1.5 rounded-md font-medium transition-all cursor-pointer flex items-center gap-1.5 text-xs",
              mainView === "grafico"
                ? "bg-white text-neutral-900 shadow-2xs font-bold"
                : "text-neutral-500 hover:text-neutral-800"
            )}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Gráfico</span>
          </button>
          <button
            type="button"
            onClick={() => setMainView("tabla_diaria")}
            className={cn(
              "px-3 py-1.5 rounded-md font-medium transition-all cursor-pointer flex items-center gap-1.5 text-xs",
              mainView === "tabla_diaria"
                ? "bg-white text-neutral-900 shadow-2xs font-bold"
                : "text-neutral-500 hover:text-neutral-800"
            )}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Puntos por día</span>
          </button>
        </div>

        {mainView === "grafico" && (
          <div className="copy-button-ignore">
            <ExportToolbar
              targetRef={evolutionChartRef as any}
              filename="evolucion-mensual"
              isExpanded={false}
              onExpand={onExpand}
            />
          </div>
        )}
      </div>

      {mainView === "grafico" && (
        <div className="flex flex-col xl:flex-row items-start xl:items-center justify-start xl:justify-end gap-3 w-full xl:w-auto">
          <div className="flex flex-wrap bg-neutral-100 p-1 rounded-lg gap-1 w-full xl:w-auto">
            <Button
              variant="outline"
              onClick={() => setEvolutionMode("posiciones")}
              className={cn(
                "px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                evolutionMode === "posiciones"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              Posiciones
            </Button>
            <Button
              variant="outline"
              onClick={() => setEvolutionMode("acumulado")}
              className={cn(
                "px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                evolutionMode === "acumulado"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              Acumulado mensual
            </Button>
            <Button
              variant="outline"
              onClick={() => setEvolutionMode("mensual")}
              className={cn(
                "px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                evolutionMode === "mensual"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              Mensual
            </Button>
            <Button
              variant="outline"
              onClick={() => setEvolutionMode("acumulado_semanal")}
              className={cn(
                "px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                evolutionMode === "acumulado_semanal"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              Acumulado semanal
            </Button>
            <Button
              variant="outline"
              onClick={() => setEvolutionMode("semanal")}
              className={cn(
                "px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                evolutionMode === "semanal"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              Semanal
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2 w-full xl:w-auto">
            <EvolutionDateFilter
              value={evolutionTimeFilter}
              onChange={setEvolutionTimeFilter}
              availableDateRange={availableDateRange}
            />
          </div>
        </div>
      )}
    </div>
  );
};
