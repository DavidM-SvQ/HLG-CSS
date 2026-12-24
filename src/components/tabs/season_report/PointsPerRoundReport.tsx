import React, { useRef, useMemo, useState } from "react";
import { Grid } from "lucide-react";
import { ReportCard } from "../../ui/ReportCard";
import { cn } from "../../../lib/utils";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../ui/tooltip";
import { useTheme } from "../../../lib/theme/ThemeContext";
import {
  useIsMyTeam,
  MY_TEAM_ROW_CLASS,
  MY_TEAM_STICKY_CELL_CLASS,
} from "../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../ui/MyTeamBadge";

interface PointsPerRoundReportProps {
  monthReportData: any;
  monthsText: string;
}

export const PointsPerRoundReport: React.FC<PointsPerRoundReportProps> = ({
  monthReportData,
  monthsText,
}) => {
  const { isDark } = useTheme();
  const isMyTeamFn = useIsMyTeam();
  const ref5 = useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const tableRows = useMemo(() => {
    if (!monthReportData) return null;
    return monthReportData.allTeams.map((team: string) => {
      let teamTotal = 0;
      const cells = monthReportData.allRounds.map((round: string) => {
        const pts = monthReportData.roundTeamPoints[round]?.[team] || 0;
        teamTotal += pts;

        const isMax = pts > 0 && pts === monthReportData.roundStats[round]?.max;
        const isMin = pts > 0 && pts === monthReportData.roundStats[round]?.min;
        const isZero = pts === 0;

        let cellStyle: React.CSSProperties = {};
        if (isZero) {
          cellStyle = isDark
            ? { backgroundColor: "rgba(239, 68, 68, 0.16)", color: "#fca5a5" }
            : { backgroundColor: "#fee2e2" };
        } else if (isMax) {
          cellStyle = isDark
            ? { backgroundColor: "rgba(34, 197, 94, 0.22)", color: "#86efac", fontWeight: "bold" }
            : { backgroundColor: "#dcfce7", color: "#166534", fontWeight: "bold" };
        } else if (isMin) {
          cellStyle = isDark
            ? { backgroundColor: "rgba(250, 204, 21, 0.18)", color: "#fde047" }
            : { backgroundColor: "#fef9c3", color: "#854d0e" };
        }

        const cyclists = monthReportData.roundTeamCyclistDetails?.[round]?.[team] || [];

        const cellContent = (
          <span className={cn("cursor-default inline-block px-1 py-0.5 rounded", isZero ? "text-red-500 dark:text-red-300" : (!isMax && !isMin ? "text-neutral-900" : ""))}>
            {pts > 0 ? pts : "0"}
          </span>
        );

        if (cyclists.length > 0) {
          return (
            <td key={round} className={cn("px-2 py-2 text-center border-r border-neutral-100", isZero ? "text-red-400" : "text-neutral-900")} style={cellStyle}>
              <Tooltip>
                <TooltipTrigger className="cursor-help w-full h-full flex items-center justify-center">
                  {cellContent}
                </TooltipTrigger>
                <TooltipContent side="top" className="bg-neutral-900 text-white text-xs border border-neutral-800 p-3 max-w-sm rounded-xl shadow-xl z-50">
                  <div className="space-y-2 font-sans text-left">
                    <div className="font-bold border-b border-neutral-700 pb-1 text-neutral-300 flex items-center justify-between gap-3">
                      <span>Ronda {round} - {team}</span>
                      <span className="text-[10px] text-neutral-400 font-normal">{pts} pts</span>
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-2 pt-1 pr-1">
                      {cyclists.map((c: any, i: number) => (
                        <div key={i} className="bg-neutral-800/80 p-2 rounded-lg space-y-1 border border-neutral-700/50">
                          <div className="font-bold text-white text-xs flex items-center gap-1.5">
                            <span>{c.ciclista}</span>
                            <span className="text-amber-400 font-mono text-[11px]">[#{c.ronda}]</span>
                          </div>
                          <div className="text-[11px] text-neutral-300">
                            Equipo: <span className="font-medium text-white">{c.team}</span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-neutral-300">
                            <div>Puntos tot: <span className="font-bold text-emerald-400 font-mono">{c.puntosTotales}</span></div>
                            <div>Victorias: <span className="font-bold text-blue-400 font-mono">{c.victorias}</span></div>
                          </div>
                          <div className="text-[10px] text-neutral-400 pt-0.5 border-t border-neutral-700/40 flex items-center justify-between gap-2">
                            <span>Pos. ronda: <strong className="text-neutral-200">{c.roundRank}</strong></span>
                            <span>Pos. total: <strong className="text-neutral-200">{c.globalRank}</strong></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </td>
          );
        }

        return (
          <td key={round} className={cn("px-2 py-2 text-center border-r border-neutral-100", isZero ? "text-red-400" : "text-neutral-900")} style={cellStyle}>
            {cellContent}
          </td>
        );
      });

      const isMyTeam = isMyTeamFn(team);
      return (
        <tr
          key={team}
          className={cn(
            "hover:bg-neutral-50 transition-colors group",
            isMyTeam && MY_TEAM_ROW_CLASS
          )}
        >
          <td
            className={cn(
              "px-4 py-2 font-medium text-neutral-900 border-r border-neutral-200 sticky left-0 z-10",
              isMyTeam
                ? cn(MY_TEAM_STICKY_CELL_CLASS, "font-bold shadow-[inset_3px_0_0_0_#f59e0b]")
                : "bg-white"
            )}
            title={team}
          >
            <span className="inline-flex items-center gap-1.5">
              {isMyTeam && <MyTeamBadge compact />}
              <span>{team}</span>
            </span>
          </td>
          {cells}
          <td
            className={cn(
              "px-4 py-2 text-right font-bold",
              isMyTeam
                ? "text-amber-900 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-400/20"
                : "text-blue-700 bg-blue-50/30"
            )}
          >
            {teamTotal}
          </td>
        </tr>
      );
    });
  }, [monthReportData, isDark, isMyTeamFn]);

  if (!monthReportData) return null;

  return (
    <ReportCard
      title={`Puntos por Ronda y Equipo ${monthsText ? ` [${monthsText}]` : ""}`}
      icon={<Grid />}
      filename="puntos-ronda-equipo"
      ref={ref5}
      toolbarProps={{
        isExpanded: true,
        onExpand: () => {}
      }}
      bodyClassName="p-0 border-t border-neutral-100 overflow-x-auto max-w-full"
    >
      <div className={cn("table-responsive-wrapper min-h-[300px] overflow-x-auto w-full crosshair-container")}>
        <table className="w-full min-w-[1240px] text-xs text-left whitespace-nowrap border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="py-2 pl-4 sticky left-0 bg-neutral-50 z-20 border-r border-b border-neutral-200 pr-2 shadow-sm font-bold">
                Equipo
              </th>
              {monthReportData.allRounds.map((r: string) => (
                <th
                  key={r}
                  className="py-2 px-2 text-center font-bold text-neutral-500 w-10 border-b border-neutral-200 bg-neutral-50 sticky top-0 z-10"
                >
                  R{r}
                </th>
              ))}
              <th className="py-2 px-4 text-right font-bold text-blue-600 bg-blue-50/50 sticky top-0 z-10 border-b border-neutral-200">
                TOTAL
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-50/50 hover:[&>tr]:bg-neutral-50/50 bg-white">
            {tableRows}
          </tbody>
        </table>
      </div>
    </ReportCard>
  );
};
