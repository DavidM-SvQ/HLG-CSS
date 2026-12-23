import React from "react";
import { Award, Crown } from "lucide-react";

interface InfographicPodiumCardProps {
  isFinished: boolean;
  winnerTeam: any;
  runnerUpTeam: any;
  thirdPlaceTeam: any;
  rankedTeams: any[];
  getTeamLabel: (t: any) => string;
}

export const InfographicPodiumCard = React.memo(function InfographicPodiumCard({
  isFinished,
  winnerTeam,
  runnerUpTeam,
  thirdPlaceTeam,
  rankedTeams,
  getTeamLabel,
}: InfographicPodiumCardProps) {
  return (
    <div className="col-span-12 lg:col-span-7 bg-slate-50 dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] rounded-2xl p-5 flex flex-col justify-between">
      <div>
        <h3 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-500" />
          {isFinished ? "Podio Oficial de Managers" : "Clasificación Provisional de la Carrera"}
        </h3>

        <div className="flex items-end justify-center gap-2 pt-4 pb-2">
          {/* 2nd Place (Silver) */}
          {runnerUpTeam ? (
            <div className="flex flex-col items-center w-1/3">
              <span
                className="text-[10px] font-extrabold text-slate-700 dark:text-slate-200 mb-1 truncate w-full text-center"
                title={getTeamLabel(runnerUpTeam)}
              >
                {getTeamLabel(runnerUpTeam)}
              </span>
              <span className="text-xs font-black text-slate-500 dark:text-slate-400 mb-2 tabular-nums">
                {runnerUpTeam.totalPoints || 0} pts
              </span>
              <div className="w-full h-24 bg-gradient-to-t from-slate-200 to-slate-100 dark:from-[#21252f] dark:to-[#2c3240] border-t-2 border-slate-400 rounded-t-xl flex items-center justify-center shadow-xs">
                <span className="text-lg font-black text-slate-500 dark:text-slate-300">2</span>
              </div>
            </div>
          ) : (
            <div className="w-1/3" />
          )}

          {/* 1st Place (Gold) */}
          {winnerTeam ? (
            <div className="flex flex-col items-center w-1/3 z-10 scale-105">
              <Crown className="w-5 h-5 text-amber-500 dark:text-amber-400 mb-1 filter drop-shadow-[0_0_8px_rgba(245,158,11,0.45)] animate-bounce" />
              <span
                className="text-xs font-black text-amber-700 dark:text-amber-400 truncate w-full text-center"
                title={getTeamLabel(winnerTeam)}
              >
                {getTeamLabel(winnerTeam)}
              </span>
              <span className="text-sm font-black text-slate-900 dark:text-white mb-2 tabular-nums">
                {winnerTeam.totalPoints || 0} pts
              </span>
              <div className="w-full h-32 bg-gradient-to-t from-amber-100 via-amber-50 to-white dark:from-amber-500/20 dark:via-[#242934] dark:to-[#2c3240] border-t-4 border-amber-500 rounded-t-xl flex items-center justify-center shadow-md relative">
                <span className="text-2xl font-black text-amber-600 dark:text-amber-400">1</span>
              </div>
            </div>
          ) : (
            <div className="w-1/3" />
          )}

          {/* 3rd Place (Bronze) */}
          {thirdPlaceTeam ? (
            <div className="flex flex-col items-center w-1/3">
              <span
                className="text-[10px] font-extrabold text-orange-700 dark:text-orange-300 mb-1 truncate w-full text-center"
                title={getTeamLabel(thirdPlaceTeam)}
              >
                {getTeamLabel(thirdPlaceTeam)}
              </span>
              <span className="text-xs font-black text-orange-600 dark:text-orange-400 mb-2 tabular-nums">
                {thirdPlaceTeam.totalPoints || 0} pts
              </span>
              <div className="w-full h-20 bg-gradient-to-t from-orange-100 to-orange-50 dark:from-[#21252f] dark:to-[#2c3240] border-t-2 border-orange-500 dark:border-orange-500/70 rounded-t-xl flex items-center justify-center shadow-xs">
                <span className="text-base font-black text-orange-700 dark:text-orange-400">3</span>
              </div>
            </div>
          ) : (
            <div className="w-1/3" />
          )}
        </div>
      </div>

      {rankedTeams.length > 3 && (
        <div className="border-t border-slate-200 dark:border-[#2f3644] pt-4 mt-3">
          <div className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Resto de Clasificación:
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {rankedTeams.slice(3, 7).map((team: any, i: number) => (
              <div
                key={i}
                className="flex items-center justify-between bg-white dark:bg-[#21252f] px-2.5 py-1.5 rounded-lg border border-slate-200/80 dark:border-[#2f3644]"
              >
                <span className="text-slate-700 dark:text-slate-200 font-medium truncate max-w-[130px]">
                  {i + 4}º {getTeamLabel(team)}
                </span>
                <span className="font-bold text-slate-500 dark:text-slate-400 tabular-nums">{team.totalPoints || 0} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
