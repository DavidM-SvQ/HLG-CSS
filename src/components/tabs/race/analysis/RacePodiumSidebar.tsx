import React from "react";
import { SortedRetiredTeamItem } from "./types";

export interface RacePodiumSidebarProps {
  topCyclists: any[];
  retiredCyclists: any[];
  sortedRetiredTeams: SortedRetiredTeamItem[];
  getCyclistLabel: (c: any) => string;
}

export const RacePodiumSidebar: React.FC<RacePodiumSidebarProps> = ({
  topCyclists,
  retiredCyclists,
  sortedRetiredTeams,
  getCyclistLabel,
}) => {
  return (
    <div className="lg:col-span-4 bg-neutral-50 border border-neutral-200/80 p-5 rounded-2xl space-y-5 h-fit">
      <div>
        <h4 className="text-sm font-bold text-neutral-800 uppercase tracking-wider mb-3">
          Estrellas de la Carrera
        </h4>
        {topCyclists.length > 0 ? (
          <div className="space-y-3">
            {topCyclists.map((c: any, index: number) => (
              <div
                key={index}
                className="flex items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-neutral-100 shadow-sm text-xs"
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className={`w-5 h-5 flex items-center justify-center rounded-full font-bold text-[10px] ${
                      index === 0
                        ? "bg-amber-100 text-amber-700"
                        : index === 1
                        ? "bg-neutral-200 text-neutral-700"
                        : index === 2
                        ? "bg-orange-100 text-orange-700"
                        : "bg-neutral-100 text-neutral-500"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="font-semibold text-neutral-800 truncate" title={getCyclistLabel(c)}>
                    {getCyclistLabel(c)}
                  </span>
                </div>
                <span className="font-bold text-blue-600 shrink-0">{c.puntos || 0} pts</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-neutral-400 text-xs">No hay datos de rendimiento individual de ciclistas.</p>
        )}
      </div>

      {retiredCyclists.length > 0 && (
        <div className="border-t border-neutral-200/60 pt-4">
          <h4 className="text-sm font-bold text-neutral-800 uppercase tracking-wider mb-3 flex items-center justify-between">
            <span>Abandonos por Manager</span>
            <span className="text-[10px] font-medium text-neutral-400 normal-case">(Orden descendente)</span>
          </h4>
          <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 font-bold">
                  <th className="p-2 pl-3">Manager</th>
                  <th className="p-2 text-right pr-3">Abandonos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-150">
                {sortedRetiredTeams.map((item, idx) => (
                  <tr key={idx} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="p-2 pl-3 font-medium text-neutral-700 truncate max-w-[130px]" title={item.team}>
                      {item.team}
                    </td>
                    <td className="p-2 text-right pr-3 font-bold text-red-600 bg-red-50/20">
                      {item.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
