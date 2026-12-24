import React from "react";
import { ManagerAchievementsProfile } from "../../lib/achievements/types";
import { formatPoints, formatTeamWithOrder } from "../../lib/formatters";
import { PixelBadgeShield, PixelCyclistEmblem } from "../ui/PixelArtIcons";
import { AchievementPixelIcon, RARITY_META } from "./AchievementPixelIcon";
import { AchievementTooltip } from "./AchievementTooltip";
import { cn } from "../../lib/utils";

interface AchievementShowcaseCardProps {
  profile: ManagerAchievementsProfile;
  season: string;
  isMyTeam?: boolean;
}

/**
 * Broadcast dark-carbon collectible trophy case card designed for high-res PNG capture
 * and primary visual hero display in the Achievements Album.
 */
export const AchievementShowcaseCard = React.forwardRef<
  HTMLDivElement,
  AchievementShowcaseCardProps
>(function AchievementShowcaseCard({ profile, season, isMyTeam = false }, ref) {
  const unlockedList = profile.achievements.filter((a) => a.unlocked);
  const rarityTotals = profile.achievements.reduce(
    (acc, a) => {
      acc[a.rarity] += 1;
      return acc;
    },
    { legendary: 0, epic: 0, rare: 0, common: 0 }
  );

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#12151d] via-[#171b24] to-[#191612] text-slate-100 border border-white/10 p-5 sm:p-7 select-none shadow-lg"
    >
      {/* Top Grand Tour cycling jersey stripe */}
      <div className="cycling-jersey-stripe absolute top-0 left-0 right-0 h-1.5" />

      {/* Subtle gold radial highlight */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 86% 14%, rgba(250, 204, 21, 0.18), transparent 50%)",
        }}
      />

      <div className="relative z-10 space-y-6">
        {/* Top Metadata & Identity */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center shrink-0">
              <PixelBadgeShield className="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300 font-semibold">
                <span>Vitrina de Logros · Temporada {season}</span>
                {isMyTeam && (
                  <>
                    <span aria-hidden="true" className="text-slate-500">
                      ·
                    </span>
                    <span className="text-amber-200">Mi Equipo</span>
                  </>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight truncate mt-0.5">
                {formatTeamWithOrder(profile.teamName, profile.order)}
              </h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 mt-1">
                <span>Mánager: {profile.managerName}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-200 font-semibold">
                  {profile.collectorTitle}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {profile.rank}º general ({formatPoints(profile.points, true)})
                </span>
              </div>
            </div>
          </div>

          {/* Prestige XP & Completion Counter */}
          <div className="flex md:flex-col items-baseline md:items-end justify-between gap-1 shrink-0">
            <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-amber-300 leading-none">
              {profile.totalXp}{" "}
              <span className="text-sm font-bold text-amber-200/80">XP</span>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-300">
              {profile.unlockedCount} / {profile.totalCount} medallas ({profile.completionPct}%)
            </div>
          </div>
        </div>

        {/* Completion Progress Bar + Rarity Tally */}
        <div className="space-y-3">
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.max(profile.unlockedCount > 0 ? 4 : 0, profile.completionPct)}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
              <span className="text-amber-300 font-semibold">
                Leyenda: {profile.rarityCounts.legendary}/{rarityTotals.legendary}
              </span>
              <span className="text-purple-300 font-semibold">
                Épico: {profile.rarityCounts.epic}/{rarityTotals.epic}
              </span>
              <span className="text-sky-300 font-semibold">
                Raro: {profile.rarityCounts.rare}/{rarityTotals.rare}
              </span>
              <span className="text-emerald-300 font-semibold">
                Común: {profile.rarityCounts.common}/{rarityTotals.common}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              Máx. temporada: {profile.maxXp} XP
            </span>
          </div>
        </div>

        {/* Trophy Shelf Grid (All 20 Pixel Medals — Lit for Unlocked, Silhouette for Locked) */}
        <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
          {profile.achievements.map((ach) => {
            const rMeta = RARITY_META[ach.rarity];
            return (
              <AchievementTooltip key={ach.id} achievement={ach} className="h-full">
                <div
                  tabIndex={0}
                  className={cn(
                    "h-full rounded-xl border p-2.5 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-help outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60",
                    ach.unlocked
                      ? "bg-white/[0.06] border-white/15 hover:bg-white/[0.11] hover:border-amber-300/40"
                      : "bg-white/[0.015] border-white/[0.06] opacity-40 grayscale hover:opacity-75 hover:grayscale-0"
                  )}
                >
                  <AchievementPixelIcon icon={ach.icon} className="w-7 h-7" />
                  <span
                    className={cn(
                      "text-[10px] font-bold leading-tight line-clamp-2",
                      ach.unlocked ? rMeta.darkTextClass : "text-slate-500"
                    )}
                  >
                    {ach.title}
                  </span>
                </div>
              </AchievementTooltip>
            );
          })}
        </div>

        {/* Highlighted Unlocked Proof Strip */}
        {unlockedList.length > 0 && (
          <div className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-2 min-w-0">
              <PixelCyclistEmblem className="w-4 h-4 shrink-0" title="" />
              <span className="truncate text-slate-300">
                Último hito destacado:{" "}
                <strong className="text-white">{unlockedList[0].title}</strong> —{" "}
                {unlockedList[0].proofText}
              </span>
            </div>
            <span className="font-mono shrink-0">Fantasy Ciclismo HLG</span>
          </div>
        )}
      </div>
    </div>
  );
});
