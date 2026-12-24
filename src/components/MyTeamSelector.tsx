import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "../lib/utils";
import { useComputedStore } from "../lib/stores/useComputedStore";
import { useDataStore } from "../lib/stores/useDataStore";
import {
  useMyTeamStore,
  isFavoriteTeamMatch,
} from "../lib/stores/useMyTeamStore";
import { isNonDraftTeam } from "../lib/hooks/useHallOfFame";
import { formatNumberSpanish, getVal } from "../lib/data-processing";
import { useShallow } from "zustand/react/shallow";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { PixelStar } from "./ui/PixelArtIcons";

interface MyTeamSelectorProps {
  compact?: boolean;
}

interface SelectableTeam {
  nombreEquipo: string;
  jugador: string;
  rank: number | null;
  puntos: number | null;
}

const POPOVER_WIDTH = 304;
const VIEWPORT_MARGIN = 12;

export const MyTeamSelector: React.FC<MyTeamSelectorProps> = ({
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 64,
    left: 12,
    width: POPOVER_WIDTH,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const { favoriteTeamName, setFavoriteTeam, clearFavoriteTeam } =
    useMyTeamStore(
      useShallow((s) => ({
        favoriteTeamName: s.favoriteTeamName,
        setFavoriteTeam: s.setFavoriteTeam,
        clearFavoriteTeam: s.clearFavoriteTeam,
      }))
    );

  const leaderboard = useComputedStore((s) => s.leaderboard);
  const playerTeamMap = useComputedStore((s) => s.playerTeamMap);
  const eleccionesData = useDataStore((s) => s.files.elecciones?.data);

  const teamOptions = useMemo<SelectableTeam[]>(() => {
    const validLeaderboard = (leaderboard || [])
      .filter((p) => !isNonDraftTeam(p.jugador) && !isNonDraftTeam(p.nombreEquipo))
      .sort((a, b) => (b.puntos || 0) - (a.puntos || 0));

    if (validLeaderboard.length > 0) {
      return validLeaderboard.map((p, idx) => ({
        nombreEquipo: p.nombreEquipo || p.jugador,
        jugador: p.jugador,
        rank: idx + 1,
        puntos: p.puntos || 0,
      }));
    }

    const seen = new Map<string, SelectableTeam>();
    Object.entries(playerTeamMap || {}).forEach(([j, eq]) => {
      if (isNonDraftTeam(j) || isNonDraftTeam(eq)) return;
      const display = eq || j;
      if (!seen.has(display)) {
        seen.set(display, {
          nombreEquipo: display,
          jugador: j,
          rank: null,
          puntos: null,
        });
      }
    });

    if (seen.size === 0 && Array.isArray(eleccionesData)) {
      eleccionesData.forEach((row) => {
        const eq = String(
          getVal(row, "Nombre_Equipo") || getVal(row, "Equipo") || ""
        ).trim();
        const jug = String(
          getVal(row, "Nombre_TG") || getVal(row, "Jugador") || eq
        ).trim();
        const display = eq || jug;
        if (!display || isNonDraftTeam(display) || isNonDraftTeam(jug)) return;
        if (!seen.has(display)) {
          seen.set(display, {
            nombreEquipo: display,
            jugador: jug,
            rank: null,
            puntos: null,
          });
        }
      });
    }

    return Array.from(seen.values()).sort((a, b) =>
      a.nombreEquipo.localeCompare(b.nombreEquipo, "es")
    );
  }, [leaderboard, playerTeamMap, eleccionesData]);

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const width = Math.min(POPOVER_WIDTH, window.innerWidth - VIEWPORT_MARGIN * 2);
    const idealLeft = rect.right - width;
    const clampedLeft = Math.max(
      VIEWPORT_MARGIN,
      Math.min(idealLeft, window.innerWidth - width - VIEWPORT_MARGIN)
    );
    setCoords({
      top: rect.bottom + 8,
      left: clampedLeft,
      width,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  const handleSelect = (teamName: string) => {
    setFavoriteTeam(teamName);
    setOpen(false);
    toast.success(`"${teamName}" marcado como Mi Equipo`);
  };

  const handleClear = () => {
    clearFavoriteTeam();
    setOpen(false);
    toast.info("Seguimiento de Mi Equipo desactivado");
  };

  const tooltipLabel = favoriteTeamName
    ? `Mi Equipo: ${favoriteTeamName}`
    : "Mi Equipo (seleccionar favorito)";

  const popover =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            role="listbox"
            aria-label="Seleccionar Mi Equipo"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: coords.width,
            }}
            className="rounded-xl bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] shadow-2xl z-[100] overflow-hidden"
          >
            <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-[#262c38] bg-slate-50/90 dark:bg-[#21252f]/90">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <PixelStar className="w-4 h-4" />
                  Modo &ldquo;Mi Equipo&rdquo;
                </span>
                {favoriteTeamName && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    Quitar
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                Resalta tu equipo en todas las clasificaciones, startlists y previas xPts, y muestra tu resumen rápido de próximos convocados y puntos recientes.
              </p>
            </div>

            {teamOptions.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                No hay equipos disponibles en esta temporada todavía.
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto py-1 divide-y divide-slate-100/70 dark:divide-[#262c38]/60">
                {teamOptions.map((team) => {
                  const isSelected = isFavoriteTeamMatch(
                    favoriteTeamName,
                    team.nombreEquipo,
                    team.jugador
                  );
                  return (
                    <button
                      key={team.nombreEquipo}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(team.nombreEquipo)}
                      className={cn(
                        "w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer",
                        isSelected
                          ? "bg-amber-50/90 dark:bg-amber-400/15 text-amber-950 dark:text-amber-200 font-bold"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#242934]"
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {team.rank !== null && (
                          <span className="font-mono tabular-nums text-[10px] text-slate-400 dark:text-slate-500 w-5 shrink-0">
                            #{team.rank}
                          </span>
                        )}
                        <span className="truncate">{team.nombreEquipo}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {team.puntos !== null && (
                          <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                            {formatNumberSpanish(team.puntos)} pts
                          </span>
                        )}
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={tooltipLabel}
          className={cn(
            "relative inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0",
            compact ? "w-8 h-8" : "w-8 h-8 md:w-9 md:h-9",
            favoriteTeamName
              ? "border-amber-300 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-400/25"
              : "border-slate-200/90 dark:border-[#343b4a] bg-slate-100/90 dark:bg-[#242934] text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-[#2e3442] hover:text-slate-900 dark:hover:text-slate-100",
            open && "ring-2 ring-amber-400/40"
          )}
        >
          <PixelStar
            muted={!favoriteTeamName}
            className="w-4 h-4"
          />
          {favoriteTeamName && (
            <span
              className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#171a21]"
              aria-hidden="true"
            />
          )}
        </TooltipTrigger>
        {!open && (
          <TooltipContent side="bottom">
            <span>{tooltipLabel}</span>
          </TooltipContent>
        )}
      </Tooltip>
      {popover}
    </>
  );
};
