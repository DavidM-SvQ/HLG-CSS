import { useMemo } from "react";
import type { AppState, PlayerScore } from "../../../../lib/types";
import { getVal, parseDate } from "../../../../lib/data-processing";
import {
  isGrandTour,
  isMonument,
  normalizeRaceName,
} from "../../../../lib/cyclingDomain";
import { isNonDraftTeam } from "../../../../lib/hooks/useHallOfFame";

export type H2HGranularity = "race" | "stage";
export type H2HCategoryFilter =
  | "all"
  | "Grandes Vueltas"
  | "Monumentos"
  | "WorldTour"
  | "ProSeries"
  | "Otras";

export interface H2HTeamInfo {
  jugador: string;
  nombreEquipo: string;
  shortName: string;
  realRank: number;
  realPoints: number;
}

export interface H2HEventEntry {
  eventId: string;
  raceName: string;
  stageLabel: string; // "" for full race mode, or "Etapa 3" / "CG" in stage mode
  category: Exclude<H2HCategoryFilter, "all">;
  dateStr: string;
  dateTs: number;
  orderIdx: number;
  pointsByPlayer: Record<string, number>;
}

export interface H2HDuelEventLog {
  eventId: string;
  raceName: string;
  stageLabel: string;
  category: Exclude<H2HCategoryFilter, "all">;
  dateStr: string;
  dateTs: number;
  ptsA: number;
  ptsB: number;
  diff: number; // ptsA - ptsB
  outcome: "W" | "D" | "L";
}

export interface H2HCellStats {
  playerA: string;
  playerB: string;
  teamA: string;
  teamB: string;
  wins: number;
  draws: number;
  losses: number;
  duels: number;
  ptsFor: number;
  ptsAgainst: number;
  netDiff: number;
  winRatePct: number; // (wins + 0.5 * draws) / duels * 100
  recentForm: Array<"W" | "D" | "L">; // last 5 chronological duels (newest last)
  biggestWin: H2HDuelEventLog | null;
  biggestLoss: H2HDuelEventLog | null;
  events: H2HDuelEventLog[];
}

export interface H2HStandingRow {
  jugador: string;
  nombreEquipo: string;
  shortName: string;
  h2hRank: number;
  realRank: number;
  rankDelta: number; // realRank - h2hRank (positive = better in H2H than raw points)
  realPoints: number;
  duels: number;
  wins: number;
  draws: number;
  losses: number;
  h2hPoints: number; // wins * 3 + draws * 1
  winRatePct: number; // (wins + 0.5 * draws) / duels * 100
  rivalsDominated: number; // opponents with wins > losses
  rivalsTied: number; // opponents with wins === losses
  rivalsLostTo: number; // opponents with wins < losses
  totalRivals: number;
  avgDuelMargin: number; // netPoints / duels
  netPoints: number;
  nemesis: { nombreEquipo: string; wins: number; losses: number; netDiff: number } | null;
  favoriteVictim: { nombreEquipo: string; wins: number; losses: number; netDiff: number } | null;
}

export interface H2HRivalryHighlight {
  teamA: string;
  teamB: string;
  playerA: string;
  playerB: string;
  winsA: number;
  draws: number;
  winsB: number;
  duels: number;
  netDiff: number;
}

export interface SeasonH2HData {
  hasData: boolean;
  teams: H2HTeamInfo[];
  eventsCount: number;
  availableCategories: Array<Exclude<H2HCategoryFilter, "all">>;
  standings: H2HStandingRow[];
  matrix: Record<string, Record<string, H2HCellStats>>;
  tightestRivalry: H2HRivalryHighlight | null;
  biggestDomination: H2HRivalryHighlight | null;
  topOverperformer: H2HStandingRow | null;
}

