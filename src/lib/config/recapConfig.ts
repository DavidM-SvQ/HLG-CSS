import { useEffect, useMemo, useState } from "react";
import { useDataStore } from "../stores/useDataStore";
import type { ConfigItemRow } from "../types";

export const RECAP_CONFIG_KEY = "recap_visibility_config";

export type RecapVisibilityMode =
  | "auto_december"
  | "custom_window"
  | "always_visible"
  | "always_hidden";

export interface RecapVisibilityConfig {
  mode: RecapVisibilityMode;
  startMonth: number; // 1-12
  startDay: number; // 1-31
  endMonth: number; // 1-12
  endDay: number; // 1-31
  raceRecapAlwaysVisible: boolean;
  showWebBanner: boolean;
  bannerTitle: string;
  bannerMessage: string;
  enableToastNotification: boolean;
  enableBrowserNotification: boolean;
  announcementVersion: string;
}

export const DEFAULT_RECAP_CONFIG: RecapVisibilityConfig = {
  mode: "auto_december",
  startMonth: 12,
  startDay: 1,
  endMonth: 12,
  endDay: 31,
  raceRecapAlwaysVisible: true,
  showWebBanner: true,
  bannerTitle: "¡Ya está disponible el Recap Visual de la Temporada {season}!",
  bannerMessage:
    "Revive el podio, el MVP, los robos del draft y descarga tu tarjeta personalizada para compartir.",
  enableToastNotification: true,
  enableBrowserNotification: true,
  announcementVersion: "1",
};

export const SPANISH_MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function clampDayForMonth(month: number, day: number): number {
  const m = Math.max(1, Math.min(12, Math.floor(month || 12)));
  const maxDay = DAYS_IN_MONTH[m - 1] ?? 31;
  return Math.max(1, Math.min(maxDay, Math.floor(day || 1)));
}

export function formatMonthDaySpanish(month: number, day: number): string {
  const m = Math.max(1, Math.min(12, Math.floor(month)));
  const d = clampDayForMonth(m, day);
  return `${d} de ${SPANISH_MONTHS[m - 1]}`;
}

export function formatRecapTemplate(template: string, season: string): string {
  const fallback = template?.trim() || DEFAULT_RECAP_CONFIG.bannerTitle;
  return fallback.replace(/\{season\}/gi, season || "");
}

export function parseRecapConfig(
  configData: ConfigItemRow[] | null | undefined
): RecapVisibilityConfig {
  if (!Array.isArray(configData)) return { ...DEFAULT_RECAP_CONFIG };
  const row = configData.find((item) => item?.key === RECAP_CONFIG_KEY);
  if (!row || row.value === undefined || row.value === null) {
    return { ...DEFAULT_RECAP_CONFIG };
  }

  try {
    const raw =
      typeof row.value === "string"
        ? JSON.parse(row.value)
        : (row.value as Record<string, unknown>);

    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_RECAP_CONFIG };
    }

    const validModes: RecapVisibilityMode[] = [
      "auto_december",
      "custom_window",
      "always_visible",
      "always_hidden",
    ];
    const mode: RecapVisibilityMode = validModes.includes(
      raw.mode as RecapVisibilityMode
    )
      ? (raw.mode as RecapVisibilityMode)
      : DEFAULT_RECAP_CONFIG.mode;

    const startMonth = Math.max(
      1,
      Math.min(12, Number(raw.startMonth) || DEFAULT_RECAP_CONFIG.startMonth)
    );
    const endMonth = Math.max(
      1,
      Math.min(12, Number(raw.endMonth) || DEFAULT_RECAP_CONFIG.endMonth)
    );
    const startDay = clampDayForMonth(
      startMonth,
      Number(raw.startDay) || DEFAULT_RECAP_CONFIG.startDay
    );
    const endDay = clampDayForMonth(
      endMonth,
      Number(raw.endDay) || DEFAULT_RECAP_CONFIG.endDay
    );

    return {
      mode,
      startMonth,
      startDay,
      endMonth,
      endDay,
      raceRecapAlwaysVisible:
        typeof raw.raceRecapAlwaysVisible === "boolean"
          ? raw.raceRecapAlwaysVisible
          : DEFAULT_RECAP_CONFIG.raceRecapAlwaysVisible,
      showWebBanner:
        typeof raw.showWebBanner === "boolean"
          ? raw.showWebBanner
          : DEFAULT_RECAP_CONFIG.showWebBanner,
      bannerTitle:
        typeof raw.bannerTitle === "string" && raw.bannerTitle.trim().length > 0
          ? raw.bannerTitle
          : DEFAULT_RECAP_CONFIG.bannerTitle,
      bannerMessage:
        typeof raw.bannerMessage === "string" &&
        raw.bannerMessage.trim().length > 0
          ? raw.bannerMessage
          : DEFAULT_RECAP_CONFIG.bannerMessage,
      enableToastNotification:
        typeof raw.enableToastNotification === "boolean"
          ? raw.enableToastNotification
          : DEFAULT_RECAP_CONFIG.enableToastNotification,
      enableBrowserNotification:
        typeof raw.enableBrowserNotification === "boolean"
          ? raw.enableBrowserNotification
          : DEFAULT_RECAP_CONFIG.enableBrowserNotification,
      announcementVersion:
        typeof raw.announcementVersion === "string" &&
        raw.announcementVersion.trim().length > 0
          ? raw.announcementVersion
          : DEFAULT_RECAP_CONFIG.announcementVersion,
    };
  } catch {
    return { ...DEFAULT_RECAP_CONFIG };
  }
}

