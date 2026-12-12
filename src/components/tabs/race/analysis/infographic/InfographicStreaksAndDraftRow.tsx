import React from "react";
import { TrendingUp, Crown } from "lucide-react";

interface InfographicStreaksAndDraftRowProps {
  teamsScoredAllStages: any[];
  teamsWithMaxStreak: any[];
  maxStreakVal: number;
  teamsWithMaxActiveStreak: any[];
  maxActiveStreakVal: number;
  teamsNeverScored: any[];
  teamsWithMaxDrought: any[];
  maxDroughtVal: number;
  lateDraftHighScores: any[];
  earlyDraftLowScores: any[];
  leaderboard?: any[];
  getTeamLabel: (t: any) => string;
}

function formatDraftHighlight(c: any, leaderboard?: any[]) {
  const name = c.nombre || c.ciclista || "N/A";
  const rondaStr = c.ronda || "Libre";
  const teamName = c.equipo || c.jugador || c.manager || "Libre";
  const p = leaderboard?.find(
    (pl: any) => pl.nombreEquipo === teamName || pl.jugador === teamName
  );
  const orderStr = p?.orden || c.orden;
  const teamFormatted = orderStr ? `${teamName} [#${orderStr}]` : teamName;
  return { name, rondaStr, teamFormatted };
}

export const InfographicStreaksAndDraftRow = React.memo(function InfographicStreaksAndDraftRow({
  teamsScoredAllStages,
  teamsWithMaxStreak,
  maxStreakVal,
  teamsWithMaxActiveStreak,
  maxActiveStreakVal,
  teamsNeverScored,
  teamsWithMaxDrought,
  maxDroughtVal,
  lateDraftHighScores,
  earlyDraftLowScores,
  leaderboard,
  getTeamLabel,
}: InfographicStreaksAndDraftRowProps) {
  const bestLatePick = lateDraftHighScores.find((cd) => cd.puntos > 0);
  const worstEarlyPick = earlyDraftLowScores[0];

  const scoredAllLabel =
    teamsScoredAllStages.length > 0
      ? teamsScoredAllStages.map((t) => getTeamLabel(t)).join(", ")
      : "Ninguno";
  const maxStreakLabel =
    maxStreakVal > 0
      ? `${teamsWithMaxStreak.map((t) => getTeamLabel(t)).join(", ")} (${maxStreakVal} etapas de racha)`
      : "N/A";
  const activeStreakLabel =
    maxActiveStreakVal > 0
      ? `${teamsWithMaxActiveStreak.map((t) => getTeamLabel(t)).join(", ")} (${maxActiveStreakVal} etapas seguidas)`
      : "Ninguna";
  const neverScoredLabel =
    teamsNeverScored.length > 0
      ? teamsNeverScored.map((t) => getTeamLabel(t)).join(", ")
      : "Ninguno";
  const maxDroughtLabel =
    maxDroughtVal > 0
      ? `${teamsWithMaxDrought.map((t) => getTeamLabel(t)).join(", ")} (${maxDroughtVal} etapas de sequía)`
      : "Ninguna";

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* Consistencia & Rachas */}
      <div className="col-span-12 md:col-span-7 bg-slate-900/40 border border-slate-800/50 rounded-2xl p-4 flex flex-col justify-between">
        <div>
          <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            Consistencia y Rachas de Mánagers
          </h3>
          <div className="space-y-2.5">
            <div className="flex justify-between items-start text-xs border-b border-slate-800/50 pb-1.5">
              <span className="text-slate-400">Puntuó en todas:</span>
              <span
                className="font-extrabold text-right text-emerald-400 max-w-[280px] truncate"
                title={scoredAllLabel}
              >
                {scoredAllLabel}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs border-b border-slate-800/50 pb-1.5">
              <span className="text-slate-400">Mayor racha sumando:</span>
              <span
                className="font-extrabold text-blue-400 text-right truncate max-w-[280px]"
                title={maxStreakLabel}
              >
                {maxStreakLabel}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs border-b border-slate-800/50 pb-1.5">
              <span className="text-slate-400">Mayor racha actual:</span>
              <span
                className="font-extrabold text-cyan-400 text-right truncate max-w-[280px]"
                title={activeStreakLabel}
              >
                {activeStreakLabel}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs border-b border-slate-800/50 pb-1.5">
              <span className="text-slate-400">Sin puntuar jamás:</span>
              <span
                className="font-extrabold text-red-400 text-right max-w-[280px] truncate"
                title={neverScoredLabel}
              >
                {neverScoredLabel}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Mayor sequía actual:</span>
              <span
                className="font-extrabold text-amber-500 text-right truncate max-w-[280px]"
                title={maxDroughtLabel}
              >
                {maxDroughtLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Rentabilidad del Draft */}
      <div className="col-span-12 md:col-span-5 bg-slate-900/40 border border-slate-800/50 rounded-2xl p-4 flex flex-col justify-between">
        <div>
          <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-purple-400" />
            Rentabilidad de Fichajes (Draft)
          </h3>
          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="text-[9px] font-bold text-purple-400 uppercase tracking-widest">
                Chollo del Draft (R. Tardía / Libre):
              </div>
              {bestLatePick ? (
                (() => {
                  const { name, rondaStr, teamFormatted } = formatDraftHighlight(bestLatePick, leaderboard);
                  return (
                    <div className="flex items-center justify-between text-xs bg-purple-950/20 border border-purple-900/30 px-2.5 py-1.5 rounded-xl">
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="font-bold text-slate-200 truncate">
                          {name} &lt;{rondaStr}&gt;
                        </div>
                        <div className="text-[11px] text-slate-300 font-semibold mt-0.5 truncate">
                          {teamFormatted}
                        </div>
                      </div>
                      <span className="font-black text-purple-400 shrink-0">+{bestLatePick.puntos} pts</span>
                    </div>
                  );
                })()
              ) : (
                <div className="text-[10px] text-slate-500 italic">No hay registros</div>
              )}
            </div>

            <div className="space-y-1">
              <div className="text-[9px] font-bold text-red-400 uppercase tracking-widest">
                Bajo Retorno de Inversión (Rondas 1-3):
              </div>
              {worstEarlyPick ? (
                (() => {
                  const { name, rondaStr, teamFormatted } = formatDraftHighlight(worstEarlyPick, leaderboard);
                  return (
                    <div className="flex items-center justify-between text-xs bg-red-950/20 border border-red-900/30 px-2.5 py-1.5 rounded-xl">
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="font-bold text-slate-200 truncate">
                          {name} &lt;{rondaStr}&gt;
                        </div>
                        <div className="text-[11px] text-slate-300 font-semibold mt-0.5 truncate">
                          {teamFormatted}
                        </div>
                      </div>
                      <span className="font-black text-red-400 shrink-0">{worstEarlyPick.puntos || 0} pts</span>
                    </div>
                  );
                })()
              ) : (
                <div className="text-[10px] text-slate-500 italic">No hay registros</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
