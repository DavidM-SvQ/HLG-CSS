import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useLeagueAchievements } from "../../lib/achievements/useLeagueAchievements";
import { normalizeTeamIdentifier } from "../../lib/stores/useMyTeamStore";
import { PixelBadgeShield } from "../ui/PixelArtIcons";
import { AchievementPixelIcon, RARITY_META } from "./AchievementPixelIcon";
import { AchievementTooltip } from "./AchievementTooltip";
import { cn } from "../../lib/utils";

interface TeamAchievementsStripProps {
  selectedTeam: string;
}

export const TeamAchievementsStrip: React.FC<TeamAchievementsStripProps> = ({
  selectedTeam,
}) => {
  const navigate = useNavigate();
  const report = useLeagueAchievements();

  const profile = useMemo(() => {
    if (!selectedTeam || report.profiles.length === 0) return null;
    const norm = normalizeTeamIdentifier(selectedTeam);
    return (
      report.profiles.find(
        (p) =>
          normalizeTeamIdentifier(p.teamName) === norm ||
          normalizeTeamIdentifier(p.managerName) === norm
      ) || null
    );
  }, [selectedTeam, report.profiles]);

  if (!profile) return null;

  const unlocked = profile.achievements.filter((a) => a.unlocked);

  return (
    <div className="mb-8 rounded-2xl border border-slate-200 dark:border-[#2f3644] bg-slate-50/70 dark:bg-[#15181e] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-400/15 border border-amber-200/80 dark:border-amber-400/30 flex items-center justify-center shrink-0">
            <PixelBadgeShield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">
              Logros Pixel Art · {profile.collectorTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
              {profile.unlockedCount}/{profile.totalCount} desbloqueados ({profile.completionPct}%) ·{" "}
              <span className="font-bold text-amber-700 dark:text-amber-300">
                {profile.totalXp} XP
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            navigate(
              `/season?seasonSubTab=logros&manager=${encodeURIComponent(
                profile.teamName
              )}`
            )
          }
          className="copy-button-ignore inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#343b4a] bg-white dark:bg-[#1a1d24] hover:bg-slate-100 dark:hover:bg-[#242934] text-xs font-bold text-slate-700 dark:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Ver álbum completo
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {unlocked.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {unlocked.map((ach) => {
            const rMeta = RARITY_META[ach.rarity];
            return (
              <AchievementTooltip key={ach.id} achievement={ach}>
                <div
                  tabIndex={0}
                  className={cn(
                    "rounded-xl border p-2.5 flex items-center gap-2.5 min-w-0 cursor-help transition-transform hover:-translate-y-0.5 outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50",
                    rMeta.frameClass
                  )}
                >
                  <AchievementPixelIcon icon={ach.icon} className="w-6 h-6 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {ach.title}
                    </div>
                    <div className={cn("text-[10px] font-semibold", rMeta.textClass)}>
                      {rMeta.label} · +{ach.xp}
                    </div>
                  </div>
                </div>
              </AchievementTooltip>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Todavía sin insignias desbloqueadas en esta temporada. Abre el álbum para ver qué medallas estás más cerca de conseguir.
        </p>
      )}
    </div>
  );
};
