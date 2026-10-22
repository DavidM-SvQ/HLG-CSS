import React from "react";
import { Award } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { CyclistComparisonCaptureHeader } from "./CyclistComparisonCaptureHeader";
import { CyclistComparisonInfo, CyclistCategoryData } from "./types";
import { cn } from "../../../../lib/utils";

export interface CyclistCategoriesCardProps {
  infoA: CyclistComparisonInfo;
  infoB: CyclistComparisonInfo;
  totalPointsDiff: number;
  categoryData: CyclistCategoryData[];
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export const CyclistCategoriesCard: React.FC<CyclistCategoriesCardProps> = ({
  infoA,
  infoB,
  totalPointsDiff,
  categoryData,
  isExpanded,
  onToggleExpand,
}) => {
  return (
    <ReportCard
      title={
        <span className="flex items-center gap-2 flex-wrap">
          <span>Comparativa por Categorías:</span>
          <span className="text-orange-600 font-extrabold">{infoA.name}</span>
          <span className="text-neutral-400 font-bold text-xs uppercase">vs</span>
          <span className="text-purple-600 font-extrabold">{infoB.name}</span>
        </span>
      }
      subtitle="Desglose por tipo de prueba según orden jerárquico oficial (Grandes Vueltas, Monumentos, etc.)."
      icon={<Award className="w-5 h-5 text-emerald-600" />}
      filename={`categorias-ciclistas-${infoA.name.toLowerCase()}-vs-${infoB.name.toLowerCase()}`}
      toolbarProps={{
        isExpanded,
        onExpand: onToggleExpand,
      }}
      bodyClassName="p-6 pt-2"
    >
      <CyclistComparisonCaptureHeader infoA={infoA} infoB={infoB} totalPointsDiff={totalPointsDiff} />
      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[700px] text-xs">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                <th className="px-4 py-3 border-r border-neutral-200">Categoría</th>
                <th className="px-4 py-3 bg-orange-50/50 text-orange-950 border-r border-orange-100 text-right">
                  {infoA.name}
                </th>
                <th className="px-4 py-3 bg-purple-50/50 text-purple-900 border-r border-purple-100 text-right">
                  {infoB.name}
                </th>
                <th className="px-4 py-3 text-center border-r border-neutral-200 min-w-[120px]">Diferencia</th>
                <th className="px-4 py-3 text-center min-w-[140px] border-r border-neutral-200">Distribución</th>
                <th className="px-4 py-3 text-center">Dominador</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-normal">
              {categoryData.map((c) => {
                const totalCat = c.ptsA + c.ptsB;
                const pctA = totalCat > 0 ? Math.round((c.ptsA / totalCat) * 100) : 50;
                const pctB = 100 - pctA;
                const diff = c.ptsA - c.ptsB;
                const isMaxA = c.ptsA > c.ptsB;
                const isMaxB = c.ptsB > c.ptsA;

                return (
                  <tr key={c.cat} className="hover:bg-neutral-50/80 transition-colors">
                    <td className="px-4 py-3 font-bold text-neutral-800 border-r border-neutral-200 bg-neutral-50/40">
                      {c.cat}
                    </td>
                    <td className="px-4 py-3 text-right font-mono border-r border-neutral-100">
                      <span className={cn(isMaxA ? "font-extrabold text-orange-700" : "font-normal text-neutral-600")}>
                        {c.ptsA.toLocaleString()} pts
                      </span>
                      <span className="text-[10px] text-neutral-400 block">
                        {infoA.puntos > 0 ? `${Math.round((c.ptsA / infoA.puntos) * 100)}% de sus pts` : "0%"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono border-r border-neutral-100">
                      <span className={cn(isMaxB ? "font-extrabold text-purple-700" : "font-normal text-neutral-600")}>
                        {c.ptsB.toLocaleString()} pts
                      </span>
                      <span className="text-[10px] text-neutral-400 block">
                        {infoB.puntos > 0 ? `${Math.round((c.ptsB / infoB.puntos) * 100)}% de sus pts` : "0%"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-mono font-bold border-r border-neutral-200">
                      {diff > 0 ? (
                        <span className="text-orange-700">+{diff.toLocaleString()} A</span>
                      ) : diff < 0 ? (
                        <span className="text-purple-700">+{Math.abs(diff).toLocaleString()} B</span>
                      ) : (
                        <span className="text-neutral-400">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3 border-r border-neutral-200">
                      <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden flex">
                        <div style={{ width: `${pctA}%` }} className="bg-orange-500 h-full transition-all" />
                        <div style={{ width: `${pctB}%` }} className="bg-purple-600 h-full transition-all" />
                      </div>
                      <div className="flex justify-between text-[9px] text-neutral-400 mt-0.5 font-mono">
                        <span>{pctA}%</span>
                        <span>{pctB}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {diff > 0 ? (
                        <span className="text-[11px] font-bold text-orange-700 bg-orange-100/70 px-2 py-0.5 rounded">
                          🟠 {infoA.name.split(" ")[0]}
                        </span>
                      ) : diff < 0 ? (
                        <span className="text-[11px] font-bold text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded">
                          🟣 {infoB.name.split(" ")[0]}
                        </span>
                      ) : (
                        <span className="text-[11px] text-neutral-400">Empate</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </ReportCard>
  );
};
