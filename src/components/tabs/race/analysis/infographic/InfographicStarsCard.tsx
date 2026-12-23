import React from "react";
import { Flame, UserX } from "lucide-react";
import { SortedRetiredTeamItem } from "../types";

interface InfographicStarsCardProps {
  topCyclists: any[];
  retiredCyclists: any[];
  sortedRetiredTeams: SortedRetiredTeamItem[];
  leaderboard?: any[];
}

export const InfographicStarsCard = React.memo(function InfographicStarsCard({
  topCyclists,
  retiredCyclists,
  sortedRetiredTeams,
  leaderboard,
}: InfographicStarsCardProps) {
  return (
    <div className="col-span-12 lg:col-span-5 flex flex-col gap-4">
      <div className="bg-slate-50 dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] rounded-2xl p-4 flex-1">
        <h3 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider mb-3.5 flex items-center gap-2">
          <Flame className="w-4 h-4 text-orange-500" />
          Estrellas de la Carrera
        </h3>

        {topCyclists.length > 0 ? (
          <div className="space-y-3.5">
            {topCyclists.slice(0, 5).map((c: any, i: number) => {
              const maxPts = topCyclists[0]?.puntos || 1;
              const percentage = Math.max(12, Math.round(((c.puntos || 0) / maxPts) * 100));

              const name = c.ciclista || c.nombre || "N/A";
              const rondaStr = c.ronda || "Libre";
              const victoriasCount = c.victorias || 0;

              const teamName = c.equipo || c.jugador || c.manager || "Libre";
              const p = leaderboard?.find(
                (pl: any) => pl.nombreEquipo === teamName || pl.jugador === teamName
              );
              const orderStr = p?.orden || c.orden;
              const teamFormatted = orderStr ? `${teamName} [#${orderStr}]` : teamName;

              return (
                <div key={i} className="space-y-1">
                  <div className="flex items-start justify-between text-xs gap-3 w-full">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <span className="w-5 h-5 flex-shrink-0 flex items-center justify-center bg-slate-200 dark:bg-[#282d39] text-[10px] font-bold text-slate-700 dark:text-slate-300 rounded-full mt-0.5">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-900 dark:text-slate-100 truncate" title={name}>
                          {name} &lt;{rondaStr}&gt; - Victorias: {victoriasCount}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
                          {teamFormatted}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-extrabold text-blue-600 dark:text-sky-400 whitespace-nowrap tabular-nums">
                        {c.puntos || 0} pts
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 dark:bg-[#242934] rounded-full overflow-hidden mt-1">
                    <div
                      className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-slate-500 dark:text-slate-400">
            No hay datos de ciclistas disponibles.
          </div>
        )}
      </div>

      {/* Mini-Bajas Block */}
      <div className="bg-slate-50 dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] rounded-2xl p-4">
        <h3 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider mb-2 flex items-center gap-2">
          <UserX className="w-4 h-4 text-rose-500" />
          Abandonos
        </h3>
        {retiredCyclists.length > 0 ? (
          <div className="space-y-1.5 max-h-[110px] overflow-hidden">
            {sortedRetiredTeams.slice(0, 3).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs bg-rose-50 dark:bg-rose-500/10 border border-rose-200/80 dark:border-rose-500/25 px-2.5 py-1 rounded-lg"
              >
                <span className="text-slate-700 dark:text-slate-200 font-medium truncate max-w-[160px]">{item.team}</span>
                <span className="font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-500/20 px-1.5 py-0.5 rounded text-[10px] border border-rose-200 dark:border-rose-500/35 tabular-nums">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-slate-500 dark:text-slate-400 text-xs py-2 text-center font-medium">
            ¡Fila intacta! Ningún manager ha registrado bajas.
          </div>
        )}
      </div>
    </div>
  );
});
