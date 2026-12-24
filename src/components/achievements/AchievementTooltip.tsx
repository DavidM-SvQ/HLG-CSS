import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Lock, Target, Users } from "lucide-react";
import { ManagerAchievementStatus } from "../../lib/achievements/types";
import {
  AchievementPixelIcon,
  CATEGORY_LABELS,
  RARITY_META,
} from "./AchievementPixelIcon";
import { cn } from "../../lib/utils";

interface AchievementTooltipProps {
  achievement: ManagerAchievementStatus;
  children: React.ReactElement;
  className?: string;
}

interface TooltipCoords {
  left: number;
  top: number;
  placement: "top" | "bottom";
}

const TOOLTIP_WIDTH = 304;
const VIEWPORT_PADDING = 12;

export const AchievementTooltip: React.FC<AchievementTooltipProps> = ({
  achievement,
  children,
  className,
}) => {
  const triggerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  const computeCoords = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const estimatedHeight = 230;
    const spaceAbove = rect.top;
    const spaceBelow = vh - rect.bottom;
    const placement: "top" | "bottom" =
      spaceAbove >= estimatedHeight || spaceAbove >= spaceBelow ? "top" : "bottom";

    const centerX = rect.left + rect.width / 2;
    const rawLeft = centerX - TOOLTIP_WIDTH / 2;
    const clampedLeft = Math.max(
      VIEWPORT_PADDING,
      Math.min(vw - TOOLTIP_WIDTH - VIEWPORT_PADDING, rawLeft)
    );

    const top = placement === "top" ? rect.top - 10 : rect.bottom + 10;

    setCoords({ left: clampedLeft, top, placement });
  }, []);

  const handleOpen = useCallback(() => {
    computeCoords();
    setOpen(true);
  }, [computeCoords]);

  const handleClose = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => computeCoords();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open, computeCoords]);

  const rMeta = RARITY_META[achievement.rarity];
  const holdersPct =
    achievement.totalManagers > 0
      ? Math.round((achievement.holdersCount / achievement.totalManagers) * 100)
      : 0;

  return (
    <div
      ref={triggerRef}
      onMouseEnter={handleOpen}
      onMouseLeave={handleClose}
      onFocus={handleOpen}
      onBlur={handleClose}
      className={cn("relative", className)}
    >
      {children}

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: "fixed",
              left: coords.left,
              top: coords.top,
              width: TOOLTIP_WIDTH,
              transform:
                coords.placement === "top"
                  ? "translateY(-100%)"
                  : "translateY(0)",
            }}
            className="pointer-events-none z-[130] rounded-2xl border border-slate-200 dark:border-[#343b4a] bg-white/98 dark:bg-[#14171f]/98 text-slate-900 dark:text-slate-100 shadow-2xl backdrop-blur-xs p-3.5 space-y-2.5 animate-in fade-in duration-100"
          >
            {/* Header */}
            <div className="flex items-start gap-2.5">
              <div
                className={cn(
                  "w-10 h-10 rounded-xl border flex items-center justify-center shrink-0",
                  achievement.unlocked
                    ? rMeta.pedestalClass
                    : "bg-slate-100 dark:bg-[#21252f] border-slate-200 dark:border-[#343b4a]"
                )}
              >
                <AchievementPixelIcon
                  icon={achievement.icon}
                  className={cn(
                    "w-6 h-6",
                    !achievement.unlocked && "opacity-45 grayscale"
                  )}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="text-xs font-extrabold text-slate-950 dark:text-white leading-tight truncate">
                    {achievement.title}
                  </h5>
                  {achievement.unlocked ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      Logrado
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
                      <Lock className="w-3 h-3" />
                      {achievement.progressPct}%
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold mt-0.5">
                  <span className={rMeta.textClass}>{rMeta.label}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono tabular-nums text-amber-700 dark:text-amber-300">
                    +{achievement.xp} XP
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500 dark:text-slate-400 truncate">
                    {CATEGORY_LABELS[achievement.category]}
                  </span>
                </div>
              </div>
            </div>

            {/* Explanation */}
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {achievement.shortDesc}
            </p>

            {/* Criterion callout */}
            <div className="rounded-xl bg-amber-50/80 dark:bg-amber-400/10 border border-amber-200/80 dark:border-amber-400/25 px-2.5 py-2 space-y-0.5">
              <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                <Target className="w-3 h-3 shrink-0" />
                Criterio para conseguirlo
              </div>
              <p className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {achievement.requirement}
              </p>
            </div>

            {/* Progress & League rarity footer */}
            <div className="pt-1.5 border-t border-slate-100 dark:border-white/10 space-y-1">
              <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 leading-snug">
                {achievement.proofText}
              </p>
              <div className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <Users className="w-3 h-3 shrink-0" />
                <span>
                  Lo tienen {achievement.holdersCount}/{achievement.totalManagers} equipos ({holdersPct}%)
                </span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
