import React from "react";
import { createPortal } from "react-dom";
import { TrendingUp, X } from "lucide-react";
import { Button } from "../../../ui/button";
import { EvolutionChartCanvas } from "./EvolutionChartCanvas";
import { EvolutionMode } from "./types";

export interface EvolutionExpandedModalProps {
  isOpen: boolean;
  onClose: () => void;
  evolutionData: any[];
  evolutionMode: EvolutionMode;
  activeTeams: any[];
  teamColors: Record<string, string>;
  selectedEvolutionTeams: string[];
  hoveredTeam: string | null;
  setHoveredTeam: (team: string | null) => void;
}

export const EvolutionExpandedModal: React.FC<EvolutionExpandedModalProps> = ({
  isOpen,
  onClose,
  evolutionData,
  evolutionMode,
  activeTeams,
  teamColors,
  selectedEvolutionTeams,
  hoveredTeam,
  setHoveredTeam,
}) => {
  if (!isOpen || typeof document === "undefined") return null;

  const modeLabel =
    evolutionMode === "posiciones"
      ? "Posiciones"
      : evolutionMode === "acumulado"
      ? "Acumulado mensual"
      : evolutionMode === "acumulado_semanal"
      ? "Acumulado semanal"
      : evolutionMode === "semanal"
      ? "Semanal"
      : "Mensual";

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-6xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
          <h3 className="text-xl font-bold text-neutral-800 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-blue-600" />
            Evolución por fechas ({modeLabel})
          </h3>
          <Button
            variant="outline"
            onClick={onClose}
            className="p-2 hover:bg-neutral-200 rounded-full transition-colors text-neutral-500"
          >
            <X className="w-6 h-6" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-8">
          <EvolutionChartCanvas
            evolutionData={evolutionData}
            evolutionMode={evolutionMode}
            activeTeams={activeTeams}
            teamColors={teamColors}
            selectedEvolutionTeams={selectedEvolutionTeams}
            hoveredTeam={hoveredTeam}
            setHoveredTeam={setHoveredTeam}
            isExpandedModal={true}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};
