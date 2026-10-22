import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
  Cell,
  LabelList,
} from "recharts";
import { ChartTooltip } from "../../../ui/ChartTooltip";
import { formatNumberSpanish } from "../../../../lib/data-processing";
import { cn } from "../../../../lib/utils";
import { ChartTeamItem, EnrichedTeam } from "./types";

export interface ClassificationBarChartProps {
  chartData: ChartTeamItem[];
  displayedTeams: EnrichedTeam[];
  isExpandedModal?: boolean;
}

export const ClassificationBarChart: React.FC<ClassificationBarChartProps> = ({
  chartData,
  displayedTeams,
  isExpandedModal = false,
}) => {
  const chartHeight = Math.max(
    isExpandedModal ? 750 : 500,
    displayedTeams.length * 36 + 80
  );

  return (
    <div className="w-full" style={{ height: chartHeight }}>
      <div className="w-full h-full min-h-[350px]">
        <ResponsiveContainer width="100%" height="99%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{
              top: 20,
              right: typeof window !== "undefined" && window.innerWidth < 640 ? 30 : 70,
              left: typeof window !== "undefined" && window.innerWidth < 640 ? 10 : 30,
              bottom: 20,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
            <XAxis
              type="number"
              tick={{ fontSize: 12, fill: "#737373" }}
              tickFormatter={(val) => formatNumberSpanish(val)}
            />
            <YAxis
              dataKey="chartLabel"
              type="category"
              width={typeof window !== "undefined" && window.innerWidth < 640 ? 110 : 160}
              interval={0}
              tick={(props) => {
                const { x, y, payload } = props;
                const item = displayedTeams.find((p) => p.chartLabel === payload.value);

                let color = "#404040";
                if (item) {
                  if (item.currentPos === 1) color = "#d97706";
                  else if (item.currentPos === 2) color = "#475569";
                  else if (item.currentPos === 3) color = "#c2410c";
                  else if (item.diff > 0) color = "#16a34a";
                  else if (item.diff < 0) color = "#dc2626";
                }

                return (
                  <g transform={`translate(${x},${y})`}>
                    <text
                      x={-10}
                      y={4}
                      textAnchor="end"
                      fill={color}
                      style={{
                        fontSize: typeof window !== "undefined" && window.innerWidth < 640 ? "10px" : "12px",
                        fontWeight: item && item.currentPos <= 3 ? 700 : 600,
                      }}
                    >
                      {payload.value}
                    </text>
                  </g>
                );
              }}
            />
            <Tooltip
              cursor={{ fill: "#f8fafc" }}
              content={(props) => (
                <ChartTooltip
                  {...props}
                  formatter={(_value, _name, item: any) => (
                    <div className="space-y-2 p-1 min-w-[200px]">
                      <div className="flex justify-between items-center gap-6 text-sm">
                        <span className="text-neutral-500">Puntos:</span>
                        <span className="font-bold font-mono text-blue-600 text-base">
                          {formatNumberSpanish(item.payload.puntos)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-6 text-sm">
                        <span className="text-neutral-500">Distancia líder:</span>
                        <span className="font-bold font-mono text-rose-600">
                          {item.payload.currentPos === 1
                            ? "Líder (+0)"
                            : `-${formatNumberSpanish(item.payload.gapWithLeader)} pts`}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-6 text-sm">
                        <span className="text-neutral-500">Victorias:</span>
                        <span className="font-bold text-amber-600">
                          {item.payload.victorias}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-6 text-sm">
                        <span className="text-neutral-500">Dif. con Draft:</span>
                        <span
                          className={cn(
                            "font-bold font-mono",
                            item.payload.diff > 0
                              ? "text-emerald-600"
                              : item.payload.diff < 0
                              ? "text-rose-600"
                              : "text-neutral-600"
                          )}
                        >
                          {item.payload.diff > 0
                            ? `+${item.payload.diff}`
                            : item.payload.diff}
                        </span>
                      </div>
                    </div>
                  )}
                />
              )}
            />
            <Bar dataKey="puntos" radius={[0, 6, 6, 0]} isAnimationActive={false}>
              {displayedTeams.map((entry, index) => (
                <Cell
                  key={`bar-cell-${index}`}
                  fill={
                    entry.currentPos === 1
                      ? "#f59e0b"
                      : entry.currentPos === 2
                      ? "#94a3b8"
                      : entry.currentPos === 3
                      ? "#ea580c"
                      : "#3b82f6"
                  }
                />
              ))}
              <LabelList
                dataKey="puntos"
                position="right"
                formatter={(val: any) => formatNumberSpanish(val)}
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  fill: "#64748b",
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