export interface RecapAvailability {
  isSeasonRecapVisible: boolean;
  isRaceRecapVisible: boolean;
  statusLabel: string;
  reasonLabel: string;
  windowSummary: string;
  nextUnlockDateLabel: string | null;
  daysUntilUnlock: number | null;
  cycleKey: string;
  todayLabel: string;
}

function toMonthDayScore(month: number, day: number): number {
  return month * 100 + day;
}

function computeNextUnlock(
  now: Date,
  startMonth: number,
  startDay: number
): { label: string; daysUntil: number } {
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  let targetYear = now.getFullYear();
  let candidate = new Date(targetYear, startMonth - 1, startDay);
  if (candidate.getTime() <= todayMidnight.getTime()) {
    targetYear += 1;
    candidate = new Date(targetYear, startMonth - 1, startDay);
  }
  const diffMs = candidate.getTime() - todayMidnight.getTime();
  const daysUntil = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  return {
    label: `${formatMonthDaySpanish(startMonth, startDay)} de ${targetYear}`,
    daysUntil,
  };
}

export function evaluateRecapAvailability(
  config: RecapVisibilityConfig,
  now: Date = new Date()
): RecapAvailability {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const todayLabel = `${formatMonthDaySpanish(month, day)} de ${year}`;

  if (config.mode === "always_visible") {
    return {
      isSeasonRecapVisible: true,
      isRaceRecapVisible: true,
      statusLabel: "Visible (forzado por Admin)",
      reasonLabel: "Publicación forzada manualmente desde Zona Admin.",
      windowSummary: "Siempre visible",
      nextUnlockDateLabel: null,
      daysUntilUnlock: null,
      cycleKey: "always_visible",
      todayLabel,
    };
  }

  if (config.mode === "always_hidden") {
    return {
      isSeasonRecapVisible: false,
      isRaceRecapVisible: config.raceRecapAlwaysVisible,
      statusLabel: "Oculto (forzado por Admin)",
      reasonLabel: "Ocultado manualmente desde Zona Admin.",
      windowSummary: "Oculto manualmente",
      nextUnlockDateLabel: null,
      daysUntilUnlock: null,
      cycleKey: "always_hidden",
      todayLabel,
    };
  }

  // Determine effective calendar window
  const effStartMonth = config.mode === "auto_december" ? 12 : config.startMonth;
  const effStartDay = config.mode === "auto_december" ? 1 : config.startDay;
  const effEndMonth = config.mode === "auto_december" ? 12 : config.endMonth;
  const effEndDay = config.mode === "auto_december" ? 31 : config.endDay;

  const startScore = toMonthDayScore(effStartMonth, effStartDay);
  const endScore = toMonthDayScore(effEndMonth, effEndDay);
  const currentScore = toMonthDayScore(month, day);

  const wrapsYear = startScore > endScore;
  const isInsideWindow = wrapsYear
    ? currentScore >= startScore || currentScore <= endScore
    : currentScore >= startScore && currentScore <= endScore;

  const windowSummary =
    config.mode === "auto_december"
      ? "Todo diciembre (1 dic – 31 dic)"
      : `Del ${formatMonthDaySpanish(effStartMonth, effStartDay)} al ${formatMonthDaySpanish(
          effEndMonth,
          effEndDay
        )}`;

  const cycleStartYear =
    wrapsYear && currentScore <= endScore ? year - 1 : year;
  const cycleKey =
    config.mode === "auto_december"
      ? `dec-${year}`
      : `win-${cycleStartYear}-${String(effStartMonth).padStart(2, "0")}${String(
          effStartDay
        ).padStart(2, "0")}-${String(effEndMonth).padStart(2, "0")}${String(
          effEndDay
        ).padStart(2, "0")}`;

  if (isInsideWindow) {
    return {
      isSeasonRecapVisible: true,
      isRaceRecapVisible: true,
      statusLabel: "Visible hoy por calendario",
      reasonLabel: `Hoy (${todayLabel}) está dentro de la ventana activa (${windowSummary}).`,
      windowSummary,
      nextUnlockDateLabel: null,
      daysUntilUnlock: 0,
      cycleKey,
      todayLabel,
    };
  }

  const nextUnlock = computeNextUnlock(now, effStartMonth, effStartDay);

  return {
    isSeasonRecapVisible: false,
    isRaceRecapVisible: config.raceRecapAlwaysVisible,
    statusLabel: "Oculto hasta su fecha de apertura",
    reasonLabel: `Hoy (${todayLabel}) está fuera de ventana. Se activará el ${nextUnlock.label}.`,
    windowSummary,
    nextUnlockDateLabel: nextUnlock.label,
    daysUntilUnlock: nextUnlock.daysUntil,
    cycleKey,
    todayLabel,
  };
}

