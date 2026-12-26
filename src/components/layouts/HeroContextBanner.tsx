import React, { useMemo, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { CalendarClock, ArrowRight } from "lucide-react";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import { getVal, parseSafeDateStr, isSameRace } from "../../lib/data-processing";
import { cn } from "../../lib/utils";
import type { CarreraRow } from "../../lib/types";
import { PixelMountain, PixelCheckeredFlag } from "../ui/PixelArtIcons";

interface HeroContextBannerProps {
  isHome: boolean;
  heroBannerEnabled: boolean;
  displayBanner: string;
  currentTabLabel: string;
  currentTabPath: string;
}

const EMPTY_CARRERAS: CarreraRow[] = [];

export function HeroContextBanner({
  isHome,
  heroBannerEnabled,
  displayBanner,
  currentTabLabel,
  currentTabPath,
}: HeroContextBannerProps) {
  const carrerasData = useDataStore((s) => s.files.carreras?.data || EMPTY_CARRERAS);
  const selectedSeason = useDataStore((s) => s.selectedSeason);
  const uniqueRaces = useComputedStore((s) => s.uniqueRaces);

  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [displayBanner]);

  const raceContext = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const totalRaces = carrerasData.length;
    const finishedCount = uniqueRaces.length;

    const normalizedRaces = carrerasData
      .map((row) => {
        const name = String(getVal(row, "Carrera") || "").trim();
        const startRaw = getVal(row, "Fecha_Inicio") || getVal(row, "Fecha") || "";
        const endRaw = getVal(row, "Fecha_Fin") || startRaw;
        const startIso = parseSafeDateStr(startRaw);
        const endIso = parseSafeDateStr(endRaw) || startIso;
        const isFinished = uniqueRaces.some((r) => isSameRace(r, name));
        return { name, startIso, endIso, isFinished };
      })
      .filter((r) => r.name);

    // Latest finished race (most recent end date among finished races, fallback to last in uniqueRaces)
    const finishedList = normalizedRaces
      .filter((r) => r.isFinished)
      .sort((a, b) => (b.endIso || "").localeCompare(a.endIso || ""));

    const latestRace =
      finishedList[0]?.name || (uniqueRaces.length > 0 ? uniqueRaces[uniqueRaces.length - 1] : null);

    // Active race (today between start and end) or next upcoming race not yet finished
    const ongoingOrNext = normalizedRaces
      .filter((r) => !r.isFinished && r.endIso && r.endIso >= todayIso)
      .sort((a, b) => (a.startIso || "").localeCompare(b.startIso || ""))[0] || null;

    const progressPct = totalRaces > 0 ? Math.round((finishedCount / totalRaces) * 100) : 0;

    return {
      totalRaces,
      finishedCount,
      progressPct,
      latestRace,
      upcomingRace: ongoingOrNext,
    };
  }, [carrerasData, uniqueRaces]);

  const formatShortDate = (iso: string) => {
    if (!iso || iso.length < 10) return "";
    const parts = iso.slice(0, 10).split("-");
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}`;
  };

  if (isHome) {
    if (!heroBannerEnabled) return null;

    const showImage = Boolean(displayBanner) && !imgFailed;

    return (
      <>
        {/* Mobile compact live roadbook strip (recovers >110px above the fold on phones) */}
        <div className="md:hidden bg-surface-card border border-border rounded-xl px-3.5 py-2 shadow-2xs flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <PixelMountain className="w-4 h-4 shrink-0" />
            <span className="font-bold text-foreground whitespace-nowrap">
              Temp. {selectedSeason}
            </span>
            {raceContext.totalRaces > 0 && (
              <span className="font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                · {raceContext.finishedCount}/{raceContext.totalRaces} ({raceContext.progressPct}%)
              </span>
            )}
          </div>
          {raceContext.latestRace && (
            <Link
              to="/race"
              className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold min-w-0 max-w-[46%]"
              title={`Última carrera: ${raceContext.latestRace}`}
            >
              <PixelCheckeredFlag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{raceContext.latestRace}</span>
            </Link>
          )}
        </div>

        {/* Desktop & Tablet full editorial Roadbook Hero */}
        <div className="hidden md:block relative w-full h-[184px] rounded-2xl overflow-hidden shadow-xs bg-surface-card border border-border">
          {/* Grand Tour 4-color top hairline stripe */}
          <div className="cycling-jersey-stripe absolute top-0 left-0 right-0 h-[3px] z-20" />

          {showImage ? (
            <img
              src={displayBanner}
              alt="Paisaje ciclista de temporada"
              referrerPolicy="no-referrer"
              loading="eager"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center grayscale contrast-105 opacity-25 dark:opacity-45 transition-opacity duration-700"
            />
          ) : (
            /* Local SVG Mountain Stage Elevation Fallback (offline / broken image safe) */
            <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-amber-50/40 to-slate-100 dark:from-[#161920] dark:via-[#1a1d24] dark:to-[#222733]">
              <svg
                className="absolute inset-0 w-full h-full opacity-50 dark:opacity-35"
                viewBox="0 0 1200 260"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="mountainFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#eab308" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.04" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 240 L120 195 L230 215 L370 115 L490 165 L640 72 L780 148 L910 58 L1060 125 L1200 84 L1200 260 L0 260 Z"
                  fill="url(#mountainFill)"
                />
                <path
                  d="M0 240 L120 195 L230 215 L370 115 L490 165 L640 72 L780 148 L910 58 L1060 125 L1200 84"
                  fill="none"
                  stroke="#d97706"
                  strokeWidth="2.5"
                  strokeOpacity="0.65"
                />
                <path
                  d="M0 210 L180 180 L340 198 L530 132 L710 176 L880 118 L1080 162 L1200 135"
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="1.2"
                  strokeDasharray="6 6"
                  strokeOpacity="0.35"
                />
              </svg>
            </div>
          )}

          {/* Theme-aware gradient scrim: crisp daylight veil in light mode, tarmac graphite in dark mode */}
          <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/82 to-slate-50/55 dark:from-[#121418]/92 dark:via-[#121418]/74 dark:to-[#1a1d24]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-transparent to-white/30 dark:from-[#121418]/88 dark:via-transparent dark:to-[#121418]/25" />

          <div className="relative z-10 h-full flex items-end justify-between p-7 gap-3">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="min-w-0"
            >
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1.5">
                <PixelMountain className="w-4 h-4 shrink-0" />
                <span>Cuaderno de Ruta · Temporada {selectedSeason}</span>
              </div>
              <h2 className="text-4xl font-black text-foreground tracking-tight leading-none text-balance">
                Fantasy <span className="text-amber-600 dark:text-amber-400">Ciclismo</span> HLG
              </h2>
              <p className="text-muted-foreground mt-1.5 text-sm font-medium max-w-xl">
                Telemetría de temporada, clasificaciones por etapa y seguimiento en directo del pelotón.
              </p>
            </motion.div>

            {/* Right side live roadbook telemetry readout */}
            {(raceContext.totalRaces > 0 || raceContext.latestRace) && (
              <div className="flex items-center gap-4 shrink-0 bg-white/85 dark:bg-[#121418]/75 backdrop-blur-sm border border-border rounded-xl px-4 py-2.5 text-xs shadow-2xs">
                {raceContext.totalRaces > 0 && (
                  <div className="flex flex-col">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      Progreso
                    </span>
                    <span className="font-black text-foreground tabular-nums text-sm">
                      {raceContext.finishedCount}
                      <span className="text-muted-foreground font-semibold">/{raceContext.totalRaces}</span>
                      <span className="text-amber-600 dark:text-amber-400 text-xs font-bold ml-1.5">
                        {raceContext.progressPct}%
                      </span>
                    </span>
                  </div>
                )}

                {raceContext.latestRace && (
                  <>
                    <div className="w-px h-7 bg-border" />
                    <Link
                      to="/race"
                      className="flex flex-col group max-w-[200px]"
                      title={`Última carrera disputada: ${raceContext.latestRace}`}
                    >
                      <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                        <PixelCheckeredFlag className="w-3.5 h-3.5 shrink-0" />
                        Última meta
                      </span>
                      <span className="font-bold text-foreground group-hover:text-amber-600 dark:group-hover:text-amber-300 transition-colors truncate">
                        {raceContext.latestRace}
                      </span>
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  // Compact contextual roadbook bar for secondary tabs
  return (
    <div className="bg-surface-card border border-border rounded-xl px-3.5 sm:px-4 py-2 sm:py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-1.5 h-5 rounded-full bg-amber-500 dark:bg-amber-400 shrink-0" aria-hidden="true" />
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
            {currentTabLabel}
          </h2>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            · Temp. {selectedSeason}
          </span>
        </div>
      </div>

      <div className="flex items-center flex-wrap gap-x-4 gap-y-1 text-xs">
        {raceContext.latestRace && (
          <Link
            to="/race"
            className={cn(
              "inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 transition-colors min-w-0",
              currentTabPath === "/race" && "pointer-events-none text-slate-900 dark:text-slate-100 font-semibold"
            )}
          >
            <PixelCheckeredFlag className="w-3.5 h-3.5 shrink-0" />
            <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">Última:</span>
            <span className="font-semibold truncate max-w-[180px] sm:max-w-[220px]">
              {raceContext.latestRace}
            </span>
          </Link>
        )}

        {raceContext.upcomingRace && (
          <Link
            to="/startlist"
            className={cn(
              "inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 transition-colors min-w-0",
              currentTabPath === "/startlist" && "pointer-events-none text-slate-900 dark:text-slate-100 font-semibold"
            )}
          >
            <CalendarClock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">Próxima:</span>
            <span className="font-semibold truncate max-w-[160px] sm:max-w-[200px]">
              {raceContext.upcomingRace.name}
            </span>
            {raceContext.upcomingRace.startIso && (
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                ({formatShortDate(raceContext.upcomingRace.startIso)})
              </span>
            )}
            {currentTabPath !== "/startlist" && (
              <ArrowRight className="w-3 h-3 text-slate-400 shrink-0 hidden sm:inline" />
            )}
          </Link>
        )}

        {raceContext.totalRaces > 0 && (
          <span className="hidden lg:inline-flex items-center text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums pl-2 border-l border-slate-200 dark:border-slate-700">
            {raceContext.finishedCount}/{raceContext.totalRaces} carreras
          </span>
        )}
      </div>
    </div>
  );
}
