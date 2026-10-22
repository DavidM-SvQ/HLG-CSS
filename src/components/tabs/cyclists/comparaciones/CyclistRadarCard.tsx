import React from "react";
import { Activity } from "lucide-react";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  Tooltip as RechartsTooltip,
} from "recharts";
import { ReportCard } from "../../../ui/ReportCard";
import { CyclistComparisonCaptureHeader } from "./CyclistComparisonCaptureHeader";
import { CustomRadarMetricsTooltip } from "./CyclistComparisonTooltips";
import { CyclistComparisonInfo, CyclistRadarMetric } from "./types";

export interface CyclistRadarCardProps {
  infoA: CyclistComparisonInfo;
  infoB: CyclistComparisonInfo;
  totalPointsDiff: number;
  radarMetricsData: CyclistRadarMetric[];
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export const CyclistRadarCard: React.FC<CyclistRadarCardProps> = ({
  infoA,
  infoB,
  totalPointsDiff,
  radarMetricsData,
  isExpanded,
  onToggleExpand,
}) => {
  return (
    <ReportCard
      title={
        <span className="flex items-center gap-2 flex-wrap">
          <span>Radar de Perfil y Eficiencia:</span>
          <span className="text-orange-600 font-extrabold">{infoA.name}</span>
          <span className="text-neutral-400 font-bold text-xs uppercase">vs</span>
          <span className="text-purple-600 font-extrabold">{infoB.name}</span>
        </span>
      }
      subtitle="Comparación multidimensional relativa (0% a 100%) en métricas clave de competición de ambos ciclistas."
      icon={<Activity className="w-5 h-5 text-amber-600" />}
      filename={`radar-ciclistas-${infoA.name.toLowerCase()}-vs-${infoB.name.toLowerCase()}`}
      toolbarProps={{
        isExpanded,
        onExpand: onToggleExpand,
      }}
      bodyClassName="p-6 pt-2"
    >
      <CyclistComparisonCaptureHeader infoA={infoA} infoB={infoB} totalPointsDiff={totalPointsDiff} />
      <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
        <div className="h-[360px] sm:h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarMetricsData}>
              <PolarGrid stroke="#e5e7eb" strokeDasharray="3 3" />
              <PolarAngleAxis dataKey="metric" tick={{ fill: "#374151", fontSize: 11, fontWeight: 700 }} />
              <PolarRadiusAxis
                angle={30}
                domain={[0, 100]}
                tickFormatter={(val) => `${val}%`}
                stroke="#9ca3af"
                tick={{ fill: "#6b7280", fontSize: 10 }}
              />
              <Radar
                name={infoA.name}
                dataKey="valA"
                stroke="#ea580c"
                fill="#ea580c"
                fillOpacity={0.35}
                strokeWidth={2}
                isAnimationActive={false}
              />
              <Radar
                name={infoB.name}
                dataKey="valB"
                stroke="#9333ea"
                fill="#9333ea"
                fillOpacity={0.35}
                strokeWidth={2}
                isAnimationActive={false}
              />
              <RechartsTooltip content={<CustomRadarMetricsTooltip nameA={infoA.name} nameB={infoB.name} />} />
              <Legend wrapperStyle={{ paddingTop: "12px", fontSize: "12px", fontWeight: "bold" }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </ReportCard>
  );
};
