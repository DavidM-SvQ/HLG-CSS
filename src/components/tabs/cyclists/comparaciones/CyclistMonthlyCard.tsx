import React from "react";
import { TrendingUp } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
} from "recharts";
import { ReportCard } from "../../../ui/ReportCard";
import { CyclistComparisonCaptureHeader } from "./CyclistComparisonCaptureHeader";
import { CustomCyclistPointsTooltip } from "./CyclistComparisonTooltips";
import { CyclistComparisonInfo, CyclistMonthlyData } from "./types";
import { cn } from "../../../../lib/utils";

export interface CyclistMonthlyCardProps {
  infoA: CyclistComparisonInfo;
  infoB: CyclistComparisonInfo;
  totalPointsDiff: number;
  monthlyData: CyclistMonthlyData[];
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export const CyclistMonthlyCard: React.FC<CyclistMonthlyCardProps> = ({
  infoA,
  infoB,
  totalPointsDiff,
  monthlyData,
  isExpanded,
  onToggleExpand,
}) => {
  return (
    <ReportCard
      title={
        <span className="flex items-center gap-2 flex-wrap">
          <span>Evolución de Puntos por Meses:</span>
          <span className="text-orange-600 font-extrabold">{infoA.name}</span>
          <span className="text-neutral-400 font-bold text-xs uppercase">vs</span>
          <span className="text-purple-600 font-extrabold">{infoB.name}</span>
        </span>
      }
      subtitle="Trayectoria del aporte de puntos a lo largo de los meses de competición de la temporada."
      icon={<TrendingUp className="w-5 h-5 text-purple-600" />}
      filename={`evolucion-meses-${infoA.name.toLowerCase()}-vs-${infoB.name.toLowerCase()}`}
      toolbarProps={{
        isExpanded,
        onExpand: onToggleExpand,
      }}
      bodyClassName="p-6 pt-2"
    >
      <div className="space-y-6">
        <CyclistComparisonCaptureHeader infoA={infoA} infoB={infoB} totalPointsDiff={totalPointsDiff} />
        {/* Chart */}
        <div className="h-64 w-full bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="cyclistColorA" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ea580c" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#ea580c" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="cyclistColorB" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#9333ea" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#9333ea" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
              <RechartsTooltip content={<CustomCyclistPointsTooltip nameA={infoA.name} nameB={infoB.name} />} />
              <Area
                type="monotone"
                dataKey="cumA"
                name={infoA.name}
                stroke="#ea580c"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#cyclistColorA)"
              />
              <Area
                type="monotone"
                dataKey="cumB"
                name={infoB.name}
                stroke="#9333ea"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#cyclistColorB)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Breakdown Table */}
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse min-w-[650px] text-xs">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                  <th className="px-4 py-3 border-r border-neutral-200">Mes</th>
                  <th className="px-4 py-3 bg-orange-50/50 text-orange-950 border-r border-orange-100 text-right">
                    {infoA.name} (Mes)
                  </th>
                  <th className="px-4 py-3 bg-purple-50/50 text-purple-900 border-r border-purple-100 text-right">
                    {infoB.name} (Mes)
                  </th>
                  <th className="px-4 py-3 text-center border-r border-neutral-200">Dif. Mensual</th>
                  <th className="px-4 py-3 bg-orange-50/30 text-orange-950 border-r border-orange-100 text-right">
                    Acum. {infoA.name.split(" ")[0]}
                  </th>
                  <th className="px-4 py-3 bg-purple-50/30 text-purple-900 border-r border-purple-100 text-right">
                    Acum. {infoB.name.split(" ")[0]}
                  </th>
                  <th className="px-4 py-3 text-center">Mejor en Mes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-normal">
                {monthlyData.map((m) => {
                  const isMaxA = m.ptsA > m.ptsB;
                  const isMaxB = m.ptsB > m.ptsA;
                  return (
                    <tr key={m.month} className="hover:bg-neutral-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-bold text-neutral-800 border-r border-neutral-200 bg-neutral-50/30">
                        {m.monthFull}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono border-r border-neutral-100">
                        <span className={cn(isMaxA ? "font-bold text-orange-700" : "text-neutral-600 font-normal")}>
                          {m.ptsA.toLocaleString()} pts
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono border-r border-neutral-100">
                        <span className={cn(isMaxB ? "font-bold text-purple-700" : "text-neutral-600 font-normal")}>
                          {m.ptsB.toLocaleString()} pts
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold border-r border-neutral-200">
                        {m.diffMonth > 0 ? (
                          <span className="text-orange-700">+{m.diffMonth.toLocaleString()} A</span>
                        ) : m.diffMonth < 0 ? (
                          <span className="text-purple-700">+{Math.abs(m.diffMonth).toLocaleString()} B</span>
                        ) : (
                          <span className="text-neutral-400">0</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-orange-900 border-r border-neutral-200 bg-orange-50/20 font-bold">
                        {m.cumA.toLocaleString()} pts
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-purple-900 border-r border-neutral-200 bg-purple-50/20 font-bold">
                        {m.cumB.toLocaleString()} pts
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {m.winner === "A" ? (
                          <span className="font-bold text-orange-700 bg-orange-100/70 px-2 py-0.5 rounded text-[11px]">
                            🟠 {infoA.name.split(" ")[0]}
                          </span>
                        ) : m.winner === "B" ? (
                          <span className="font-bold text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded text-[11px]">
                            🟣 {infoB.name.split(" ")[0]}
                          </span>
                        ) : (
                          <span className="text-neutral-400 text-[11px]">Empate</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {(() => {
                const totalPtsA = infoA.puntos;
                const totalPtsB = infoB.puntos;
                const diff = totalPtsA - totalPtsB;
                return (
                  <tfoot className="bg-neutral-100/90 border-t-2 border-neutral-300 font-black text-xs text-neutral-800">
                    <tr>
                      <td className="px-4 py-3 border-r border-neutral-200 uppercase text-[11px] font-black">
                        Total Temporada
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black text-orange-800 border-r border-orange-200 bg-orange-100/40">
                        {totalPtsA.toLocaleString()} pts
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black text-purple-800 border-r border-purple-200 bg-purple-100/40">
                        {totalPtsB.toLocaleString()} pts
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-black border-r border-neutral-200">
                        {diff > 0 ? (
                          <span className="text-orange-700">+{diff.toLocaleString()} A</span>
                        ) : diff < 0 ? (
                          <span className="text-purple-700">+{Math.abs(diff).toLocaleString()} B</span>
                        ) : (
                          <span className="text-neutral-500">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black text-orange-900 border-r border-neutral-200 bg-orange-100/50">
                        {totalPtsA.toLocaleString()} pts
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black text-purple-900 border-r border-neutral-200 bg-purple-100/50">
                        {totalPtsB.toLocaleString()} pts
                      </td>
                      <td className="px-4 py-3 text-center">
                        {diff > 0 ? (
                          <span className="font-black text-orange-700 bg-orange-100 px-2 py-0.5 rounded text-[11px]">
                            🟠 {infoA.name.split(" ")[0]}
                          </span>
                        ) : diff < 0 ? (
                          <span className="font-black text-purple-700 bg-purple-100 px-2 py-0.5 rounded text-[11px]">
                            🟣 {infoB.name.split(" ")[0]}
                          </span>
                        ) : (
                          <span className="text-neutral-500 text-[11px]">Empate</span>
                        )}
                      </td>
                    </tr>
                  </tfoot>
                );
              })()}
            </table>
          </div>
        </div>
      </div>
    </ReportCard>
  );
};
