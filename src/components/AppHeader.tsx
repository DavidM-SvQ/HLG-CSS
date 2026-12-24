import React, { useMemo } from "react";
import {
  Clock,
  LogOut,
  LogIn,
  RefreshCw,
  WifiOff,
} from "lucide-react";
import { cn } from "../lib/utils";
import { useAuth } from "../lib/auth/AuthContext";
import { useDataStore } from "../lib/stores/useDataStore";
import { useTheme } from "../lib/theme/ThemeContext";
import {
  PixelCyclistEmblem,
  PixelCalendar,
  PixelMagnifier,
  PixelSun,
  PixelMoon,
  PixelEye,
  PixelSliders,
} from "./ui/PixelArtIcons";
import { MyTeamSelector } from "./MyTeamSelector";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { useShallow } from "zustand/react/shallow";

interface AppHeaderProps {
  view: "public" | "admin";
  setView: (view: "public" | "admin") => void;
  lastUpdated: Date | null;
  onOpenSearch?: () => void;
}

const ICON_BTN_BASE =
  "inline-flex items-center justify-center w-8 h-8 md:w-9 md:h-9 rounded-lg border border-slate-200/90 dark:border-[#343b4a] bg-slate-100/90 dark:bg-[#242934] text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-[#2e3442] hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer shrink-0";

