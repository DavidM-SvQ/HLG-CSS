import React, { useRef, useState } from "react";
import { Medal, Star } from "lucide-react";
import { ReportCard } from "../../ui/ReportCard";
import { cn } from "../../../lib/utils";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../ui/tooltip";
import { useTheme } from "../../../lib/theme/ThemeContext";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../ui/MyTeamBadge";

interface MinMaxReportProps {
  monthReportData: any;
  monthsText: string;
}

export const MinMaxReport: React.FC<MinMaxReportProps> = ({
  monthReportData,
  monthsText,
}) => {
  const { isDark } = useTheme();
  const isMyTeamFn = useIsMyTeam();
  const ref6 = useRef<HTMLDivElement>(null);
  const ref7 = useRef<HTMLDivElement>(null);
  const [isTeamExpanded, setIsTeamExpanded] = useState(false);
  const [isRoundExpanded, setIsRoundExpanded] = useState(false);

  const getZeroBadgeStyle = (hue: number) =>
    isDark
      ? { backgroundColor: `hsla(${hue}, 80%, 45%, 0.22)`, color: `hsl(${hue}, 90%, 75%)` }
      : { backgroundColor: `hsl(${hue}, 85%, 90%)`, color: `hsl(${hue}, 85%, 25%)` };

  if (!monthReportData) return null;

  return (
    <div className="space-y-8">
      <ReportCard
        title={`Mejores y Peores Ciclistas por Equipo ${monthsText ? ` [${monthsText}]` : ""}`}
        icon={<Medal />}
        filename="mejores-peores-equipo"
        ref={ref6}
        toolbarProps={{
          isExpanded: true,
          onExpand: () => {}
        }}
        bodyClassName="p-0 border-t border-neutral-100"
      >
        <div className={cn("table-responsive-wrapper min-h-[300px] w-full crosshair-container overflow-x-auto")}>
          <table className="w-full min-w-[600px] text-xs text-left whitespace-nowrap">
            <thead className="sticky top-0 z-20 bg-neutral-50 shadow-sm border-b border-neutral-100">
              <tr className="border-b">
                <th className="py-2 pl-4">Equipo</th>
                <th className="py-2 text-green-700">Mejor Ciclista</th>
                <th className="py-2 text-red-600">
                  Peor Ciclista (<span className="text-[10px]">&gt;0 pts</span>)
                </th>
                <th className="py-2 text-neutral-500 text-center pr-4">
                  Con Cero Puntos
                </th>
              </tr>
            </thead>
            <tbody>
              {monthReportData.minMaxTeam.map((t: any, idx: number) => {
                const maxZeros = Math.max(...monthReportData.minMaxTeam.map((x: any) => x.zeroPoints || 0));
                const minZeros = Math.min(...monthReportData.minMaxTeam.map((x: any) => x.zeroPoints || 0));
                
                let hue = 120;
                if (maxZeros > minZeros) {
                  hue = Math.round(120 * ((maxZeros - t.zeroPoints) / (maxZeros - minZeros)));
                }

                const isMyTeam = isMyTeamFn(t.team);

                return (
                <tr
                  key={idx}
                  className={cn(
                    "border-b last:border-0 transition-colors",
                    isMyTeam ? MY_TEAM_ROW_CLASS : "hover:bg-neutral-50"
                  )}
                >
                  <td
                    className="py-2.5 pl-4 font-bold truncate max-w-[140px]"
                    title={t.team?.toString()}
                  >
                    <span className="inline-flex items-center gap-1.5 max-w-full">
                      {isMyTeam && <MyTeamBadge compact />}
                      <span className="truncate">{t.team}</span>
                    </span>
                  </td>
                  <td className="py-2.5 text-green-700 truncate max-w-[150px]">
                    {t.best ? (
                      <span title={t.best[0]?.toString()} className="flex items-center gap-1">
                        <span className="truncate">{t.best[0]}</span>
                        <span className="shrink-0 bg-green-100 text-green-800 text-[10px] px-1.5 py-0.5 rounded-md font-mono tabular-nums font-bold">
                          {t.best[1]}
                        </span>
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="py-2.5 text-red-600 truncate max-w-[150px]">
                    {t.worst ? (
                      <span title={t.worst[0]?.toString()} className="flex items-center gap-1">
                        <span className="truncate">{t.worst[0]}</span>
                        <span className="shrink-0 bg-red-100 text-red-800 text-[10px] px-1.5 py-0.5 rounded-md font-mono tabular-nums font-bold">
                          {t.worst[1]}
                        </span>
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="py-2.5 text-center pr-4 font-mono tabular-nums">
                    {t.zeroPoints > 0 ? (
                      <Tooltip>
                        <TooltipTrigger
                          className="px-3 py-1.5 rounded-md text-xs font-bold cursor-help inline-flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
                          style={getZeroBadgeStyle(hue)}
                        >
                          {t.zeroPoints}
                        </TooltipTrigger>
                        <TooltipContent side="top" className="bg-neutral-900 text-white text-xs border border-neutral-800 p-3 max-w-sm rounded-xl shadow-xl">
                          <div className="space-y-1.5 font-sans text-left">
                            <div className="font-bold border-b border-neutral-700 pb-1 text-neutral-300 flex items-center justify-between gap-3">
                              <span>Ciclistas con 0 puntos ({t.zeroPoints})</span>
                              <span className="text-[10px] text-neutral-400 font-normal">{t.team}</span>
                            </div>
                            <div className="max-h-60 overflow-y-auto space-y-1 pt-1 pr-1">
                              {t.zeroPointsCyclists?.map((c: any, i: number) => (
                                <div key={i} className="text-xs text-neutral-200 flex items-center gap-1.5">
                                  <span className="font-medium text-white">{c.ciclista}</span>
                                  <span className="text-amber-400 font-mono text-[11px] font-semibold">[#{c.round}]</span>
                                  <span className="text-neutral-400 text-[11px]">({c.team})</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <span 
                        className="px-3 py-1.5 rounded-md text-xs font-bold inline-block"
                        style={getZeroBadgeStyle(hue)}
                      >
                        0
                      </span>
                    )}
                  </td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
      </ReportCard>

      <ReportCard
        title={`Mejores y Peores Ciclistas por Ronda ${monthsText ? ` [${monthsText}]` : ""}`}
        icon={<Star />}
        filename="mejores-peores-ronda"
        ref={ref7}
        toolbarProps={{
          isExpanded: true,
          onExpand: () => {}
        }}
        bodyClassName="p-0 border-t border-neutral-100"
      >
        <div className={cn("table-responsive-wrapper min-h-[300px] w-full crosshair-container overflow-x-auto")}>
          <table className="w-full min-w-[600px] text-sm text-left">
            <thead className="sticky top-0 z-20 bg-neutral-50 shadow-sm border-b border-neutral-100">
              <tr className="border-b">
                <th className="py-2 pl-4">Ronda</th>
                <th className="py-2 text-green-700">Mejor Ciclista</th>
                <th className="py-2 text-red-600">
                  Peor Ciclista (<span className="text-[10px]">&gt;0 pts</span>)
                </th>
                <th className="py-2 text-neutral-500 text-center pr-4">
                  Con Cero Puntos
                </th>
              </tr>
            </thead>
            <tbody>
              {monthReportData.minMaxRound.map((r: any, idx: number) => {
                const maxZeros = Math.max(...monthReportData.minMaxRound.map((x: any) => x.zeroPoints || 0));
                const minZeros = Math.min(...monthReportData.minMaxRound.map((x: any) => x.zeroPoints || 0));
                
                let hue = 120;
                if (maxZeros > minZeros) {
                  hue = Math.round(120 * ((maxZeros - r.zeroPoints) / (maxZeros - minZeros)));
                }

                return (
                <tr
                  key={idx}
                  className="border-b last:border-0 hover:bg-neutral-50 "
                >
                  <td className="py-2.5 pl-4 font-bold text-neutral-500 w-16 text-center">
                    R{r.round}
                  </td>
                  <td className="py-2.5 text-green-700">
                    {r.best ? (
                      <span className="flex items-center gap-1">
                        <span className="truncate">{r.best[0]}</span>
                        <span className="shrink-0 bg-green-100 text-green-800 text-[10px] px-1.5 py-0.5 rounded-md font-mono tabular-nums font-bold">
                          +{r.best[1]}
                        </span>
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="py-2.5 text-red-600">
                    {r.worst ? (
                      <span className="flex items-center gap-1">
                        <span className="truncate">{r.worst[0]}</span>
                        <span className="shrink-0 bg-red-100 text-red-800 text-[10px] px-1.5 py-0.5 rounded-md font-mono tabular-nums font-bold">
                          +{r.worst[1]}
                        </span>
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="py-2.5 text-center pr-4 font-mono tabular-nums">
                    {r.zeroPoints > 0 ? (
                      <Tooltip>
                        <TooltipTrigger
                          className="px-3 py-1.5 rounded-md text-xs font-bold cursor-help inline-flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
                          style={getZeroBadgeStyle(hue)}
                        >
                          {r.zeroPoints}
                        </TooltipTrigger>
                        <TooltipContent side="top" className="bg-neutral-900 text-white text-xs border border-neutral-800 p-3 max-w-sm rounded-xl shadow-xl">
                          <div className="space-y-1.5 font-sans text-left">
                            <div className="font-bold border-b border-neutral-700 pb-1 text-neutral-300 flex items-center justify-between gap-3">
                              <span>Ciclistas con 0 puntos ({r.zeroPoints})</span>
                              <span className="text-[10px] text-neutral-400 font-normal">Ronda {r.round}</span>
                            </div>
                            <div className="max-h-60 overflow-y-auto space-y-1 pt-1 pr-1">
                              {r.zeroPointsCyclists?.map((c: any, i: number) => (
                                <div key={i} className="text-xs text-neutral-200 flex items-center gap-1.5">
                                  <span className="font-medium text-white">{c.ciclista}</span>
                                  <span className="text-amber-400 font-mono text-[11px] font-semibold">[#{c.round}]</span>
                                  <span className="text-neutral-400 text-[11px]">({c.team})</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <span 
                        className="px-3 py-1.5 rounded-md text-xs font-bold inline-block"
                        style={getZeroBadgeStyle(hue)}
                      >
                        0
                      </span>
                    )}
                  </td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
      </ReportCard>
    </div>
  );
};
