import React, { useMemo } from 'react';
import { Clock, LogOut, LogIn, Calendar, Sun, Moon, RefreshCw, WifiOff } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../lib/auth/AuthContext';
import { useDataStore } from '../lib/stores/useDataStore';
import { useTheme } from '../lib/theme/ThemeContext';
import { Button } from "./ui/button";
import { PixelCyclistEmblem } from "./ui/PixelArtIcons";
import { useShallow } from "zustand/react/shallow";

interface AppHeaderProps {
  view: "public" | "admin";
  setView: (view: "public" | "admin") => void;
  lastUpdated: Date | null;
}

export function AppHeader({
  view, setView, lastUpdated
}: AppHeaderProps) {
  const { user, isAdmin, isSupabaseConfigured, handleLogin, handleLogout, isLoggingIn } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const {
    selectedSeason,
    setSelectedSeason,
    availableSeasons,
    activeSeason,
    seasonOptions,
    syncStatus,
  } = useDataStore(useShallow((s) => ({
    selectedSeason: s.selectedSeason,
    setSelectedSeason: s.setSelectedSeason,
    availableSeasons: s.availableSeasons,
    activeSeason: s.activeSeason,
    seasonOptions: s.seasonOptions,
    syncStatus: s.syncStatus,
  })));

  const visibleOptions = useMemo(() => {
    const visible = seasonOptions?.filter(o => o.visible);
    if (visible && visible.length > 0) {
      if (!visible.some(o => o.id === selectedSeason)) {
        const match = seasonOptions.find(o => o.id === selectedSeason);
        if (match) {
          return [...visible, match];
        }
        return [...visible, { id: selectedSeason, label: selectedSeason, visible: true }];
      }
      return visible;
    }
    return availableSeasons.map(s => ({
      id: s,
      label: s === activeSeason ? `${s} (En curso)` : `${s} (Histórico)`,
      visible: true
    }));
  }, [seasonOptions, availableSeasons, activeSeason, selectedSeason]);

  const isSyncing = syncStatus === "checking" || syncStatus === "syncing";
  const isOffline = syncStatus === "offline";
  
  return (
    <header className="bg-white/90 dark:bg-[#171a21]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-[#2a2f3b] sticky top-0 z-40 transition-colors shadow-2xs">
      {/* Subtle 3px Grand Tour cycling jersey accent bar */}
      <div className="cycling-jersey-stripe h-[3px] w-full" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 md:py-3.5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 md:gap-0">
        <div className="flex items-center justify-between w-full md:w-auto">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <div className="bg-amber-50 dark:bg-[#242934] border border-amber-300/80 dark:border-amber-400/35 p-1.5 rounded-xl shrink-0 shadow-2xs flex items-center justify-center">
              <PixelCyclistEmblem className="w-7 h-7" title="Fantasy Ciclismo HLG" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base md:text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-50 truncate">
                  Fantasy Ciclismo HLG
                </h1>
                {selectedSeason !== activeSeason && (
                  <span className="hidden sm:inline-flex items-center text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-sm bg-amber-100 dark:bg-amber-400/20 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-400/30">
                    Histórico {selectedSeason}
                  </span>
                )}
              </div>
              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 mt-0.5">
                <span
                  className={cn(
                    "text-[9px] md:text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0",
                    view === "admin"
                      ? "bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300"
                      : "bg-slate-100 dark:bg-[#242934] text-slate-700 dark:text-slate-300",
                  )}
                >
                  {view === "admin"
                    ? "Panel de Control"
                    : "Cuaderno de Ruta"}
                </span>
                {lastUpdated && (
                  <span className="text-[10px] md:text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 min-w-0 tabular-nums">
                    <Clock className="w-2.5 h-2.5 md:w-3 md:h-3 shrink-0" />
                    <span className="truncate">Act: {lastUpdated.toLocaleDateString()}{" "}
                    {lastUpdated.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}</span>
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
          
          <div className="flex md:hidden items-center shrink-0 ml-2 gap-1.5">
            {/* Mobile Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              title={isDark ? "Modo claro" : "Modo oscuro"}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-[#343b4a] bg-slate-100/80 dark:bg-[#242934] text-slate-700 dark:text-amber-300 hover:bg-slate-200 dark:hover:bg-[#2e3442] transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Mobile Season Selector */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] rounded-lg px-2 py-1">
              <Calendar className="w-3 h-3 text-slate-500 dark:text-slate-400 shrink-0" />
              <select
                value={selectedSeason}
                onChange={(e) => setSelectedSeason(e.target.value, isSupabaseConfigured)}
                aria-label="Seleccionar temporada"
                className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer max-w-[115px] truncate"
              >
                {visibleOptions.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-white dark:bg-[#1a1d24] text-slate-900 dark:text-slate-100">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <Button variant="ghost" size="icon"
                onClick={handleLogout}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-[#242934] rounded-lg text-slate-500 dark:text-slate-400 transition-colors"
                title="Cerrar Sesión"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            ) : (
              <Button variant="default" size="sm"
                onClick={handleLogin}
                disabled={isLoggingIn}
                className={cn(
                  "flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-2xs",
                  isLoggingIn ? "opacity-50 cursor-not-allowed" : ""
                )}
              >
                {isLoggingIn ? (
                  <div className="w-3 h-3 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                <span className="leading-none">Entrar</span>
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center w-full md:w-auto justify-between md:justify-end gap-2.5 overflow-x-auto pb-0.5 md:pb-0">
          {/* Desktop Season Selector */}
          <div className="hidden md:flex items-center gap-1.5 bg-slate-100 dark:bg-[#242934] border border-slate-200/90 dark:border-[#343b4a] rounded-lg px-2.5 py-1.5 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Temp:</span>
            <select
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(e.target.value, isSupabaseConfigured)}
              aria-label="Seleccionar temporada"
              className="bg-transparent text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer pr-1 max-w-[200px]"
            >
              {visibleOptions.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-white dark:bg-[#1a1d24] text-slate-900 dark:text-slate-100">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Desktop Theme Toggle Switch */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            title={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-[#343b4a] bg-slate-100/90 dark:bg-[#242934] text-slate-700 dark:text-amber-300 hover:bg-slate-200/80 dark:hover:bg-[#2e3442] text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? "Claro" : "Oscuro"}</span>
          </button>

          {isAdmin && (
            <nav
              aria-label="Cambiar vista"
              className="flex items-center bg-slate-100 dark:bg-[#242934] border border-slate-200/70 dark:border-[#343b4a] p-1 rounded-lg w-full md:w-auto shrink-0 gap-0.5"
            >
              <button
                type="button"
                onClick={() => setView("public")}
                className={cn(
                  "px-3 py-1 text-xs font-semibold rounded-md transition-all flex-1 md:flex-none text-center cursor-pointer",
                  view === "public"
                    ? "bg-white dark:bg-[#1a1d24] shadow-xs text-slate-900 dark:text-amber-300"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200",
                )}
              >
                Público
              </button>
              <button
                type="button"
                onClick={() => setView("admin")}
                className={cn(
                  "px-3 py-1 text-xs font-semibold rounded-md transition-all flex-1 md:flex-none text-center cursor-pointer",
                  view === "admin"
                    ? "bg-white dark:bg-[#1a1d24] shadow-xs text-purple-700 dark:text-purple-300"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200",
                )}
              >
                Admin
              </button>
            </nav>
          )}

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {user ? (
              <div className="flex items-center gap-2.5">
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-none">
                    {user.user_metadata?.full_name || user.email}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {isAdmin ? "Administrador" : "Jugador"}
                  </p>
                </div>
                {user.user_metadata?.avatar_url && (
                  <img
                    src={user.user_metadata.avatar_url}
                    alt=""
                    className="w-8 h-8 rounded-full border border-slate-200 dark:border-[#343b4a]"
                    referrerPolicy="no-referrer"
                  />
                )}
                <Button variant="ghost" size="sm"
                  onClick={handleLogout}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-[#242934] rounded-lg text-slate-500 dark:text-slate-400 transition-colors"
                  title="Cerrar Sesión"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            ) : (
            <Button variant="default" size="sm"
              onClick={handleLogin}
              disabled={isLoggingIn}
              className={cn(
                "flex items-center gap-2 bg-slate-900 hover:bg-slate-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 border-transparent px-3.5 py-2 rounded-lg text-xs font-bold transition-all shadow-2xs",
                isLoggingIn ? "opacity-50 cursor-not-allowed" : "",
              )}
            >
              {isLoggingIn ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                  <span>Conectando...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Iniciar Sesión</span>
                </>
              )}
            </Button>
          )}
        </div>
        </div>
      </div>
    </header>
  );
}
