import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Sparkles, X, ArrowRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import {
  formatRecapTemplate,
  useRecapVisibility,
} from "../../lib/config/recapConfig";
import { PixelClapperboard } from "../ui/PixelArtIcons";

const DISMISSED_STORAGE_KEY = "fantasy_hlg_recap_banner_dismissed_v1";

function isDismissedKey(cycleToken: string): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISSED_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.includes(cycleToken);
  } catch {
    return false;
  }
}

function markDismissedKey(cycleToken: string): void {
  try {
    const raw = window.localStorage.getItem(DISMISSED_STORAGE_KEY);
    const prev: string[] = raw ? JSON.parse(raw) : [];
    const next = Array.from(new Set([...(Array.isArray(prev) ? prev : []), cycleToken])).slice(-20);
    window.localStorage.setItem(DISMISSED_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export const RecapAnnouncementBanner: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const selectedSeason = useDataStore((s) => s.selectedSeason);
  const hasLeaderboardData = useComputedStore((s) => (s.leaderboard?.length || 0) > 0);
  const { config, availability, isConfigLoaded } = useRecapVisibility();

  const cycleToken = `${selectedSeason}_${availability.cycleKey}_v${config.announcementVersion}`;
  const [dismissed, setDismissed] = useState<boolean>(() =>
    isDismissedKey(cycleToken)
  );

  // Re-check dismissal whenever season, cycle or admin announcementVersion changes
  useEffect(() => {
    setDismissed(isDismissedKey(cycleToken));
  }, [cycleToken]);

  const searchParams = new URLSearchParams(location.search);
  const isAlreadyOnRecap =
    location.pathname.startsWith("/season") &&
    searchParams.get("seasonSubTab") === "recap";

  const shouldShow =
    isConfigLoaded &&
    availability.isSeasonRecapVisible &&
    config.showWebBanner &&
    hasLeaderboardData &&
    !isAlreadyOnRecap &&
    !dismissed;

  const title = formatRecapTemplate(config.bannerTitle, selectedSeason);
  const message = formatRecapTemplate(config.bannerMessage, selectedSeason);

  const handleOpenRecap = () => {
    markDismissedKey(cycleToken);
    setDismissed(true);
    navigate("/season?seasonSubTab=recap");
  };

  const handleDismiss = () => {
    markDismissedKey(cycleToken);
    setDismissed(true);
  };

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          key={cycleToken}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          role="region"
          aria-label="Aviso de Recap disponible"
          className="relative rounded-2xl bg-amber-50 dark:bg-amber-400/10 border border-amber-300/90 dark:border-amber-400/35 px-4 py-3.5 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-7 sm:pr-0">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1a1d24] border border-amber-300/80 dark:border-amber-400/40 flex items-center justify-center shrink-0 shadow-2xs">
                <PixelClapperboard className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <p className="text-sm font-extrabold text-slate-950 dark:text-amber-200 leading-snug">
                    {title}
                  </p>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                  {message}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenRecap}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 dark:bg-amber-400 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-300 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer shadow-2xs"
              >
                <span>Ver Recap {selectedSeason}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Cerrar aviso del Recap"
                className="hidden sm:inline-flex p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-amber-100/80 dark:hover:bg-amber-400/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile close button in top-right corner */}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Cerrar aviso del Recap"
            className="sm:hidden absolute top-2.5 right-2.5 p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-amber-100/80 dark:hover:bg-amber-400/15 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
