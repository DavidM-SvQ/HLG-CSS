import { useCallback, useMemo } from "react";
import { create } from "zustand";
import { normalizeStr } from "../data-processing";
import { useComputedStore } from "./useComputedStore";

const STORAGE_KEY = "hlg_my_team_v1";

interface PersistedMyTeam {
  favoriteTeamName: string | null;
  panelCollapsed: boolean;
}

function readPersistedState(): PersistedMyTeam {
  try {
    if (typeof window === "undefined") {
      return { favoriteTeamName: null, panelCollapsed: false };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { favoriteTeamName: null, panelCollapsed: false };
    const parsed = JSON.parse(raw);
    return {
      favoriteTeamName:
        typeof parsed?.favoriteTeamName === "string" && parsed.favoriteTeamName.trim()
          ? parsed.favoriteTeamName.trim()
          : null,
      panelCollapsed: Boolean(parsed?.panelCollapsed),
    };
  } catch {
    return { favoriteTeamName: null, panelCollapsed: false };
  }
}

function writePersistedState(state: PersistedMyTeam) {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

interface MyTeamStore {
  favoriteTeamName: string | null;
  panelCollapsed: boolean;
  setFavoriteTeam: (teamName: string | null) => void;
  clearFavoriteTeam: () => void;
  togglePanelCollapsed: () => void;
  setPanelCollapsed: (collapsed: boolean) => void;
}

const initial = readPersistedState();

export const useMyTeamStore = create<MyTeamStore>((set, get) => ({
  favoriteTeamName: initial.favoriteTeamName,
  panelCollapsed: initial.panelCollapsed,

  setFavoriteTeam: (teamName) => {
    const cleaned = teamName && teamName.trim() ? teamName.trim() : null;
    const nextCollapsed = cleaned ? false : get().panelCollapsed;
    writePersistedState({
      favoriteTeamName: cleaned,
      panelCollapsed: nextCollapsed,
    });
    set({ favoriteTeamName: cleaned, panelCollapsed: nextCollapsed });
  },

  clearFavoriteTeam: () => {
    writePersistedState({
      favoriteTeamName: null,
      panelCollapsed: false,
    });
    set({ favoriteTeamName: null, panelCollapsed: false });
  },

  togglePanelCollapsed: () => {
    const next = !get().panelCollapsed;
    writePersistedState({
      favoriteTeamName: get().favoriteTeamName,
      panelCollapsed: next,
    });
    set({ panelCollapsed: next });
  },

  setPanelCollapsed: (collapsed) => {
    writePersistedState({
      favoriteTeamName: get().favoriteTeamName,
      panelCollapsed: collapsed,
    });
    set({ panelCollapsed: collapsed });
  },
}));

/**
 * Strips draft-order bracket suffixes like " [#3]" or " [12]" before normalizing
 * so team names match reliably across Leaderboard, Startlist, Previa xPts, Race & H2H views.
 */
export function normalizeTeamIdentifier(raw: string | null | undefined): string {
  if (!raw) return "";
  const stripped = String(raw).replace(/\s*\[#?\d+\]\s*$/u, "").trim();
  return normalizeStr(stripped);
}

/**
 * Checks whether any of the provided candidate team/manager identifiers matches the user's favorite team.
 */
export function isFavoriteTeamMatch(
  favoriteTeamName: string | null | undefined,
  ...candidates: Array<string | null | undefined>
): boolean {
  const target = normalizeTeamIdentifier(favoriteTeamName);
  if (!target) return false;
  return candidates.some((c) => {
    const norm = normalizeTeamIdentifier(c);
    return norm.length > 0 && norm === target;
  });
}

/**
 * Hook that resolves both the favorite team's display name (Nombre_Equipo) and its manager
 * handle (Nombre_TG / jugador) via playerTeamMap so tables match reliably regardless of which
 * identifier column they store.
 */
export function useIsMyTeam() {
  const favoriteTeamName = useMyTeamStore((s) => s.favoriteTeamName);
  const playerTeamMap = useComputedStore((s) => s.playerTeamMap);

  const matchSet = useMemo(() => {
    const set = new Set<string>();
    const target = normalizeTeamIdentifier(favoriteTeamName);
    if (!target) return set;
    set.add(target);

    if (playerTeamMap) {
      Object.entries(playerTeamMap).forEach(([jugador, equipo]) => {
        const normJ = normalizeTeamIdentifier(jugador);
        const normE = normalizeTeamIdentifier(equipo);
        if ((normE && normE === target) || (normJ && normJ === target)) {
          if (normJ) set.add(normJ);
          if (normE) set.add(normE);
        }
      });
    }
    return set;
  }, [favoriteTeamName, playerTeamMap]);

  return useCallback(
    (...candidates: Array<string | null | undefined>): boolean => {
      if (matchSet.size === 0) return false;
      return candidates.some((c) => {
        const norm = normalizeTeamIdentifier(c);
        return norm.length > 0 && matchSet.has(norm);
      });
    },
    [matchSet]
  );
}

/** Shared Tailwind classes for highlighting favorite team/cyclist rows in tables (Light & Dark mode). */
export const MY_TEAM_ROW_CLASS =
  "bg-amber-100/80 dark:bg-amber-400/20 shadow-[inset_3px_0_0_0_#f59e0b] hover:bg-amber-100 dark:hover:bg-amber-400/25";

/** Opaque amber background for sticky table cells so scrolled content doesn't bleed through. */
export const MY_TEAM_STICKY_CELL_CLASS =
  "bg-amber-100 dark:bg-[#332a14] group-hover:bg-amber-100 dark:group-hover:bg-[#3d3218]";

/** Highlight styling for team cards (e.g., Desglose por Equipo, Podium cards). */
export const MY_TEAM_CARD_CLASS =
  "ring-2 ring-amber-400/90 border-amber-400 dark:border-amber-400/75 bg-amber-50/70 dark:bg-amber-400/10";
