import React from "react";
import { Flag, X } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { Button } from "../../../ui/button";
import { cn } from "../../../../lib/utils";
import { useTheme } from "../../../../lib/theme/ThemeContext";
import {
  useIsMyTeam,
  MY_TEAM_ROW_CLASS,
  MY_TEAM_STICKY_CELL_CLASS,
} from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";

export const RaceStageBreakdown = ({
  finalColumns,
  teamStagePoints,
  maxPointsByCol,
  isExpanded,
  setIsExpanded,
  onCopyImage,
  isCopying,
  onDownloadImage,
  tableRef,
}: any) => {
  const { isDark } = useTheme();
  const isMyTeamFn = useIsMyTeam();
  const [sortConfig, setSortConfig] = React.useState<{ key: string; direction: "asc" | "desc" } | null>(null);

  const requestSort = (key: string) => {
    let direction: "asc" | "desc" = "desc";
    if (sortConfig && sortConfig.key === key && sortConfig.direction === "desc") {
      direction = "asc";
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: string) => {
    if (!sortConfig || sortConfig.key !== key) {
      return <span className="ml-1 opacity-20 text-[10px]">↕</span>;
    }
    return sortConfig.direction === "asc" ? (
      <span className="ml-1 text-[10px] text-blue-400">↑</span>
    ) : (
      <span className="ml-1 text-[10px] text-blue-400">↓</span>
    );
  };

  const sortedTeamStagePoints = React.useMemo(() => {
    if (!teamStagePoints) return [];
    if (!sortConfig) return teamStagePoints;

    const list = [...teamStagePoints];
    list.sort((a, b) => {
      let aVal: any;
      let bVal: any;
      if (sortConfig.key === "pos") {
        aVal = a.pos || 999;
        bVal = b.pos || 999;
      } else if (sortConfig.key === "equipo") {
        aVal = a.nombreEquipo || a.jugador || "";
        bVal = b.nombreEquipo || b.jugador || "";
      } else if (sortConfig.key === "total") {
        aVal = a.total || 0;
        bVal = b.total || 0;
      } else {
        aVal = a.pointsByCol ? (a.pointsByCol[sortConfig.key] || 0) : 0;
        bVal = b.pointsByCol ? (b.pointsByCol[sortConfig.key] || 0) : 0;
      }

      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortConfig.direction === "asc"
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      return sortConfig.direction === "asc"
        ? (aVal < bVal ? -1 : 1)
        : (aVal > bVal ? -1 : 1);
    });
    return list;
  }, [teamStagePoints, sortConfig]);

  if (!(finalColumns.length > 1 || finalColumns.some((c: any) => /^\d+/.test(c.formatted)))) return null;

  return (
    <ReportCard
      title="Clasificación por Etapas / Conceptos"
      icon={<Flag />}
      iconClassName="text-blue-600"
      filename="etapas-conceptos"
      ref={tableRef}
      className="mt-12"
      toolbarProps={{
        isExpanded: isExpanded,
        onExpand: () => setIsExpanded(!isExpanded),
        onCopyImage: onCopyImage,
        isImageCopying: isCopying,
        onDownloadImage: onDownloadImage
      }}
      bodyClassName="p-0 border-t border-neutral-100"
    >
      <div className="flex justify-center w-full bg-neutral-50/30">
        <div
          id="race-breakdown-table"
          className={cn(
            "overflow-hidden relative max-h-[75vh] w-full max-w-full",
            isExpanded ? "max-h-none" : ""
          )}
        >
          <div className="table-responsive-wrapper min-h-[300px] overflow-auto w-full h-full crosshair-container">
            <table className="w-full min-w-[600px] text-[10px] text-left whitespace-nowrap border-collapse mx-auto">
              <thead className={cn("bg-slate-100 dark:bg-[#21252f] text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-[#2f3644] uppercase text-[9px] font-bold tracking-tight sticky top-0 z-10 select-none")}>
                <tr>
                  <th 
                    className="px-4 py-3.5 font-bold sticky left-0 bg-slate-100 dark:bg-[#21252f] z-20 border-r border-slate-200 dark:border-[#2f3644] text-center min-w-[32px] cursor-pointer hover:bg-slate-200/70 dark:hover:bg-[#2c3240] transition-colors"
                    onClick={() => requestSort("pos")}
                  >
                    Pos {getSortIcon("pos")}
                  </th>
                  <th 
                    className="px-4 py-3.5 font-bold sticky left-[32px] bg-slate-100 dark:bg-[#21252f] z-20 border-r border-slate-200 dark:border-[#2f3644] w-48 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-[#2c3240] transition-colors"
                    onClick={() => requestSort("equipo")}
                  >
                    Equipo [#Orden] {getSortIcon("equipo")}
                  </th>
                  {finalColumns.map((col: any) => (
                    <th
                      key={col.formatted}
                      className="px-1.5 py-1.5 text-center font-bold border-r border-slate-200 dark:border-[#2f3644] cursor-pointer hover:bg-slate-200/70 dark:hover:bg-[#2c3240] transition-colors"
                      onClick={() => requestSort(col.formatted)}
                    >
                      {col.formatted} {getSortIcon(col.formatted)}
                    </th>
                  ))}
                  <th 
                    className="px-4 py-3.5 text-center font-bold sticky right-0 bg-slate-100 dark:bg-[#21252f] z-20 border-l border-slate-200 dark:border-[#2f3644] min-w-[50px] cursor-pointer hover:bg-slate-200/70 dark:hover:bg-[#2c3240] transition-colors"
                    onClick={() => requestSort("total")}
                  >
                    Puntos {getSortIcon("total")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-50/50 hover:[&>tr]:bg-neutral-50/50 italic md:not-italic">
                {sortedTeamStagePoints.map((team: any, index: number) => {
                  const maxTotal = Math.max(
                    ...teamStagePoints.map((t: any) => t.total)
                  );
                  const minTotal = Math.min(
                    ...teamStagePoints.map((t: any) => t.total)
                  );

                  const prevTeam = index > 0 ? teamStagePoints[index - 1] : null;
                  const showSeparator = prevTeam && prevTeam.uniqueCyclists > 0 && team.uniqueCyclists === 0;
                  const isMyTeam = isMyTeamFn(team.nombreEquipo, team.jugador);

                  return (
                    <React.Fragment key={team.jugador}>
                      {showSeparator && (
                        <tr className="bg-neutral-100/50 hover:bg-neutral-100/50" key={`separator-${team.jugador}`}>
                          <td colSpan={finalColumns.length + 3} className="h-4 border-y border-neutral-200"></td>
                        </tr>
                      )}
                      <tr
                        className={cn(
                          "hover:bg-blue-50/30 transition-colors group",
                          isMyTeam && MY_TEAM_ROW_CLASS
                        )}
                      >
                        <td
                          className={cn(
                            "px-4 py-3 text-center font-mono tabular-nums text-xs text-neutral-400 sticky left-0 border-r border-neutral-100 z-10 min-w-[32px]",
                            isMyTeam
                              ? cn(MY_TEAM_STICKY_CELL_CLASS, "shadow-[inset_3px_0_0_0_#f59e0b]")
                              : "bg-white group-hover:bg-blue-50"
                          )}
                        >
                          {team.uniqueCyclists > 0
                            ? team.total > 0
                              ? team.pos === 1
                                ? "🥇"
                                : team.pos === 2
                                ? "🥈"
                                : team.pos === 3
                                ? "🥉"
                                : team.pos
                              : team.pos
                            : "-"}
                        </td>
                      <td
                        className={cn(
                          "px-4 py-3 font-bold text-neutral-900 sticky left-[32px] border-r border-neutral-100 z-10 text-[11px] w-48 truncate",
                          isMyTeam ? MY_TEAM_STICKY_CELL_CLASS : "bg-white group-hover:bg-blue-50"
                        )}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {isMyTeam && <MyTeamBadge compact />}
                          <span>
                            {team.nombreEquipo} [<span className="font-mono tabular-nums opacity-60">#{team.orden}</span>]
                          </span>
                        </span>
                      </td>
                      {finalColumns.map((col: any) => {
                        const pts = team.pointsByCol[col.formatted] || 0;
                        const isMax =
                          pts > 0 && pts === maxPointsByCol[col.formatted];
                        const details = team.pointsDetailByCol?.[col.formatted] || [];
                        return (
                          <td
                            key={col.formatted}
                            className={cn(
                              "relative px-1.5 py-1 text-center font-mono tabular-nums border-r border-neutral-50 text-[10px]",
                              pts > 0 ? "cursor-pointer group/cell" : "",
                              isMax
                                ? "bg-yellow-100 font-bold text-yellow-800"
                                : pts > 0
                                ? "text-neutral-700 hover:bg-neutral-100"
                                : "text-neutral-200"
                            )}
                          >
                            {pts > 0 ? (
                              <>
                                <span>{pts}</span>
                                {details.length > 0 && (
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/cell:block z-30 bg-neutral-900 text-neutral-100 p-2.5 rounded-lg shadow-xl text-xs font-sans tracking-normal font-normal text-left min-w-[200px] border border-neutral-700 pointer-events-none">
                                    <div className="font-semibold text-[11px] text-neutral-300 border-b border-neutral-700 pb-1 mb-1.5 flex justify-between gap-2">
                                      <span>{col.formatted}</span>
                                      <span className="text-amber-400 font-mono">+{pts} pts</span>
                                    </div>
                                    <div className="space-y-1 max-h-48 overflow-y-auto">
                                      {details.map((d: any, dIdx: number) => (
                                        <div key={dIdx} className="flex justify-between items-center gap-3 text-[10px]">
                                          <span className="truncate max-w-[130px] font-medium text-white">
                                            {d.ciclista}
                                          </span>
                                          <span className="font-mono text-[9px] text-neutral-400 shrink-0">
                                            {d.posicion ? `Pos ${d.posicion}` : ""} (+{d.puntos})
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-neutral-900 rotate-45 border-r border-b border-neutral-700"></div>
                                  </div>
                                )}
                              </>
                            ) : (
                              "-"
                            )}
                          </td>
                        );
                      })}
                      <td
                        className="px-3 py-2 text-center font-mono tabular-nums font-bold sticky right-0 z-10 border-l border-neutral-100 text-[11px]"
                        style={(() => {
                          const hue =
                            Math.max(
                              0,
                              Math.min(
                                1,
                                (team.total - minTotal) /
                                  (maxTotal - minTotal || 1)
                              )
                            ) * 120;
                          return isDark
                            ? {
                                backgroundColor: `hsla(${hue}, 76%, 44%, 0.28)`,
                                color: `hsl(${hue}, 92%, 78%)`,
                              }
                            : {
                                backgroundColor: `hsl(${hue}, 70%, 75%)`,
                                color: "#000000",
                              };
                        })()}
                      >
                        {team.total}
                      </td>
                    </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ReportCard>
  );
};
