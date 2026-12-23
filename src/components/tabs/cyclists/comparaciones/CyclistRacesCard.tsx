import React, { useState } from "react";
import { BarChart2, Swords } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { CyclistComparisonCaptureHeader } from "./CyclistComparisonCaptureHeader";
import { CyclistComparisonInfo, CyclistRaceBreakdownItem, CyclistDuelosStats } from "./types";
import { cn } from "../../../../lib/utils";

export interface CyclistRacesCardProps {
  infoA: CyclistComparisonInfo;
  infoB: CyclistComparisonInfo;
  totalPointsDiff: number;
  raceBreakdown: CyclistRaceBreakdownItem[];
  duelosStats: CyclistDuelosStats;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export const CyclistRacesCard: React.FC<CyclistRacesCardProps> = ({
  infoA,
  infoB,
  totalPointsDiff,
  raceBreakdown,
  duelosStats,
  isExpanded,
  onToggleExpand,
}) => {
  const [raceFilter, setRaceFilter] = useState<"all" | "together" | "points">("all");

  const filteredRaces = raceBreakdown.filter((r) => {
    if (raceFilter === "together") return r.ranTogether;
    if (raceFilter === "points") return r.ptsA > 0 || r.ptsB > 0;
    return true;
  });

  return (
    <ReportCard
      title={
        <span className="flex items-center gap-2 flex-wrap">
          <span>Duelo Directo por Carreras:</span>
          <span className="text-orange-600 font-extrabold">{infoA.name}</span>
          <span className="text-neutral-400 font-bold text-xs uppercase">vs</span>
          <span className="text-purple-600 font-extrabold">{infoB.name}</span>
        </span>
      }
      subtitle="Desglose carrera a carrera con puntos y resultados obtenidos por cada ciclista."
      icon={<BarChart2 className="w-5 h-5 text-blue-600" />}
      filename={`duelo-carreras-${infoA.name.toLowerCase()}-vs-${infoB.name.toLowerCase()}`}
      toolbarProps={{
        isExpanded,
        onExpand: onToggleExpand,
      }}
      bodyClassName="p-6 pt-2"
    >
      <div className="space-y-4">
        <CyclistComparisonCaptureHeader infoA={infoA} infoB={infoB} totalPointsDiff={totalPointsDiff} />

        {/* Duelos Summary Strip & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-neutral-50/80 p-3.5 rounded-xl border border-neutral-200">
          {/* Summary indicators */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-neutral-700 flex items-center gap-1.5">
              <Swords className="w-4 h-4 text-blue-600" />
              <span>Carreras juntos:</span>
            </span>
            <span className="font-mono font-black text-blue-900 bg-blue-100/70 border border-blue-200 px-2 py-0.5 rounded-md">
              {duelosStats.totalJuntos}
            </span>
            <span className="text-neutral-300">•</span>
            <span className="text-orange-800 bg-orange-100/70 border border-orange-200/80 px-2 py-0.5 rounded-md font-bold text-[11px]">
              🟠 {infoA.name.split(" ")[0]} sacó más: <strong className="font-mono">{duelosStats.winsA}</strong>
            </span>
            <span className="text-purple-800 bg-purple-100/70 border border-purple-200/80 px-2 py-0.5 rounded-md font-bold text-[11px]">
              🟣 {infoB.name.split(" ")[0]} sacó más: <strong className="font-mono">{duelosStats.winsB}</strong>
            </span>
            <span className="text-neutral-600 bg-neutral-200/60 border border-neutral-300/60 px-2 py-0.5 rounded-md font-medium text-[11px]">
              ⚪ Sin puntuar ninguno: <strong className="font-mono font-bold text-neutral-800">{duelosStats.neitherScoredCount}</strong>
            </span>
            {duelosStats.tiesWithPoints > 0 && (
              <span className="text-amber-800 bg-amber-100/70 border border-amber-200 px-2 py-0.5 rounded-md font-medium text-[11px]">
                Empate con pts: <strong className="font-mono font-bold">{duelosStats.tiesWithPoints}</strong>
              </span>
            )}
          </div>

          {/* Filter segmented buttons */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-neutral-200 text-xs shrink-0 self-start md:self-auto">
            <button
              onClick={() => setRaceFilter("all")}
              className={cn(
                "px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer",
                raceFilter === "all" ? "bg-neutral-900 dark:bg-amber-400 text-white dark:text-slate-950 shadow-2xs" : "text-neutral-600 hover:bg-neutral-100"
              )}
            >
              Todas ({raceBreakdown.length})
            </button>
            <button
              onClick={() => setRaceFilter("together")}
              className={cn(
                "px-2.5 py-1 rounded-md font-bold transition-all flex items-center gap-1 cursor-pointer",
                raceFilter === "together" ? "bg-blue-600 text-white shadow-2xs" : "text-neutral-600 hover:bg-neutral-100"
              )}
            >
              <Swords className="w-3 h-3" />
              <span>Solo juntos ({duelosStats.totalJuntos})</span>
            </button>
            <button
              onClick={() => setRaceFilter("points")}
              className={cn(
                "px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer",
                raceFilter === "points" ? "bg-amber-600 text-white shadow-2xs" : "text-neutral-600 hover:bg-neutral-100"
              )}
            >
              Con puntos ({duelosStats.scoredCount})
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse min-w-[750px] text-xs">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                  <th className="px-4 py-3 border-r border-neutral-200">Carrera</th>
                  <th className="px-3 py-3 border-r border-neutral-200">Categoría</th>
                  <th className="px-3 py-3 border-r border-neutral-200 text-center">Coincidencia</th>
                  <th className="px-4 py-3 bg-orange-50/50 text-orange-950 border-r border-orange-100 text-right">
                    {infoA.name}
                  </th>
                  <th className="px-4 py-3 bg-purple-50/50 text-purple-900 border-r border-purple-100 text-right">
                    {infoB.name}
                  </th>
                  <th className="px-4 py-3 text-center border-r border-neutral-200">Dif. Carrera</th>
                  <th className="px-4 py-3 text-center bg-amber-50/60 text-amber-900 font-bold">Diferencia Acumulada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-normal">
                {filteredRaces.map((r) => {
                  const isAWinner = r.winner === "A";
                  const isBWinner = r.winner === "B";
                  return (
                    <tr key={r.carrera} className="hover:bg-neutral-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-bold text-neutral-800 border-r border-neutral-200">
                        <div className="truncate max-w-[200px]" title={r.carrera}>
                          {r.carrera}
                        </div>
                        {r.fecha && <div className="text-[10px] text-neutral-400 font-normal">{r.fecha}</div>}
                      </td>
                      <td className="px-3 py-2.5 border-r border-neutral-200 text-neutral-600 text-[11px]">
                        {r.categoria}
                      </td>
                      <td className="px-3 py-2.5 border-r border-neutral-200 text-center">
                        {r.ranTogether ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                            <Swords className="w-2.5 h-2.5" />
                            Juntos
                          </span>
                        ) : r.ranA ? (
                          <span className="text-[10px] text-neutral-400 bg-neutral-100 px-1.5 py-0.5 rounded">
                            Solo {infoA.name.split(" ")[0]}
                          </span>
                        ) : (
                          <span className="text-[10px] text-neutral-400 bg-neutral-100 px-1.5 py-0.5 rounded">
                            Solo {infoB.name.split(" ")[0]}
                          </span>
                        )}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-2.5 text-right font-mono border-r border-neutral-100",
                          isAWinner ? "bg-orange-50/50 font-bold text-orange-950" : "text-neutral-600 font-normal"
                        )}
                      >
                        {!r.ranA ? (
                          <span className="text-neutral-400 italic font-sans text-[11px]">No disputada</span>
                        ) : (
                          <>
                            <span>{r.ptsA.toLocaleString()} pts</span>
                            {r.bestPosA !== "-" && (
                              <span className="text-[10px] text-neutral-400 block font-normal">(Pos #{r.bestPosA})</span>
                            )}
                          </>
                        )}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-2.5 text-right font-mono border-r border-neutral-100",
                          isBWinner ? "bg-purple-50/50 font-bold text-purple-950" : "text-neutral-600 font-normal"
                        )}
                      >
                        {!r.ranB ? (
                          <span className="text-neutral-400 italic font-sans text-[11px]">No disputada</span>
                        ) : (
                          <>
                            <span>{r.ptsB.toLocaleString()} pts</span>
                            {r.bestPosB !== "-" && (
                              <span className="text-[10px] text-neutral-400 block font-normal">(Pos #{r.bestPosB})</span>
                            )}
                          </>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold border-r border-neutral-200">
                        {r.ranTogether ? (
                          r.ptsA === 0 && r.ptsB === 0 ? (
                            <span className="text-neutral-400 font-bold bg-neutral-100 px-2 py-0.5 rounded text-[10px]">
                              Sin puntos (0-0)
                            </span>
                          ) : r.diff > 0 ? (
                            <span className="text-orange-700 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded text-[11px]">
                              +{r.diff.toLocaleString()} A
                            </span>
                          ) : r.diff < 0 ? (
                            <span className="text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded text-[11px]">
                              +{Math.abs(r.diff).toLocaleString()} B
                            </span>
                          ) : (
                            <span className="text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded text-[11px]">
                              Empate ({r.ptsA}p)
                            </span>
                          )
                        ) : r.ranA ? (
                          <span className="text-orange-700/80 text-[11px] font-normal">
                            +{r.ptsA.toLocaleString()} A (solitario)
                          </span>
                        ) : (
                          <span className="text-purple-700/80 text-[11px] font-normal">
                            +{r.ptsB.toLocaleString()} B (solitario)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono font-bold bg-amber-50/30">
                        {r.cumulativeDiff > 0 ? (
                          <span className="text-orange-800">+{r.cumulativeDiff.toLocaleString()} A</span>
                        ) : r.cumulativeDiff < 0 ? (
                          <span className="text-purple-800">+{Math.abs(r.cumulativeDiff).toLocaleString()} B</span>
                        ) : (
                          <span className="text-neutral-400 font-normal">0</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-neutral-100 border-t-2 border-neutral-300 font-bold text-xs">
                <tr>
                  <td className="px-4 py-3 text-neutral-600" colSpan={3}>
                    TOTAL EN {raceBreakdown.length} CARRERAS ({duelosStats.totalJuntos} JUNTOS)
                  </td>
                  <td className="px-4 py-3 bg-orange-100/70 text-orange-950 font-black text-right">
                    {infoA.puntos.toLocaleString()} pts
                  </td>
                  <td className="px-4 py-3 bg-purple-100/70 text-purple-950 font-black text-right">
                    {infoB.puntos.toLocaleString()} pts
                  </td>
                  <td className="px-4 py-3 text-center font-mono text-neutral-500" colSpan={2}>
                    {totalPointsDiff > 0 ? (
                      <span className="text-orange-800 font-black">+{totalPointsDiff.toLocaleString()} pts ({infoA.name})</span>
                    ) : totalPointsDiff < 0 ? (
                      <span className="text-purple-800 font-black">+{Math.abs(totalPointsDiff).toLocaleString()} pts ({infoB.name})</span>
                    ) : (
                      "Empate Total"
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </ReportCard>
  );
};
