import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Brush,
} from "recharts";
import { ChartTooltip } from "../../../ui/ChartTooltip";
import { cn } from "../../../../lib/utils";
import { EvolutionMode } from "./types";

export interface EvolutionChartCanvasProps {
  evolutionData: any[];
  evolutionMode: EvolutionMode;
  activeTeams: any[];
  teamColors: Record<string, string>;
  selectedEvolutionTeams: string[];
  hoveredTeam: string | null;
  setHoveredTeam: (team: string | null) => void;
  isExpandedModal?: boolean;
}

export const EvolutionChartCanvas: React.FC<EvolutionChartCanvasProps> = ({
  evolutionData,
  evolutionMode,
  activeTeams,
  teamColors,
  selectedEvolutionTeams,
  hoveredTeam,
  setHoveredTeam,
  isExpandedModal = false,
}) => {
  const EvolutionTooltip = (props: any) => {
    const { active, payload } = props;
    if (active && payload && payload.length) {
      const sorted = [...payload].sort((a, b) =>
        evolutionMode === "posiciones" ? a.value - b.value : b.value - a.value
      );

      return (
        <ChartTooltip
          {...props}
          payload={sorted}
          formatter={(value, _name, p: any) => (
            <div className="flex items-center gap-2">
              {evolutionMode === "posiciones" && (
                <span
                  className={cn(
                    "inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold shadow-sm border border-neutral-100",
                    p.value === 1
                      ? "bg-yellow-100 text-yellow-700"
                      : p.value === 2
                      ? "bg-neutral-200 text-neutral-600"
                      : p.value === 3
                      ? "bg-orange-100 text-orange-700"
                      : "bg-white text-neutral-500"
                  )}
                >
                  {p.value}
                </span>
              )}
              <span
                className={cn(
                  "font-bold",
                  hoveredTeam === p.dataKey ? "text-blue-600" : "text-neutral-900"
                )}
              >
                {evolutionMode === "posiciones" ? "" : value}
              </span>
            </div>
          )}
        />
      );
    }
    return null;
  };

  const containerHeight = isExpandedModal ? "h-[700px]" : "h-[600px]";

  return (
    <div className={cn("w-full mt-4", !isExpandedModal && "border-t border-neutral-100 pt-6", containerHeight)}>
      <div className="w-full overflow-x-auto h-full min-h-[300px]">
        <div className="min-w-[800px] w-full h-full">
          <ResponsiveContainer width="100%" height="99%">
            <AreaChart
              data={evolutionData}
              margin={{
                top: 20,
                right: isExpandedModal ? 40 : 30,
                left: 20,
                bottom: 60,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: isExpandedModal ? 14 : 12 }} />
              {evolutionMode === "posiciones" ? (
                <>
                  <YAxis
                    reversed
                    domain={[1, activeTeams.length]}
                    tickCount={activeTeams.length}
                    tick={{ fontSize: isExpandedModal ? 13 : 11, fill: "#64748b", fontWeight: "bold" }}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={12}
                    interval={0}
                  />
                  <YAxis
                    orientation="right"
                    reversed
                    domain={[1, activeTeams.length]}
                    tickCount={activeTeams.length}
                    tick={{ fontSize: isExpandedModal ? 13 : 11, fill: "#64748b", fontWeight: "bold" }}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={12}
                    interval={0}
                  />
                </>
              ) : (
                <YAxis tick={{ fontSize: isExpandedModal ? 14 : 12 }} />
              )}
              <Tooltip content={<EvolutionTooltip />} />
              {(evolutionMode === "semanal" ||
                evolutionMode === "acumulado_semanal" ||
                (isExpandedModal && evolutionMode === "posiciones")) && (
                <Brush
                  dataKey="month"
                  height={30}
                  stroke="#3b82f6"
                  fill="#eff6ff"
                  tickFormatter={(value) => value}
                />
              )}
              {Object.keys(teamColors)
                .sort((a, b) => {
                  const aSelected =
                    selectedEvolutionTeams.length === 0 ||
                    selectedEvolutionTeams.includes(a);
                  const bSelected =
                    selectedEvolutionTeams.length === 0 ||
                    selectedEvolutionTeams.includes(b);
                  return aSelected === bSelected ? 0 : aSelected ? 1 : -1;
                })
                .map((teamKey) => {
                  const isSelected =
                    selectedEvolutionTeams.length === 0 ||
                    selectedEvolutionTeams.includes(teamKey);
                  const opacity = isSelected ? 1 : 0.15;
                  return (
                    <Area
                      isAnimationActive={false}
                      key={teamKey}
                      type="monotone"
                      dataKey={teamKey}
                      stroke={teamColors[teamKey]}
                      fill={evolutionMode !== "posiciones" ? teamColors[teamKey] : "transparent"}
                      onMouseEnter={() => setHoveredTeam(teamKey)}
                      onMouseLeave={() => setHoveredTeam(null)}
                      strokeWidth={isSelected ? (isExpandedModal ? 4 : 3) : 1}
                      strokeOpacity={opacity}
                      fillOpacity={evolutionMode !== "posiciones" ? opacity * 0.3 : 0}
                      dot={isSelected ? { r: isExpandedModal ? 5 : 4, strokeWidth: 2 } : false}
                      activeDot={
                        isSelected
                          ? {
                              r: isExpandedModal ? 8 : 6,
                              strokeWidth: 0,
                              onMouseEnter: () => setHoveredTeam(teamKey),
                              onMouseLeave: () => setHoveredTeam(null),
                            }
                          : false
                      }
                      connectNulls
                    />
                  );
                })}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
