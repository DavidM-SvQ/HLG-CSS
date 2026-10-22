import React from "react";
import { User, Swords } from "lucide-react";
import { CyclistComparisonInfo, CyclistDuelosStats } from "./types";

export interface CyclistKpiCardsProps {
  infoA: CyclistComparisonInfo;
  infoB: CyclistComparisonInfo;
  totalPointsDiff: number;
  duelosStats: CyclistDuelosStats;
}

export const CyclistKpiCards: React.FC<CyclistKpiCardsProps> = ({
  infoA,
  infoB,
  totalPointsDiff,
  duelosStats,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Cyclist A Card (Orange Theme) */}
      <div className="bg-gradient-to-br from-orange-500 to-amber-600 text-white rounded-2xl p-5 shadow-sm relative overflow-hidden flex flex-col justify-between">
        <div className="absolute right-3 top-3 opacity-10">
          <User className="w-24 h-24" />
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider bg-orange-400/30 px-2 py-0.5 rounded text-orange-100 inline-block">
              Ciclista A
            </span>
            <span className="text-sm">{infoA.flag}</span>
          </div>
          <h3 className="text-xl font-black truncate">{infoA.name}</h3>
          <div className="text-xs text-orange-100 mt-0.5 space-x-1.5">
            <span className="font-semibold">{infoA.proTeam}</span>
            <span>•</span>
            <span className="opacity-90">{infoA.fantasyTeam}</span>
            {infoA.ronda !== "-" && <span className="opacity-80">({infoA.ronda})</span>}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-orange-400/30 flex justify-between items-end">
          <div>
            <span className="text-3xl font-black">{infoA.puntos.toLocaleString()}</span>
            <span className="text-xs text-orange-200 ml-1 font-bold">pts</span>
          </div>
          <div className="text-right text-[11px] font-bold space-y-0.5">
            <div className="bg-orange-800/60 px-2.5 py-0.5 rounded">
              🏆 {infoA.victorias} vic.
            </div>
            <div className="text-orange-200 text-[10px]">
              {infoA.carreras} carreras • {infoA.dias} días
            </div>
          </div>
        </div>
      </div>

      {/* Central Differential Card */}
      <div className="bg-white rounded-2xl p-5 border border-neutral-200 shadow-sm flex flex-col justify-between items-center text-center">
        <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest">
          Balance Diferencial
        </span>

        <div className="my-2">
          {totalPointsDiff > 0 ? (
            <div className="space-y-1">
              <span className="text-xs font-bold text-orange-700 uppercase bg-orange-50 px-2 py-0.5 rounded border border-orange-200 inline-block">
                Ventaja {infoA.name.split(" ")[0]}
              </span>
              <div className="text-3xl font-black text-orange-600">
                +{totalPointsDiff.toLocaleString()} <span className="text-sm font-bold text-neutral-500">pts</span>
              </div>
            </div>
          ) : totalPointsDiff < 0 ? (
            <div className="space-y-1">
              <span className="text-xs font-bold text-purple-700 uppercase bg-purple-50 px-2 py-0.5 rounded border border-purple-200 inline-block">
                Ventaja {infoB.name.split(" ")[0]}
              </span>
              <div className="text-3xl font-black text-purple-600">
                +{Math.abs(totalPointsDiff).toLocaleString()} <span className="text-sm font-bold text-neutral-500">pts</span>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <span className="text-xs font-bold text-neutral-600 uppercase bg-neutral-100 px-2 py-0.5 rounded inline-block">
                Empate Absoluto
              </span>
              <div className="text-3xl font-black text-neutral-700">0 pts</div>
            </div>
          )}
        </div>

        {/* Head to head quick summary */}
        <div className="w-full pt-3 border-t border-neutral-100 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-orange-600">🏆 {infoA.victorias}</span>
            <span className="text-[11px] text-neutral-400 uppercase font-medium">Victorias</span>
            <span className="text-purple-600">🏆 {infoB.victorias}</span>
          </div>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-orange-600">🏁 {infoA.carreras}</span>
            <span className="text-[11px] text-neutral-400 uppercase font-medium">Carreras</span>
            <span className="text-purple-600">🏁 {infoB.carreras}</span>
          </div>

          {/* Duelos directos badge */}
          {duelosStats.totalJuntos > 0 ? (
            <div className="bg-neutral-50 rounded-xl p-2 border border-neutral-200 text-xs">
              <div className="flex items-center justify-center gap-1.5 font-bold text-neutral-700 mb-1">
                <Swords className="w-3.5 h-3.5 text-blue-600" />
                <span>{duelosStats.totalJuntos} carreras juntos</span>
              </div>
              <div className="flex items-center justify-around text-[11px] font-mono">
                <span className="text-orange-700 font-bold">
                  {duelosStats.winsA} ganados
                </span>
                <span className="text-neutral-400">•</span>
                <span className="text-purple-700 font-bold">
                  {duelosStats.winsB} ganados
                </span>
              </div>
              {duelosStats.tiesWithPoints > 0 && (
                <div className="text-[10px] text-neutral-400 mt-1">
                  Empataron en puntos: {duelosStats.tiesWithPoints} {duelosStats.tiesWithPoints === 1 ? "carrera" : "carreras"}
                </div>
              )}
            </div>
          ) : (
            <div className="text-[11px] text-neutral-400 bg-neutral-50 px-2.5 py-2 rounded-xl border border-neutral-200 text-center">
              No han competido en la misma carrera esta temporada
            </div>
          )}
        </div>
      </div>

      {/* Cyclist B Card (Purple Theme) */}
      <div className="bg-gradient-to-br from-purple-600 to-purple-800 text-white rounded-2xl p-5 shadow-sm relative overflow-hidden flex flex-col justify-between">
        <div className="absolute right-3 top-3 opacity-10">
          <User className="w-24 h-24" />
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider bg-purple-400/30 px-2 py-0.5 rounded text-purple-100 inline-block">
              Ciclista B
            </span>
            <span className="text-sm">{infoB.flag}</span>
          </div>
          <h3 className="text-xl font-black truncate">{infoB.name}</h3>
          <div className="text-xs text-purple-100 mt-0.5 space-x-1.5">
            <span className="font-semibold">{infoB.proTeam}</span>
            <span>•</span>
            <span className="opacity-90">{infoB.fantasyTeam}</span>
            {infoB.ronda !== "-" && <span className="opacity-80">({infoB.ronda})</span>}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-purple-400/30 flex justify-between items-end">
          <div>
            <span className="text-3xl font-black">{infoB.puntos.toLocaleString()}</span>
            <span className="text-xs text-purple-200 ml-1 font-bold">pts</span>
          </div>
          <div className="text-right text-[11px] font-bold space-y-0.5">
            <div className="bg-purple-900/60 px-2.5 py-0.5 rounded">
              🏆 {infoB.victorias} vic.
            </div>
            <div className="text-purple-200 text-[10px]">
              {infoB.carreras} carreras • {infoB.dias} días
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