function classifyH2HCategory(
  raceName: string,
  rawCat: string
): Exclude<H2HCategoryFilter, "all"> {
  if (isGrandTour(raceName)) return "Grandes Vueltas";
  if (isMonument(raceName, rawCat)) return "Monumentos";
  const c = (rawCat || "").trim().toUpperCase();
  if (
    c.includes("UWT") ||
    c === "WT" ||
    c.startsWith("1.UWT") ||
    c.startsWith("2.UWT")
  ) {
    return "WorldTour";
  }
  if (c.includes("PRO") || c === "1.PRO" || c === "2.PRO") {
    return "ProSeries";
  }
  return "Otras";
}

function makeShortTeamName(name: string): string {
  const clean = (name || "").trim();
  if (clean.length <= 12) return clean;
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const first = words[0];
    if (first.length >= 3 && first.length <= 10) {
      return `${first} ${words[1].slice(0, 3)}.`;
    }
    return words
      .map((w) => w.slice(0, 3))
      .join(" ")
      .slice(0, 12);
  }
  return `${clean.slice(0, 11)}…`;
}

function buildStageUnitLabel(tipo?: string, etapa?: string): string {
  const rawEtapa = String(etapa || "").trim();
  const rawTipo = String(tipo || "").trim();
  if (rawEtapa) {
    return /^\d+$/.test(rawEtapa) ? `Etapa ${rawEtapa}` : rawEtapa;
  }
  if (rawTipo) {
    return rawTipo;
  }
  return "General / Clásica";
}

export interface UseSeasonH2HParams {
  files: AppState;
  leaderboard: PlayerScore[];
  raceCategoryByName: Record<string, string>;
  granularity: H2HGranularity;
  categoryFilter: H2HCategoryFilter;
}

