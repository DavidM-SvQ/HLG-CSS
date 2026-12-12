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
    <div className="col-span-5 flex flex-col gap-4">
      <div className="bg-slate-900/40 border border-slate-800/50 rounded-2xl p-4 flex-1">
        <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3.5 flex items-center gap-2">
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
                      <span className="w-5 h-5 flex-shrink-0 flex items-center justify-center bg-slate-800 text-[10px] font-bold text-slate-400 rounded-full mt-0.5">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-200 truncate" title={name}>
                          {name} &lt;{rondaStr}&gt; - Victorias: {victoriasCount}
                        </div>
                        <div className="text-[11px] text-slate-300 font-semibold mt-0.5">
                          {teamFormatted}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-extrabold text-blue-400 whitespace-nowrap">
                        {c.puntos || 0} pts
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-1">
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
          <div className="text-center py-6 text-xs text-slate-500">
            No hay datos de ciclistas disponibles.
          </div>
        )}
      </div>

      {/* Mini-Bajas Block */}
      <div className="bg-slate-900/40 border border-slate-800/50 rounded-2xl p-4">
        <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
          <UserX className="w-4 h-4 text-red-500" />
          Abandonos
        </h3>
        {retiredCyclists.length > 0 ? (
          <div className="space-y-1.5 max-h-[110px] overflow-hidden">
            {sortedRetiredTeams.slice(0, 3).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs bg-red-950/10 border border-red-900/20 px-2.5 py-1 rounded-lg"
              >
                <span className="text-slate-300 font-medium truncate max-w-[160px]">{item.team}</span>
                <span className="font-bold text-red-400 bg-red-950 px-1.5 py-0.5 rounded text-[10px] border border-red-900/40">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-slate-500 text-xs py-2 text-center font-medium">
            ¡Fila intacta! Ningún manager ha registrado bajas.
          </div>
        )}
      </div>
    </div>
  );
});