export type BrowserNotificationPermissionState =
  | NotificationPermission
  | "unsupported";

export function getBrowserNotificationPermission(): BrowserNotificationPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermissionState> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  try {
    const result = await window.Notification.requestPermission();
    return result;
  } catch {
    return window.Notification.permission;
  }
}

export function sendBrowserRecapNotification(
  title: string,
  body: string,
  onClick?: () => void
): boolean {
  if (
    typeof window === "undefined" ||
    !("Notification" in window) ||
    window.Notification.permission !== "granted"
  ) {
    return false;
  }
  try {
    const notification = new window.Notification(title, {
      body,
      tag: "fantasy-hlg-recap",
    });
    if (onClick) {
      notification.onclick = () => {
        window.focus();
        onClick();
        notification.close();
      };
    }
    return true;
  } catch {
    return false;
  }
}

const EMPTY_CONFIG: ConfigItemRow[] = [];

export function useRecapVisibility() {
  const configFile = useDataStore((s) => s.files.configuracion);
  const configData = (configFile?.data as ConfigItemRow[] | null) || EMPTY_CONFIG;
  const isConfigLoaded = configFile?.data !== null;

  // Periodic clock tick (every 60s & on tab focus) so transitions across midnight happen live
  const [clockTick, setClockTick] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setClockTick(Date.now());
    }, 60_000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        setClockTick(Date.now());
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const config = useMemo(() => parseRecapConfig(configData), [configData]);

  const availability = useMemo(
    () => evaluateRecapAvailability(config, new Date(clockTick)),
    [config, clockTick]
  );

  return {
    config,
    availability,
    isConfigLoaded,
  };
}