export function useSeasonH2HData({
  files,
  leaderboard,
  raceCategoryByName,
  granularity,
  categoryFilter,
}: UseSeasonH2HParams): SeasonH2HData {
  return useMemo(() => {
    const validLeaderboard = (leaderboard || [])
      .filter((p) => !isNonDraftTeam(p.jugador) && !isNonDraftTeam(p.nombreEquipo))
      .sort((a, b) => (b.puntos || 0) - (a.puntos || 0));

    if (validLeaderboard.length < 2) {
      return {
        hasData: false,
        teams: [],
        eventsCount: 0,
        availableCategories: [],
        standings: [],
        matrix: {},
        tightestRivalry: null,
        biggestDomination: null,
        topOverperformer: null,
      };
    }

    const teams: H2HTeamInfo[] = validLeaderboard.map((p, idx) => ({
      jugador: p.jugador,
      nombreEquipo: p.nombreEquipo || p.jugador,
      shortName: makeShortTeamName(p.nombreEquipo || p.jugador),
      realRank: idx + 1,
      realPoints: p.puntos || 0,
    }));

    // Build race metadata lookup (date, calendar order, category)
    const carrerasRows = Array.isArray(files?.carreras?.data) ? files.carreras.data : [];
    const normRaceCategory: Record<string, string> = {};
    const normRaceDateTs: Record<string, number> = {};
    const normRaceDateStr: Record<string, string> = {};
    const normRaceOrder: Record<string, number> = {};

    Object.entries(raceCategoryByName || {}).forEach(([race, cat]) => {
      if (race && cat) {
        normRaceCategory[normalizeRaceName(race)] = String(cat);
      }
    });

    carrerasRows.forEach((row, idx) => {
      const name = String(getVal(row, "Carrera") || getVal(row, "Prueba") || "").trim();
      if (!name) return;
      const rNorm = normalizeRaceName(name);
      const cat = String(getVal(row, "Categoría") || getVal(row, "Categoria") || "").trim();
      if (cat && !normRaceCategory[rNorm]) normRaceCategory[rNorm] = cat;
      const dateRaw = String(getVal(row, "Fecha") || "").trim();
      const ts = parseDate(dateRaw);
      if (ts > 0 && !normRaceDateTs[rNorm]) {
        normRaceDateTs[rNorm] = ts;
        normRaceDateStr[rNorm] = dateRaw;
      }
      if (normRaceOrder[rNorm] === undefined) {
        normRaceOrder[rNorm] = idx;
      }
    });

    // Aggregate per-event scores for all valid teams
    const eventsMap = new Map<string, H2HEventEntry>();
    const categoriesPresent = new Set<Exclude<H2HCategoryFilter, "all">>();

    validLeaderboard.forEach((player) => {
      const detalles = Array.isArray(player.detalles) ? player.detalles : [];
      detalles.forEach((d) => {
        const pts = Number(d.puntosObtenidos) || 0;
        const raceName = String(d.carrera || "").trim();
        if (!raceName) return;
        const rNorm = normalizeRaceName(raceName);
        const rawCat = normRaceCategory[rNorm] || "";
        const category = classifyH2HCategory(raceName, rawCat);
        categoriesPresent.add(category);

        const stageLabel =
          granularity === "stage"
            ? buildStageUnitLabel(d.tipoResultado, d.etapa)
            : "";
        const eventId =
          granularity === "stage"
            ? `${rNorm}__${stageLabel.toLowerCase()}`
            : rNorm;

        let bucket = eventsMap.get(eventId);
        if (!bucket) {
          const detailDateStr = String(d.fecha || "").trim();
          const detailTs = parseDate(detailDateStr);
          const dateTs = detailTs > 0 ? detailTs : normRaceDateTs[rNorm] || 0;
          const dateStr = detailDateStr || normRaceDateStr[rNorm] || "";

          bucket = {
            eventId,
            raceName,
            stageLabel,
            category,
            dateStr,
            dateTs,
            orderIdx: normRaceOrder[rNorm] ?? 9999,
            pointsByPlayer: {},
          };
          eventsMap.set(eventId, bucket);
        }

        bucket.pointsByPlayer[player.jugador] =
          (bucket.pointsByPlayer[player.jugador] || 0) + pts;
      });
    });

    const categoryOrder: Array<Exclude<H2HCategoryFilter, "all">> = [
      "Grandes Vueltas",
      "Monumentos",
      "WorldTour",
      "ProSeries",
      "Otras",
    ];
    const availableCategories = categoryOrder.filter((c) => categoriesPresent.has(c));

    // Filter events by category and sort chronologically
    const filteredEvents = Array.from(eventsMap.values())
      .filter((ev) => {
        if (categoryFilter !== "all" && ev.category !== categoryFilter) return false;
        // Ensure at least one valid team scored > 0 in this event
        return Object.values(ev.pointsByPlayer).some((v) => v > 0);
      })
      .sort((a, b) => {
        if (a.dateTs !== b.dateTs) {
          if (a.dateTs === 0) return 1;
          if (b.dateTs === 0) return -1;
          return a.dateTs - b.dateTs;
        }
        if (a.orderIdx !== b.orderIdx) return a.orderIdx - b.orderIdx;
        const rCmp = a.raceName.localeCompare(b.raceName, "es");
        if (rCmp !== 0) return rCmp;
        return a.stageLabel.localeCompare(b.stageLabel, "es", { numeric: true });
      });

    // Build N x N matrix
    const matrix: Record<string, Record<string, H2HCellStats>> = {};
    teams.forEach((a) => {
      matrix[a.jugador] = {};
      teams.forEach((b) => {
        if (a.jugador === b.jugador) return;
        let wins = 0;
        let draws = 0;
        let losses = 0;
        let ptsFor = 0;
        let ptsAgainst = 0;
        let biggestWin: H2HDuelEventLog | null = null;
        let biggestLoss: H2HDuelEventLog | null = null;
        const eventsLog: H2HDuelEventLog[] = [];

        filteredEvents.forEach((ev) => {
          const ptsA = ev.pointsByPlayer[a.jugador] || 0;
          const ptsB = ev.pointsByPlayer[b.jugador] || 0;

          const diff = ptsA - ptsB;
          let outcome: "W" | "D" | "L" = "D";
          if (diff > 0) {
            outcome = "W";
            wins += 1;
          } else if (diff < 0) {
            outcome = "L";
            losses += 1;
          } else {
            draws += 1;
          }

          ptsFor += ptsA;
          ptsAgainst += ptsB;

          const logEntry: H2HDuelEventLog = {
            eventId: ev.eventId,
            raceName: ev.raceName,
            stageLabel: ev.stageLabel,
            category: ev.category,
            dateStr: ev.dateStr,
            dateTs: ev.dateTs,
            ptsA,
            ptsB,
            diff,
            outcome,
          };
          eventsLog.push(logEntry);

          if (diff > 0 && (!biggestWin || diff > biggestWin.diff)) {
            biggestWin = logEntry;
          }
          if (diff < 0 && (!biggestLoss || diff < biggestLoss.diff)) {
            biggestLoss = logEntry;
          }
        });

        const duels = wins + draws + losses;
        const netDiff = ptsFor - ptsAgainst;
        const winRatePct = duels > 0 ? ((wins + 0.5 * draws) / duels) * 100 : 0;
        const recentForm = eventsLog.slice(-5).map((e) => e.outcome);

        matrix[a.jugador][b.jugador] = {
          playerA: a.jugador,
          playerB: b.jugador,
          teamA: a.nombreEquipo,
          teamB: b.nombreEquipo,
          wins,
          draws,
          losses,
          duels,
          ptsFor,
          ptsAgainst,
          netDiff,
          winRatePct,
          recentForm,
          biggestWin,
          biggestLoss,
          events: eventsLog,
        };
      });
    });

    // Aggregate virtual H2H standings per team
    const rawStandings: H2HStandingRow[] = teams.map((team) => {
      let duels = 0;
      let wins = 0;
      let draws = 0;
      let losses = 0;
      let netPoints = 0;
      let rivalsDominated = 0;
      let rivalsTied = 0;
      let rivalsLostTo = 0;

      let nemesis: H2HStandingRow["nemesis"] = null;
      let favoriteVictim: H2HStandingRow["favoriteVictim"] = null;

      teams.forEach((opp) => {
        if (opp.jugador === team.jugador) return;
        const cell = matrix[team.jugador][opp.jugador];
        if (!cell) return;

        duels += cell.duels;
        wins += cell.wins;
        draws += cell.draws;
        losses += cell.losses;
        netPoints += cell.netDiff;

        const balance = cell.wins - cell.losses;
        if (balance > 0) rivalsDominated += 1;
        else if (balance < 0) rivalsLostTo += 1;
        else rivalsTied += 1;

        if (cell.duels > 0) {
          if (
            balance < 0 &&
            (!nemesis ||
              balance < nemesis.wins - nemesis.losses ||
              (balance === nemesis.wins - nemesis.losses && cell.netDiff < nemesis.netDiff))
          ) {
            nemesis = {
              nombreEquipo: opp.nombreEquipo,
              wins: cell.wins,
              losses: cell.losses,
              netDiff: cell.netDiff,
            };
          }

          if (
            balance > 0 &&
            (!favoriteVictim ||
              balance > favoriteVictim.wins - favoriteVictim.losses ||
              (balance === favoriteVictim.wins - favoriteVictim.losses &&
                cell.netDiff > favoriteVictim.netDiff))
          ) {
            favoriteVictim = {
              nombreEquipo: opp.nombreEquipo,
              wins: cell.wins,
              losses: cell.losses,
              netDiff: cell.netDiff,
            };
          }
        }
      });

      const h2hPoints = wins * 3 + draws;
      const winRatePct = duels > 0 ? ((wins + 0.5 * draws) / duels) * 100 : 0;
      const avgDuelMargin = duels > 0 ? netPoints / duels : 0;

      return {
        jugador: team.jugador,
        nombreEquipo: team.nombreEquipo,
        shortName: team.shortName,
        h2hRank: 0,
        realRank: team.realRank,
        rankDelta: 0,
        realPoints: team.realPoints,
        duels,
        wins,
        draws,
        losses,
        h2hPoints,
        winRatePct,
        rivalsDominated,
        rivalsTied,
        rivalsLostTo,
        totalRivals: teams.length - 1,
        avgDuelMargin,
        netPoints,
        nemesis,
        favoriteVictim,
      };
    });

    // Rank H2H standings
    rawStandings.sort(
      (a, b) =>
        b.h2hPoints - a.h2hPoints ||
        b.winRatePct - a.winRatePct ||
        b.netPoints - a.netPoints ||
        b.realPoints - a.realPoints
    );

    const standings = rawStandings.map((row, idx) => ({
      ...row,
      h2hRank: idx + 1,
      rankDelta: row.realRank - (idx + 1),
    }));

    // Highlight pairs (unique unordered pairs i < j)
    let tightestRivalry: H2HRivalryHighlight | null = null;
    let biggestDomination: H2HRivalryHighlight | null = null;

    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        const a = teams[i];
        const b = teams[j];
        const cell = matrix[a.jugador]?.[b.jugador];
        if (!cell || cell.duels < 3) continue;

        const absWinGap = Math.abs(cell.wins - cell.losses);
        const absPtsGap = Math.abs(cell.netDiff);

        // Tightest: minimal win gap, then minimal avg points diff, then more duels
        if (
          !tightestRivalry ||
          absWinGap < Math.abs(tightestRivalry.winsA - tightestRivalry.winsB) ||
          (absWinGap === Math.abs(tightestRivalry.winsA - tightestRivalry.winsB) &&
            absPtsGap < Math.abs(tightestRivalry.netDiff)) ||
          (absWinGap === Math.abs(tightestRivalry.winsA - tightestRivalry.winsB) &&
            absPtsGap === Math.abs(tightestRivalry.netDiff) &&
            cell.duels > tightestRivalry.duels)
        ) {
          tightestRivalry = {
            teamA: a.nombreEquipo,
            teamB: b.nombreEquipo,
            playerA: a.jugador,
            playerB: b.jugador,
            winsA: cell.wins,
            draws: cell.draws,
            winsB: cell.losses,
            duels: cell.duels,
            netDiff: cell.netDiff,
          };
        }

        // Biggest domination: maximal win gap, then maximal netDiff (orient winner as teamA)
        const dominantIsA = cell.wins >= cell.losses;
        const domWins = dominantIsA ? cell.wins : cell.losses;
        const domLosses = dominantIsA ? cell.losses : cell.wins;
        const domGap = domWins - domLosses;
        const domNet = dominantIsA ? cell.netDiff : -cell.netDiff;

        if (
          domGap > 0 &&
          (!biggestDomination ||
            domGap > biggestDomination.winsA - biggestDomination.winsB ||
            (domGap === biggestDomination.winsA - biggestDomination.winsB &&
              domNet > biggestDomination.netDiff))
        ) {
          biggestDomination = {
            teamA: dominantIsA ? a.nombreEquipo : b.nombreEquipo,
            teamB: dominantIsA ? b.nombreEquipo : a.nombreEquipo,
            playerA: dominantIsA ? a.jugador : b.jugador,
            playerB: dominantIsA ? b.jugador : a.jugador,
            winsA: domWins,
            draws: cell.draws,
            winsB: domLosses,
            duels: cell.duels,
            netDiff: domNet,
          };
        }
      }
    }

    const topOverperformer =
      [...standings]
        .filter((s) => s.rankDelta > 0)
        .sort((a, b) => b.rankDelta - a.rankDelta || a.h2hRank - b.h2hRank)[0] || null;

    return {
      hasData: filteredEvents.length > 0,
      teams,
      eventsCount: filteredEvents.length,
      availableCategories,
      standings,
      matrix,
      tightestRivalry,
      biggestDomination,
      topOverperformer,
    };
  }, [
    files,
    leaderboard,
    raceCategoryByName,
    granularity,
    categoryFilter,
  ]);
}
