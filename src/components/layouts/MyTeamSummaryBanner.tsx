import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  ArrowRight,
  X,
} from "lucide-react";
import {
  PixelStar,
  PixelTrophy,
  PixelLightning,
  PixelCalendar,
  PixelBike,
} from "../ui/PixelArtIcons";
import { useShallow } from "zustand/react/shallow";
import { cn } from "../../lib/utils";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import {
  useMyTeamStore,
  isFavoriteTeamMatch,
} from "../../lib/stores/useMyTeamStore";
import { isNonDraftTeam } from "../../lib/hooks/useHallOfFame";
import {
  formatNumberSpanish,
  getVal,
  normalizeStr,
  parseDate,
} from "../../lib/data-processing";
import { isSameRace, normalizeRaceName } from "../../lib/cyclingDomain";
import { MetricInfoHint } from "../tabs/draft/strategy/MetricInfoHint";

interface RecentRaceItem {
  raceName: string;
  dateStr: string;
  points: number;
  topRider: string | null;
  topRiderPts: number;
}

interface UpcomingStartlistItem {
  raceName: string;
  dateStr: string;
  isUpcoming: boolean;
  riders: { name: string; dorsal?: string }[];
}

export const MyTeamSummaryBanner: React.FC = () => {
  const {
    favoriteTeamName,
    panelCollapsed,
    togglePanelCollapsed,
    clearFavoriteTeam,
  } = useMyTeamStore(
    useShallow((s) => ({
      favoriteTeamName: s.favoriteTeamName,
      panelCollapsed: s.panelCollapsed,
      togglePanelCollapsed: s.togglePanelCollapsed,
      clearFavoriteTeam: s.clearFavoriteTeam,
    }))
  );

  const selectedSeason = useDataStore((s) => s.selectedSeason);
  const files = useDataStore((s) => s.files);

  const {
    leaderboard,
    uniqueRaces,
    globalTeamWinsCount,
    globalTeamPartialWinsCount,
    playerTeamMap,
    playerByCyclist,
  } = useComputedStore(
    useShallow((s) => ({
      leaderboard: s.leaderboard,
      uniqueRaces: s.uniqueRaces,
      globalTeamWinsCount: s.globalTeamWinsCount,
      globalTeamPartialWinsCount: s.globalTeamPartialWinsCount,
      playerTeamMap: s.playerTeamMap,
      playerByCyclist: s.playerByCyclist,
    }))
  );

  const summary = useMemo(() => {
    if (!favoriteTeamName) return null;

    const validLeaderboard = (leaderboard || [])
      .filter((p) => !isNonDraftTeam(p.jugador) && !isNonDraftTeam(p.nombreEquipo))
      .sort((a, b) => (b.puntos || 0) - (a.puntos || 0));

    const myIdx = validLeaderboard.findIndex((p) =>
      isFavoriteTeamMatch(favoriteTeamName, p.nombreEquipo, p.jugador)
    );
    const myPlayer = myIdx >= 0 ? validLeaderboard[myIdx] : null;
    if (!myPlayer) {
      return { foundInSeason: false as const };
    }

    const rank = myIdx + 1;
    const totalTeams = validLeaderboard.length;
    const points = myPlayer.puntos || 0;
    const leaderPoints = validLeaderboard[0]?.puntos || 0;
    const secondPoints = validLeaderboard[1]?.puntos || 0;
    const gapToLeader = rank === 1 ? points - secondPoints : leaderPoints - points;

    const wins =
      globalTeamWinsCount?.[myPlayer.jugador] ??
      globalTeamWinsCount?.[myPlayer.nombreEquipo] ??
      0;
    const partialWins =
      globalTeamPartialWinsCount?.totals?.[myPlayer.jugador] ??
      globalTeamPartialWinsCount?.totals?.[myPlayer.nombreEquipo] ??
      0;

    // Build calendar date lookup
    const carrerasRows = Array.isArray(files?.carreras?.data) ? files.carreras.data : [];
    const raceDateTsByNorm: Record<string, number> = {};
    const raceDateStrByNorm: Record<string, string> = {};
    const raceOrderByNorm: Record<string, number> = {};

    carrerasRows.forEach((row, idx) => {
      const name = String(getVal(row, "Carrera") || getVal(row, "Prueba") || "").trim();
      if (!name) return;
      const rNorm = normalizeRaceName(name);
      const rawDate = String(getVal(row, "Fecha") || "").trim();
      const ts = parseDate(rawDate);
      if (ts > 0 && !raceDateTsByNorm[rNorm]) {
        raceDateTsByNorm[rNorm] = ts;
        raceDateStrByNorm[rNorm] = rawDate;
      }
      if (raceOrderByNorm[rNorm] === undefined) {
        raceOrderByNorm[rNorm] = idx;
      }
    });

    // Latest 3 completed races in chronological order
    const completedRaceMeta = (uniqueRaces || []).map((raceName) => {
      const rNorm = normalizeRaceName(raceName);
      return {
        raceName,
        rNorm,
        dateTs: raceDateTsByNorm[rNorm] || 0,
        dateStr: raceDateStrByNorm[rNorm] || "",
        orderIdx: raceOrderByNorm[rNorm] ?? -1,
      };
    });

    completedRaceMeta.sort((a, b) => {
      if (a.dateTs !== b.dateTs) return b.dateTs - a.dateTs;
      return b.orderIdx - a.orderIdx;
    });

    const latest3 = completedRaceMeta.slice(0, 3);
    const myDetalles = Array.isArray(myPlayer.detalles) ? myPlayer.detalles : [];

    const recentRaces: RecentRaceItem[] = latest3.map((rm) => {
      let racePts = 0;
      const riderPts = new Map<string, number>();
      myDetalles.forEach((d) => {
        if (isSameRace(d.carrera, rm.raceName)) {
          const pts = Number(d.puntosObtenidos) || 0;
          racePts += pts;
          if (d.ciclista) {
            riderPts.set(d.ciclista, (riderPts.get(d.ciclista) || 0) + pts);
          }
        }
      });

      let topRider: string | null = null;
      let topRiderPts = 0;
      riderPts.forEach((pts, rider) => {
        if (pts > topRiderPts) {
          topRiderPts = pts;
          topRider = rider;
        }
      });

      return {
        raceName: rm.raceName,
        dateStr: rm.dateStr,
        points: racePts,
        topRider,
        topRiderPts,
      };
    });

    const recentTotalPoints = recentRaces.reduce((acc, r) => acc + r.points, 0);

    // Upcoming & saved startlists for my team
    const normOwnerByCyclist: Record<string, string> = {};
    Object.entries(playerByCyclist || {}).forEach(([cyclist, owner]) => {
      normOwnerByCyclist[normalizeStr(cyclist)] = owner;
    });

    const startlists = Array.isArray(files?.startlist?.data) ? files.startlist.data : [];
    const parsedStartlists: UpcomingStartlistItem[] = [];

    startlists.forEach((entry) => {
      const raceName = String(entry?.carrera || "").trim();
      if (!raceName) return;
      const hasResults = (uniqueRaces || []).some((ur) => isSameRace(ur, raceName));
      const rNorm = normalizeRaceName(raceName);

      const myRidersMap = new Map<string, { name: string; dorsal?: string }>();
      const groups = Array.isArray(entry?.resultados) ? entry.resultados : [];

      groups.forEach((group) => {
        const groupOwnerTeam = playerTeamMap?.[group.jugador] || group.jugador;
        const groupMatches = isFavoriteTeamMatch(
          favoriteTeamName,
          group.jugador,
          groupOwnerTeam
        );

        const ciclistas = Array.isArray(group.ciclistas) ? group.ciclistas : [];
        ciclistas.forEach((c) => {
          const name = typeof c === "string" ? c.trim() : String(c?.nombre || "").trim();
          const dorsal = typeof c === "string" ? undefined : c?.dorsal;
          if (!name) return;

          const ownerFromCyclist = normOwnerByCyclist[normalizeStr(name)];
          const ownerTeamFromCyclist = ownerFromCyclist
            ? playerTeamMap?.[ownerFromCyclist] || ownerFromCyclist
            : "";

          const riderMatches =
            groupMatches ||
            isFavoriteTeamMatch(favoriteTeamName, ownerFromCyclist, ownerTeamFromCyclist);

          if (riderMatches) {
            const key = normalizeStr(name);
            if (!myRidersMap.has(key)) {
              myRidersMap.set(key, { name, dorsal });
            }
          }
        });
      });

      parsedStartlists.push({
        raceName,
        dateStr: raceDateStrByNorm[rNorm] || "",
        isUpcoming: !hasResults,
        riders: Array.from(myRidersMap.values()),
      });
    });

    // Prefer upcoming startlists (without results yet), ordered by date asc
    const upcomingOnly = parsedStartlists
      .filter((s) => s.isUpcoming)
      .sort((a, b) => {
        const tsA = raceDateTsByNorm[normalizeRaceName(a.raceName)] || Number.MAX_SAFE_INTEGER;
        const tsB = raceDateTsByNorm[normalizeRaceName(b.raceName)] || Number.MAX_SAFE_INTEGER;
        return tsA - tsB;
      });

    const displayedStartlists =
      upcomingOnly.length > 0
        ? upcomingOnly.slice(0, 2)
        : parsedStartlists.slice(-1);

    const nextRaceStartersCount = displayedStartlists[0]?.riders.length || 0;
    const nextRaceName = displayedStartlists[0]?.raceName || null;

    return {
      foundInSeason: true as const,
      nombreEquipo: myPlayer.nombreEquipo || myPlayer.jugador,
      rank,
      totalTeams,
      points,
      gapToLeader,
      wins,
      partialWins,
      recentRaces,
      recentTotalPoints,
      displayedStartlists,
      hasUpcomingStartlists: upcomingOnly.length > 0,
      nextRaceStartersCount,
      nextRaceName,
    };
  }, [
    favoriteTeamName,
    leaderboard,
    uniqueRaces,
    globalTeamWinsCount,
    globalTeamPartialWinsCount,
    files?.carreras?.data,
    files?.startlist?.data,
    playerTeamMap,
    playerByCyclist,
  ]);

  if (!favoriteTeamName || !summary) return null;

  if (!summary.foundInSeason) {
    return (
      <div className="rounded-xl border border-amber-300/70 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-400/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
          <PixelStar className="w-4 h-4 shrink-0" />
          <span>
            <strong>Mi Equipo ({favoriteTeamName})</strong> aún no tiene datos en la temporada{" "}
            {selectedSeason}.
          </span>
        </div>
        <button
          type="button"
          onClick={clearFavoriteTeam}
          className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer"
        >
          Quitar favorito
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label={`Resumen rápido de Mi Equipo: ${summary.nombreEquipo}`}
      className="rounded-2xl border border-amber-300/80 dark:border-amber-500/35 bg-gradient-to-br from-amber-50/90 via-white to-white dark:from-[#211d15] dark:via-[#1a1d24] dark:to-[#1a1d24] shadow-2xs overflow-hidden transition-colors"
    >
      {/* Compact Header Strip */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/70 dark:border-amber-500/20">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <PixelStar className="w-4 h-4 shrink-0" />
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300 shrink-0">
              Mi Equipo
            </span>
            <span className="text-sm font-black text-slate-900 dark:text-slate-50 truncate">
              {summary.nombreEquipo}
            </span>
            <MetricInfoHint
              description="Modo Mi Equipo (guardado en tu navegador): resalta automáticamente tu equipo en la Clasificación General, Carreras, Startlist, Previa xPts y Liga H2H, y muestra aquí tu resumen rápido de puntos recientes y próximos convocados."
              align="left"
            />
          </div>

          {panelCollapsed && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              <span>
                <strong className="text-slate-900 dark:text-amber-300">
                  #{summary.rank}
                </strong>{" "}
                · {formatNumberSpanish(summary.points)} pts
              </span>
              <span className="hidden sm:inline text-slate-400">|</span>
              <span className="hidden sm:inline">
                Últimas 3: <strong>+{formatNumberSpanish(summary.recentTotalPoints)} pts</strong>
              </span>
              {summary.nextRaceName && (
                <>
                  <span className="hidden md:inline text-slate-400">|</span>
                  <span className="hidden md:inline text-amber-800 dark:text-amber-300">
                    {summary.nextRaceStartersCount} conv. en {summary.nextRaceName}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            to={`/team?selected_team=${encodeURIComponent(summary.nombreEquipo)}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/90 dark:bg-[#242934] border border-amber-200 dark:border-[#343b4a] text-[11px] font-bold text-slate-800 dark:text-slate-200 hover:bg-amber-100/70 dark:hover:bg-[#2e3442] transition-colors"
          >
            <span>Ficha completa</span>
            <ArrowRight className="w-3 h-3" />
          </Link>

          <button
            type="button"
            onClick={togglePanelCollapsed}
            aria-expanded={!panelCollapsed}
            title={panelCollapsed ? "Expandir resumen de Mi Equipo" : "Contraer resumen de Mi Equipo"}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200/80 dark:border-[#343b4a] bg-white/80 dark:bg-[#242934] text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer transition-colors"
          >
            {panelCollapsed ? (
              <>
                <span className="hidden sm:inline">Expandir</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span className="hidden sm:inline">Contraer</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={clearFavoriteTeam}
            title="Desactivar Modo Mi Equipo"
            aria-label="Desactivar Modo Mi Equipo"
            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expanded 3-Column Quick Telemetry */}
      {!panelCollapsed && (
        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* 1. Standings Snapshot */}
          <div className="rounded-xl border border-slate-200/80 dark:border-[#2f3644] bg-white/90 dark:bg-[#15181e] p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <PixelTrophy variant="gold" className="w-4 h-4" />
                Situación en Temporada {selectedSeason}
              </span>
              <span className="font-mono tabular-nums text-xs font-extrabold text-amber-700 dark:text-amber-300">
                #{summary.rank} / {summary.totalTeams}
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black font-mono tabular-nums text-slate-950 dark:text-slate-50">
                {formatNumberSpanish(summary.points)}{" "}
                <span className="text-xs font-semibold text-slate-400">pts</span>
              </span>
              <span
                className={cn(
                  "text-xs font-mono tabular-nums font-bold",
                  summary.rank === 1
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-600 dark:text-slate-300"
                )}
              >
                {summary.rank === 1
                  ? `Líder (+${formatNumberSpanish(summary.gapToLeader)})`
                  : `-${formatNumberSpanish(summary.gapToLeader)} del líder`}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-[#262c38] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              <span>
                Victorias: <strong className="text-slate-800 dark:text-slate-200">{summary.wins}</strong>
              </span>
              <span>
                Parciales:{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {summary.partialWins}
                </strong>
              </span>
            </div>
          </div>

          {/* 2. Recent Points (Last 3 Completed Races) */}
          <div className="rounded-xl border border-slate-200/80 dark:border-[#2f3644] bg-white/90 dark:bg-[#15181e] p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <PixelLightning className="w-4 h-4" />
                Puntos Recientes (Últ. 3)
              </span>
              <span className="font-mono tabular-nums text-xs font-bold text-emerald-600 dark:text-emerald-400">
                +{formatNumberSpanish(summary.recentTotalPoints)} pts
              </span>
            </div>

            {summary.recentRaces.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 py-2">
                Aún no hay carreras con resultados en esta temporada.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {summary.recentRaces.map((r) => (
                  <li key={r.raceName}>
                    <Link
                      to={`/race?race=${encodeURIComponent(r.raceName)}`}
                      className="flex items-center justify-between gap-2 text-xs hover:bg-slate-50 dark:hover:bg-[#21252f] rounded-md px-1.5 py-1 -mx-1.5 transition-colors group"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 truncate group-hover:text-amber-700 dark:group-hover:text-amber-300">
                          {r.raceName}
                        </div>
                        {r.topRider && (
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                            MVP: {r.topRider} ({r.topRiderPts} pts)
                          </div>
                        )}
                      </div>
                      <span
                        className={cn(
                          "font-mono tabular-nums font-bold shrink-0",
                          r.points > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-slate-400 dark:text-slate-500"
                        )}
                      >
                        {r.points > 0 ? `+${formatNumberSpanish(r.points)}` : "0"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 3. Upcoming Starters (Saved Startlists) */}
          <div className="rounded-xl border border-slate-200/80 dark:border-[#2f3644] bg-white/90 dark:bg-[#15181e] p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <PixelCalendar className="w-4 h-4" />
                {summary.hasUpcomingStartlists
                  ? "Próximos Convocados"
                  : "Última Startlist"}
              </span>
              {summary.nextRaceName && (
                <Link
                  to={`/startlist?race=${encodeURIComponent(summary.nextRaceName)}`}
                  className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>Previa xPts</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>

            {summary.displayedStartlists.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 py-2">
                No hay startlists guardadas todavía para esta temporada.
              </p>
            ) : (
              <div className="space-y-2.5">
                {summary.displayedStartlists.map((sl) => (
                  <div key={sl.raceName} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <Link
                        to={`/startlist?race=${encodeURIComponent(sl.raceName)}`}
                        className="font-bold text-slate-900 dark:text-slate-100 hover:text-amber-700 dark:hover:text-amber-300 truncate"
                      >
                        {sl.raceName}
                      </Link>
                      <span className="font-mono tabular-nums text-[11px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
                        {sl.riders.length}{" "}
                        {sl.riders.length === 1 ? "ciclista" : "ciclistas"}
                      </span>
                    </div>

                    {sl.riders.length === 0 ? (
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                        Sin corredores tuyos en esta lista de salida.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {sl.riders.slice(0, 6).map((rider) => (
                          <span
                            key={rider.name}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#242934] border border-slate-200/70 dark:border-[#343b4a] text-[11px] font-medium text-slate-700 dark:text-slate-200"
                          >
                            <PixelBike className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate max-w-[130px]">{rider.name}</span>
                          </span>
                        ))}
                        {sl.riders.length > 6 && (
                          <span className="inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            +{sl.riders.length - 6} más
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
