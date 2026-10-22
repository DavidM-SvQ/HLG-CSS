import React from "react";
import { Button } from "../../../ui/button";
import { cn } from "../../../../lib/utils";

export interface EvolutionTeamFilterBarProps {
  activeTeams: any[];
  teamColors: Record<string, string>;
  selectedEvolutionTeams: string[];
  setSelectedEvolutionTeams: (teams: string[]) => void;
}

export const EvolutionTeamFilterBar: React.FC<EvolutionTeamFilterBarProps> = ({
  activeTeams,
  teamColors,
  selectedEvolutionTeams,
  setSelectedEvolutionTeams,
}) => {
  return (
    <div className="mb-6 pb-6 border-b border-neutral-100">
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-bold text-neutral-700">Filtrar Equipos:</p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setSelectedEvolutionTeams([])}
            className="text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            Todo
          </Button>
          <Button
            variant="outline"
            onClick={() => setSelectedEvolutionTeams(["_NONE_"])}
            className="text-xs font-medium text-neutral-500 hover:text-neutral-700"
          >
            Ninguno
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
        {activeTeams.map((team) => {
          const teamKey = `${team.nombreEquipo} [#${team.orden}]`;
          const isSelected =
            selectedEvolutionTeams.length === 0 ||
            (selectedEvolutionTeams.includes(teamKey) && !selectedEvolutionTeams.includes("_NONE_"));
          const color = teamColors[teamKey] || "#3b82f6";

          return (
            <Button
              variant="outline"
              key={teamKey}
              onClick={() => {
                if (selectedEvolutionTeams.length === 0) {
                  setSelectedEvolutionTeams([teamKey]);
                } else {
                  let next = selectedEvolutionTeams;
                  if (next.includes("_NONE_")) next = next.filter((t) => t !== "_NONE_");

                  if (next.includes(teamKey)) {
                    next = next.filter((t) => t !== teamKey);
                    if (next.length === 0) next = ["_NONE_"];
                    setSelectedEvolutionTeams(next);
                  } else {
                    setSelectedEvolutionTeams([...next, teamKey]);
                  }
                }
              }}
              className={cn(
                "px-2 py-1.5 rounded-full text-[10px] sm:text-xs font-bold transition-all border flex items-center justify-center gap-1.5 overflow-hidden",
                isSelected
                  ? "bg-white shadow-sm"
                  : "bg-neutral-50 text-neutral-400 border-neutral-100 grayscale opacity-50"
              )}
              style={{
                borderColor: isSelected ? color : "transparent",
                color: isSelected ? color : undefined,
              }}
            >
              <div
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: color }}
              />
              <span className="truncate max-w-[120px]">{team.nombreEquipo}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
};