export function AppHeader({
  view,
  setView,
  lastUpdated,
  onOpenSearch,
}: AppHeaderProps) {
  const {
    user,
    isAdmin,
    isSupabaseConfigured,
    handleLogin,
    handleLogout,
    isLoggingIn,
  } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const {
    selectedSeason,
    setSelectedSeason,
    availableSeasons,
    activeSeason,
    seasonOptions,
    syncStatus,
  } = useDataStore(
    useShallow((s) => ({
      selectedSeason: s.selectedSeason,
      setSelectedSeason: s.setSelectedSeason,
      availableSeasons: s.availableSeasons,
      activeSeason: s.activeSeason,
      seasonOptions: s.seasonOptions,
      syncStatus: s.syncStatus,
    }))
  );

  const visibleOptions = useMemo(() => {
    const visible = seasonOptions?.filter((o) => o.visible);
    if (visible && visible.length > 0) {
      if (!visible.some((o) => o.id === selectedSeason)) {
        const match = seasonOptions.find((o) => o.id === selectedSeason);
        if (match) {
          return [...visible, match];
        }
        return [
          ...visible,
          { id: selectedSeason, label: selectedSeason, visible: true },
        ];
      }
      return visible;
    }
    return availableSeasons.map((s) => ({
      id: s,
      label: s === activeSeason ? `${s} (En curso)` : `${s} (Histórico)`,
      visible: true,
    }));
  }, [seasonOptions, availableSeasons, activeSeason, selectedSeason]);

  const isSyncing = syncStatus === "checking" || syncStatus === "syncing";
  const isOffline = syncStatus === "offline";
  const userDisplayName = user?.user_metadata?.full_name || user?.email || "Usuario";

  return (
    <header className="bg-white/90 dark:bg-[#171a21]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-[#2a2f3b] sticky top-0 z-40 transition-colors shadow-2xs">
      {/* Subtle 3px Grand Tour cycling jersey accent bar */}
      <div className="cycling-jersey-stripe h-[3px] w-full" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-2.5 md:py-3 flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5">
        {/* Brand + Status */}
        <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
          <div className="bg-amber-50 dark:bg-[#242934] border border-amber-300/80 dark:border-amber-400/35 p-1.5 rounded-xl shrink-0 shadow-2xs flex items-center justify-center">
            <PixelCyclistEmblem
              className="w-7 h-7"
              title="Fantasy Ciclismo HLG"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base md:text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-50 truncate">
                Fantasy Ciclismo HLG
              </h1>
              {selectedSeason !== activeSeason && (
                <span className="hidden sm:inline-flex items-center text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-sm bg-amber-100 dark:bg-amber-400/20 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-400/30 shrink-0">
                  Histórico {selectedSeason}
                </span>
              )}
            </div>
            <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 mt-0.5">
              <span
                className={cn(
                  "text-[9px] md:text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0",
                  view === "admin"
                    ? "bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300"
                    : "bg-slate-100 dark:bg-[#242934] text-slate-700 dark:text-slate-300"
                )}
              >
                {view === "admin" ? "Panel de Control" : "Cuaderno de Ruta"}
              </span>
              {lastUpdated && (
                <span className="text-[10px] md:text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 min-w-0 tabular-nums">
                  <Clock className="w-2.5 h-2.5 md:w-3 md:h-3 shrink-0" />
                  <span className="truncate">
                    Act: {lastUpdated.toLocaleDateString()}{" "}
                    {lastUpdated.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </span>
              )}
              {isSyncing && (
                <span
                  className="inline-flex items-center gap-1 text-[10px] md:text-xs font-medium text-amber-700 dark:text-amber-400"
                  role="status"
                  aria-live="polite"
                >
                  <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
                  <span className="hidden sm:inline">Sincronizando...</span>
                </span>
              )}
              {!isSyncing && isOffline && (
                <span
                  className="inline-flex items-center gap-1 text-[10px] md:text-xs font-medium text-slate-500 dark:text-slate-400"
                  title="Mostrando datos guardados en caché local"
                >
                  <WifiOff className="w-3 h-3 shrink-0" />
                  <span className="hidden sm:inline">Caché local</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Compact Icon-Only Action Bar + Season Selector */}
        <div className="flex items-center justify-end gap-1.5 md:gap-2 w-full md:w-auto shrink-0">
          {/* Season Selector (compact, always visible) */}
          <div
            className="flex items-center gap-1.5 h-8 md:h-9 bg-slate-100/90 dark:bg-[#242934] border border-slate-200/90 dark:border-[#343b4a] rounded-lg px-2 md:px-2.5 shrink-0"
            title="Cambiar temporada"
          >
            <PixelCalendar className="w-4 h-4 shrink-0" />
            <select
              value={selectedSeason}
              onChange={(e) =>
                setSelectedSeason(e.target.value, isSupabaseConfigured)
              }
              aria-label="Seleccionar temporada"
              className="bg-transparent text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer pr-0.5 max-w-[130px] sm:max-w-[175px] truncate"
            >
              {visibleOptions.map((opt) => (
                <option
                  key={opt.id}
                  value={opt.id}
                  className="bg-white dark:bg-[#1a1d24] text-slate-900 dark:text-slate-100"
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* My Team Selector (Star icon + portal dropdown) */}
          <MyTeamSelector />

          {/* Global Search Trigger (Search icon) */}
          {onOpenSearch && (
            <Tooltip>
              <TooltipTrigger
                type="button"
                onClick={onOpenSearch}
                aria-label="Buscador global (Ctrl+K)"
                className={ICON_BTN_BASE}
              >
                <PixelMagnifier className="w-4 h-4" />
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <span>Buscador global (Ctrl+K)</span>
              </TooltipContent>
            </Tooltip>
          )}

          {/* Theme Toggle (Sun / Moon icon) */}
          <Tooltip>
            <TooltipTrigger
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              className={cn(
                ICON_BTN_BASE,
                isDark && "text-amber-300 dark:text-amber-300"
              )}
            >
              {isDark ? (
                <PixelSun className="w-4 h-4" />
              ) : (
                <PixelMoon className="w-4 h-4" />
              )}
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <span>{isDark ? "Modo claro" : "Modo oscuro"}</span>
            </TooltipContent>
          </Tooltip>

          {/* Admin View Switcher (compact icon pair) */}
          {isAdmin && (
            <nav
              aria-label="Cambiar vista"
              className="inline-flex items-center h-8 md:h-9 bg-slate-100/90 dark:bg-[#242934] border border-slate-200/90 dark:border-[#343b4a] p-0.5 rounded-lg shrink-0 gap-0.5"
            >
              <Tooltip>
                <TooltipTrigger
                  type="button"
                  onClick={() => setView("public")}
                  aria-label="Vista Pública"
                  aria-pressed={view === "public"}
                  className={cn(
                    "inline-flex items-center justify-center w-7 h-7 md:w-8 md:h-7.5 rounded-md transition-all cursor-pointer",
                    view === "public"
                      ? "bg-white dark:bg-[#1a1d24] shadow-xs text-slate-900 dark:text-amber-300"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                >
                  <PixelEye className="w-4 h-4" />
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <span>Vista Pública</span>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  type="button"
                  onClick={() => setView("admin")}
                  aria-label="Panel de Control (Admin)"
                  aria-pressed={view === "admin"}
                  className={cn(
                    "inline-flex items-center justify-center w-7 h-7 md:w-8 md:h-7.5 rounded-md transition-all cursor-pointer",
                    view === "admin"
                      ? "bg-white dark:bg-[#1a1d24] shadow-xs text-purple-700 dark:text-purple-300"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                >
                  <PixelSliders className="w-4 h-4" />
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <span>Panel de Administración</span>
                </TooltipContent>
              </Tooltip>
            </nav>
          )}

          {/* User Avatar + Auth Icon */}
          {user ? (
            <div className="flex items-center gap-1.5 shrink-0">
              {user.user_metadata?.avatar_url && (
                <Tooltip>
                  <TooltipTrigger
                    type="button"
                    aria-label={`${userDisplayName} (${isAdmin ? "Administrador" : "Jugador"})`}
                    className="rounded-full shrink-0 focus:outline-none"
                  >
                    <img
                      src={user.user_metadata.avatar_url}
                      alt=""
                      className="w-8 h-8 md:w-9 md:h-9 rounded-full border border-slate-200 dark:border-[#343b4a]"
                      referrerPolicy="no-referrer"
                    />
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    <span>
                      {userDisplayName} · {isAdmin ? "Administrador" : "Jugador"}
                    </span>
                  </TooltipContent>
                </Tooltip>
              )}
              <Tooltip>
                <TooltipTrigger
                  type="button"
                  onClick={handleLogout}
                  aria-label="Cerrar sesión"
                  className={cn(
                    ICON_BTN_BASE,
                    "hover:text-rose-600 dark:hover:text-rose-400"
                  )}
                >
                  <LogOut className="w-4 h-4" />
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <span>Cerrar sesión ({userDisplayName})</span>
                </TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <Tooltip>
              <TooltipTrigger
                type="button"
                onClick={handleLogin}
                disabled={isLoggingIn}
                aria-label={isLoggingIn ? "Conectando..." : "Iniciar sesión"}
                className={cn(
                  "inline-flex items-center justify-center w-8 h-8 md:w-9 md:h-9 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 transition-all shadow-2xs cursor-pointer shrink-0",
                  isLoggingIn && "opacity-50 cursor-not-allowed"
                )}
              >
                {isLoggingIn ? (
                  <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <span>{isLoggingIn ? "Conectando..." : "Iniciar sesión"}</span>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </header>
  );
}
