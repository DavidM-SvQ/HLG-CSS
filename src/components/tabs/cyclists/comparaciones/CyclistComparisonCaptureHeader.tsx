import React from "react";
import { cn } from "../../../../lib/utils";
import { CyclistComparisonInfo } from "./types";

export interface CyclistComparisonCaptureHeaderProps {
  infoA: CyclistComparisonInfo;
  infoB: CyclistComparisonInfo;
  totalPointsDiff: number;
  className?: string;
}

export const CyclistComparisonCaptureHeader: React.FC<CyclistComparisonCaptureHeaderProps> = ({
  infoA,
  infoB,
  totalPointsDiff,
  className,
}) => {
  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-neutral-200/90 p-3 mb-4 shadow-2xs overflow-hidden",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        {/* Ciclista A (Naranja) */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs">
            {infoA.flag || "A"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-black text-sm sm:text-base text-neutral-900 truncate">
                {infoA.name}
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider bg-orange-100 text-orange-800 px-1.5 py-0.2 rounded">
                A
              </span>
            </div>
            <div className="text-[11px] text-neutral-500 truncate flex items-center gap-1.5 mt-0.5">
              <span className="font-medium">{infoA.proTeam}</span>
              <span>•</span>
              <span className="font-mono font-black text-orange-700">
                {infoA.puntos.toLocaleString()} pts
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline">🏆 {infoA.victorias} vic.</span>
            </div>
          </div>
        </div>

        {/* Central VS Badge */}
        <div className="flex flex-col items-center justify-center shrink-0 px-1 sm:px-3">
          <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-neutral-600 bg-neutral-100 border border-neutral-200 px-2.5 py-0.5 rounded-full shadow-2xs">
            VS
          </span>
          <span
            className={cn(
              "text-[10px] font-mono font-bold mt-1 px-1.5 py-0.5 rounded",
              totalPointsDiff > 0
                ? "text-orange-800 bg-orange-50 border border-orange-200"
                : totalPointsDiff < 0
                ? "text-purple-800 bg-purple-50 border border-purple-200"
                : "text-neutral-600 bg-neutral-100"
            )}
          >
            {totalPointsDiff > 0
              ? `+${totalPointsDiff.toLocaleString()} A`
              : totalPointsDiff < 0
              ? `+${Math.abs(totalPointsDiff).toLocaleString()} B`
              : "Empate"}
          </span>
        </div>

        {/* Ciclista B (Morado) */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 justify-end text-right">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 justify-end flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-800 px-1.5 py-0.2 rounded">
                B
              </span>
              <span className="font-black text-sm sm:text-base text-neutral-900 truncate">
                {infoB.name}
              </span>
            </div>
            <div className="text-[11px] text-neutral-500 truncate flex items-center justify-end gap-1.5 mt-0.5">
              <span className="hidden sm:inline">🏆 {infoB.victorias} vic.</span>
              <span className="hidden sm:inline">•</span>
              <span className="font-mono font-black text-purple-700">
                {infoB.puntos.toLocaleString()} pts
              </span>
              <span>•</span>
              <span className="font-medium">{infoB.proTeam}</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-purple-800 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs">
            {infoB.flag || "B"}
          </div>
        </div>
      </div>
    </div>
  );
};
