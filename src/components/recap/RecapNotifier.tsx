import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import {
  formatRecapTemplate,
  sendBrowserRecapNotification,
  useRecapVisibility,
} from "../../lib/config/recapConfig";

const NOTIFIED_STORAGE_KEY = "fantasy_hlg_recap_notified_v1";

function hasNotified(cycleToken: string): boolean {
  try {
    const raw = window.localStorage.getItem(NOTIFIED_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.includes(cycleToken);
  } catch {
    return false;
  }
}

function recordNotified(cycleToken: string): void {
  try {
    const raw = window.localStorage.getItem(NOTIFIED_STORAGE_KEY);
    const prev: string[] = raw ? JSON.parse(raw) : [];
    const next = Array.from(
      new Set([...(Array.isArray(prev) ? prev : []), cycleToken])
    ).slice(-20);
    window.localStorage.setItem(NOTIFIED_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function RecapNotifier() {
  const navigate = useNavigate();
  const location = useLocation();
  const selectedSeason = useDataStore((s) => s.selectedSeason);
  const hasLeaderboardData = useComputedStore(
    (s) => (s.leaderboard?.length || 0) > 0
  );
  const { config, availability, isConfigLoaded } = useRecapVisibility();
  const firedInSessionRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isConfigLoaded || !availability.isSeasonRecapVisible || !hasLeaderboardData) {
      return;
    }

    // Do not interrupt admins while they are inside the /admin panel
    if (location.pathname.startsWith("/admin")) {
      return;
    }

    const searchParams = new URLSearchParams(location.search);
    const isAlreadyOnRecap =
      location.pathname.startsWith("/season") &&
      searchParams.get("seasonSubTab") === "recap";

    const cycleToken = `${selectedSeason}_${availability.cycleKey}_v${config.announcementVersion}`;

    if (isAlreadyOnRecap) {
      recordNotified(cycleToken);
      firedInSessionRef.current.add(cycleToken);
      return;
    }

    if (
      firedInSessionRef.current.has(cycleToken) ||
      hasNotified(cycleToken)
    ) {
      return;
    }

    if (!config.enableToastNotification && !config.enableBrowserNotification) {
      return;
    }

    firedInSessionRef.current.add(cycleToken);
    recordNotified(cycleToken);

    const title = formatRecapTemplate(config.bannerTitle, selectedSeason);
    const body = formatRecapTemplate(config.bannerMessage, selectedSeason);

    if (config.enableToastNotification) {
      toast(title, {
        description: body,
        duration: 9000,
        action: {
          label: "Abrir Recap",
          onClick: () => navigate("/season?seasonSubTab=recap"),
        },
      });
    }

    if (config.enableBrowserNotification) {
      sendBrowserRecapNotification(title, body, () => {
        navigate("/season?seasonSubTab=recap");
      });
    }
  }, [
    isConfigLoaded,
    availability.isSeasonRecapVisible,
    availability.cycleKey,
    hasLeaderboardData,
    selectedSeason,
    config.announcementVersion,
    config.bannerTitle,
    config.bannerMessage,
    config.enableToastNotification,
    config.enableBrowserNotification,
    location.pathname,
    location.search,
    navigate,
  ]);

  return null;
}
