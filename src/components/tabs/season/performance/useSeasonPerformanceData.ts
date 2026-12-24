import { useMemo } from "react";
import { AppState, CyclistMetadata, PlayerScore } from "../../../../lib/types";
import { getVal, normalizeStr, parseDate } from "../../../../lib/data-processing";
import {
  getGrandTourInfo,
  GrandTourKey,
  isGrandTour,
  isMonument,
  normalizeRaceName,
} from "../../../../lib/cyclingDomain";
import { isNonDraftTeam } from "../../../../lib/hooks/useHallOfFame";

export interface TeamClutchRow {
  jugador: string;
  nombreEquipo: string;
  totalGvPts: number;
  week1Pts: number;
  week2Pts: number;
  week3StagePts: number;
  finalClassPts: number;
  week3TotalPts: number; // week3StagePts + finalClassPts
  week1Pct: number;
  week2Pct: number;
  clutchPct: number; // week3TotalPts / totalGvPts * 100
  stageClutchDelta: number; // week3StagePts - week1Pts
  gtCount: number;
}

export interface CyclistClutchRow {
  ciclista: string;
  jugador: string;
  nombreEquipo: string;
  pais: string;
  totalGvPts: number;
  week1Pts: number;
  week2Pts: number;
  week3StagePts: number;
  finalClassPts: number;
  week3TotalPts: number;
  clutchPct: number;
}

export interface CyclistScoringRateRow {
  ciclista: string;
  jugador: string;
  nombreEquipo: string;
  pais: string;
  equipoBreve: string;
  ronda: string;
  puntos: number;
  diasCompetidos: number;
  diasPuntuando: number;
  scoringDayRate: number; // %
  ppd: number;
  ptsPerScoringDay: number;
}

export interface TeamScoringRateRow {
  jugador: string;
  nombreEquipo: string;
  puntos: number;
  diasCompetidos: number;
  diasPuntuando: number;
  scoringDayRate: number;
  ppd: number;
  ptsPerScoringDay: number;
  activeCyclists: number;
}

export interface CyclistPoulidorRow {
  ciclista: string;
  jugador: string;
  nombreEquipo: string;
  pais: string;
  wins: number;
  seconds: number;
  thirds: number;
  fourthFifth: number;
  podiumsWithoutWin: number; // 2nd + 3rd
  top5WithoutWin: number; // 2nd + 3rd + 4th + 5th
  poulidorIndex: number; // 2nd*3 + 3rd*2 + (4-5)*1
  puntos: number;
}

export interface TeamPoulidorRow {
  jugador: string;
  nombreEquipo: string;
  raceWins: number;
  raceSeconds: number;
  raceThirds: number;
  raceFourthFifth: number;
  raceTop5NoWin: number;
  racePoulidorIndex: number;
  cyclistTop5NoWin: number;
  cyclistSeconds: number;
  cyclistThirds: number;
}

export interface TeamProjectionRow {
  jugador: string;
  nombreEquipo: string;
  currentPoints: number;
  projectedPoints: number;
  avgPerRace: number;
  racesLed: number;
  racesLedPct: number;
  gapToLeader: number;
  projectedGapToLeader: number;
  recent5Avg: number; // average in last 5 completed races
}

export interface ParityCategoryRow {
  category: string;
  racesCount: number;
  avgMarginPts: number;
  avgMarginPct: number;
  avgWinnerPts: number;
  tightestRace: string;
  tightestMargin: number;
  biggestBlowoutRace: string;
  biggestBlowoutMargin: number;
}

export interface RaceMarginHighlight {
  raceName: string;
  category: string;
  winnerTeam: string;
  winnerPts: number;
  runnerUpTeam: string;
  runnerUpPts: number;
  marginPts: number;
  marginPct: number;
}

export interface SeasonPerformanceData {
  hasData: boolean;
  validTeamsCount: number;
  // 1. Clutch in Grand Tours
  availableGrandTours: { key: GrandTourKey; label: string }[];
  clutchByGt: Record<
    "all" | GrandTourKey,
    {
      teams: TeamClutchRow[];
      cyclists: CyclistClutchRow[];
      totalPoints: number;
    }
  >;
  // 2. Scoring Rate per Day
  cyclistScoringRates: CyclistScoringRateRow[];
  teamScoringRates: TeamScoringRateRow[];
  // 3. Poulidor Index
  cyclistPoulidorAll: CyclistPoulidorRow[];
  cyclistPoulidorPure: CyclistPoulidorRow[]; // wins === 0
  teamPoulidor: TeamPoulidorRow[];
  // 4. Projected Pace, Leader Days & League Parity
  totalCalendarRaces: number;
  completedRacesCount: number;
  progressPct: number;
  teamProjections: TeamProjectionRow[];
  parityByCategory: ParityCategoryRow[];
  overallAvgMarginPts: number;
  overallAvgMarginPct: number;
  tightestRaceOverall: RaceMarginHighlight | null;
  biggestBlowoutOverall: RaceMarginHighlight | null;
}

function stripLower(val?: string | null): string {
  return String(val || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function parseStageNumber(etapa?: string | number, tipo?: string): number | null {
  const tipoClean = stripLower(tipo);
  if (tipoClean.includes("prologo") || tipoClean.includes("prólogo")) return 1;
  const raw = String(etapa ?? "").trim();
  const match = raw.match(/\d+/);
  if (match) {
    const n = parseInt(match[0], 10);
    if (Number.isFinite(n) && n >= 1 && n <= 25) return n;
  }
  if (tipoClean.includes("etapa") || tipoClean.includes("stage")) {
    const m2 = tipoClean.match(/\d+/);
    if (m2) {
      const n = parseInt(m2[0], 10);
      if (Number.isFinite(n) && n >= 1 && n <= 25) return n;
    }
  }
  return null;
}

function isStageDetail(tipo?: string, etapa?: string): boolean {
  const t = stripLower(tipo);
  if (
    t.includes("general") ||
    t === "cg" ||
    t === "gc" ||
    t.includes("montana") ||
    t.includes("regularidad") ||
    t.includes("puntos") ||
    t.includes("joven") ||
    t.includes("clasificacion final") ||
    t.includes("maillot")
  ) {
    return false;
  }
  return Boolean(
    t.includes("etapa") ||
      t.includes("stage") ||
      t.includes("prologo") ||
      t.includes("cri") ||
      t.includes("cre") ||
      (etapa && String(etapa).trim().length > 0)
  );
}

function parseNumericPosition(pos?: string | number): number | null {
  if (pos === undefined || pos === null) return null;
  const raw = String(pos).trim();
  if (!/^\d+$/.test(raw)) return null;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function classifyParityCategory(raceName: string, rawCat: string): string {
  if (isGrandTour(raceName)) return "Grandes Vueltas";
  if (isMonument(raceName, rawCat)) return "Monumentos";
  const c = (rawCat || "").trim().toUpperCase();
  if (c.includes("UWT") || c === "WT" || c.startsWith("1.UWT") || c.startsWith("2.UWT")) {
    return "WorldTour";
  }
  if (c.includes("PRO") || c === "1.PRO" || c === "2.PRO") {
    return "ProSeries";
  }
  if (c === "CM" || c === "CE" || c === "JO" || c === "WC" || c === "EC") {
    return "Campeonatos";
  }
  if (c.startsWith("1.") || c.startsWith("2.")) {
    return "UCI .1 / .2";
  }
  return c || "Otras";
}

export interface UseSeasonPerformanceParams {
  files: AppState;
  leaderboard: PlayerScore[];
  cyclistMetadata: Record<string, CyclistMetadata>;
  raceCategoryByName: Record<string, string>;
  playerByCyclist: Record<string, string>;
  playerTeamMap: Record<string, string>;
}

export function useSeasonPerformanceData({
  files,
  leaderboard,
  cyclistMetadata,
  raceCategoryByName,
  playerByCyclist,
  playerTeamMap,
}: UseSeasonPerformanceParams): SeasonPerformanceData {
  return useMemo(() => {
    const validLeaderboard = (leaderboard || []).filter(
      (p) => !isNonDraftTeam(p.jugador) && !isNonDraftTeam(p.nombreEquipo)
    );
    const carrerasRows = Array.isArray(files?.carreras?.data) ? files.carreras.data : [];
    const resultsRows = Array.isArray(files?.resultados?.data) ? files.resultados.data : [];
    const electionsRows = Array.isArray(files?.elecciones?.data) ? files.elecciones.data : [];

    // Normalized maps
    const normMetaMap: Record<string, CyclistMetadata> = {};
    Object.entries(cyclistMetadata || {}).forEach(([name, meta]) => {
      normMetaMap[normalizeStr(name)] = meta;
    });

    const teamDisplayByPlayer: Record<string, string> = {};
    const canonicalPlayerByNorm: Record<string, string> = {};
    validLeaderboard.forEach((p) => {
      teamDisplayByPlayer[p.jugador] = p.nombreEquipo || p.jugador;
      canonicalPlayerByNorm[normalizeStr(p.jugador)] = p.jugador;
      canonicalPlayerByNorm[normalizeStr(p.nombreEquipo || p.jugador)] = p.jugador;
    });
    Object.entries(playerTeamMap || {}).forEach(([j, eq]) => {
      if (isNonDraftTeam(j) || isNonDraftTeam(eq)) return;
      if (!teamDisplayByPlayer[j]) teamDisplayByPlayer[j] = eq;
      canonicalPlayerByNorm[normalizeStr(j)] = j;
      canonicalPlayerByNorm[normalizeStr(eq)] = j;
    });

    const normOwnerByCyclist: Record<string, string> = {};
    Object.entries(playerByCyclist || {}).forEach(([c, owner]) => {
      const resolved = canonicalPlayerByNorm[normalizeStr(owner)] || owner;
      if (resolved && !isNonDraftTeam(resolved)) {
        normOwnerByCyclist[normalizeStr(c)] = resolved;
      }
    });
    electionsRows.forEach((row) => {
      const c = String(getVal(row, "Ciclista") || "").trim();
      const rawJ = String(
        getVal(row, "Nombre_TG") || getVal(row, "Jugador") || getVal(row, "Manager") || ""
      ).trim();
      const rawEq = String(getVal(row, "Nombre_Equipo") || getVal(row, "Equipo") || "").trim();
      const resolved =
        canonicalPlayerByNorm[normalizeStr(rawJ)] ||
        canonicalPlayerByNorm[normalizeStr(rawEq)] ||
        rawJ;
      if (c && resolved && !isNonDraftTeam(resolved) && !isNonDraftTeam(rawEq)) {
        normOwnerByCyclist[normalizeStr(c)] = resolved;
      }
    });

    // Race category + calendar date lookup
    const normRaceCategory: Record<string, string> = {};
    const normRaceDate: Record<string, number> = {};
    const normRaceOrderIdx: Record<string, number> = {};

    Object.entries(raceCategoryByName || {}).forEach(([race, cat]) => {
      if (!race || !cat) return;
      normRaceCategory[normalizeRaceName(race)] = String(cat);
    });

    carrerasRows.forEach((row, idx) => {
      const name = String(getVal(row, "Carrera") || getVal(row, "Prueba") || "").trim();
      if (!name) return;
      const rNorm = normalizeRaceName(name);
      const cat = String(getVal(row, "Categoría") || getVal(row, "Categoria") || "").trim();
      if (cat && !normRaceCategory[rNorm]) normRaceCategory[rNorm] = cat;
      const d = parseDate(String(getVal(row, "Fecha") || ""));
      if (d > 0 && !normRaceDate[rNorm]) normRaceDate[rNorm] = d;
      if (normRaceOrderIdx[rNorm] === undefined) normRaceOrderIdx[rNorm] = idx;
    });

    // =========================================================================
    // 1. FACTOR "CLUTCH" EN GRANDES VUELTAS (S1 vs S2 vs S3+CG)
    // =========================================================================
    const gtPresence = new Map<GrandTourKey, string>();

    type ClutchBucket = {
      teamMap: Map<
        string,
        {
          jugador: string;
          nombreEquipo: string;
          week1Pts: number;
          week2Pts: number;
          week3StagePts: number;
          finalClassPts: number;
          gts: Set<GrandTourKey>;
        }
      >;
      cyclistMap: Map<
        string,
        {
          ciclista: string;
          jugador: string;
          nombreEquipo: string;
          pais: string;
          week1Pts: number;
          week2Pts: number;
          week3StagePts: number;
          finalClassPts: number;
        }
      >;
      totalPoints: number;
    };

    const makeEmptyBucket = (): ClutchBucket => ({
      teamMap: new Map(),
      cyclistMap: new Map(),
      totalPoints: 0,
    });

    const clutchBuckets: Record<"all" | GrandTourKey, ClutchBucket> = {
      all: makeEmptyBucket(),
      giro: makeEmptyBucket(),
      tour: makeEmptyBucket(),
      vuelta: makeEmptyBucket(),
    };

    const addClutchDetail = (
      bucketKey: "all" | GrandTourKey,
      gtKey: GrandTourKey,
      jugador: string,
      nombreEquipo: string,
      ciclista: string,
      pais: string,
      pts: number,
      slot: "w1" | "w2" | "w3Stage" | "final"
    ) => {
      const bucket = clutchBuckets[bucketKey];
      bucket.totalPoints += pts;

      let t = bucket.teamMap.get(jugador);
      if (!t) {
        t = {
          jugador,
          nombreEquipo,
          week1Pts: 0,
          week2Pts: 0,
          week3StagePts: 0,
          finalClassPts: 0,
          gts: new Set(),
        };
        bucket.teamMap.set(jugador, t);
      }
      t.gts.add(gtKey);
      if (slot === "w1") t.week1Pts += pts;
      else if (slot === "w2") t.week2Pts += pts;
      else if (slot === "w3Stage") t.week3StagePts += pts;
      else t.finalClassPts += pts;

      const cKey = `${jugador}__${normalizeStr(ciclista)}`;
      let c = bucket.cyclistMap.get(cKey);
      if (!c) {
        c = {
          ciclista,
          jugador,
          nombreEquipo,
          pais,
          week1Pts: 0,
          week2Pts: 0,
          week3StagePts: 0,
          finalClassPts: 0,
        };
        bucket.cyclistMap.set(cKey, c);
      }
      if (slot === "w1") c.week1Pts += pts;
      else if (slot === "w2") c.week2Pts += pts;
      else if (slot === "w3Stage") c.week3StagePts += pts;
      else c.finalClassPts += pts;
    };

    validLeaderboard.forEach((p) => {
      (p.detalles || []).forEach((d) => {
        const pts = Number(d.puntosObtenidos) || 0;
        if (pts <= 0 || !d.carrera) return;
        const gtInfo = getGrandTourInfo(d.carrera);
        if (!gtInfo) return;

        gtPresence.set(gtInfo.key, gtInfo.canonicalName);

        let slot: "w1" | "w2" | "w3Stage" | "final" = "final";
        if (isStageDetail(d.tipoResultado, d.etapa)) {
          const stNum = parseStageNumber(d.etapa, d.tipoResultado);
          if (stNum !== null) {
            if (stNum <= 7) slot = "w1";
            else if (stNum <= 14) slot = "w2";
            else slot = "w3Stage";
          } else {
            slot = "w2";
          }
        } else {
          slot = "final";
        }

        const meta = cyclistMetadata?.[d.ciclista] || normMetaMap[normalizeStr(d.ciclista)];
        const pais = meta?.pais || "";

        addClutchDetail("all", gtInfo.key, p.jugador, p.nombreEquipo, d.ciclista, pais, pts, slot);
        addClutchDetail(
          gtInfo.key,
          gtInfo.key,
          p.jugador,
          p.nombreEquipo,
          d.ciclista,
          pais,
          pts,
          slot
        );
      });
    });

    const finalizeClutchBucket = (bucket: ClutchBucket) => {
      const teams: TeamClutchRow[] = Array.from(bucket.teamMap.values())
        .map((t) => {
          const totalGvPts = t.week1Pts + t.week2Pts + t.week3StagePts + t.finalClassPts;
          const week3TotalPts = t.week3StagePts + t.finalClassPts;
          return {
            jugador: t.jugador,
            nombreEquipo: t.nombreEquipo,
            totalGvPts,
            week1Pts: t.week1Pts,
            week2Pts: t.week2Pts,
            week3StagePts: t.week3StagePts,
            finalClassPts: t.finalClassPts,
            week3TotalPts,
            week1Pct: totalGvPts > 0 ? (t.week1Pts / totalGvPts) * 100 : 0,
            week2Pct: totalGvPts > 0 ? (t.week2Pts / totalGvPts) * 100 : 0,
            clutchPct: totalGvPts > 0 ? (week3TotalPts / totalGvPts) * 100 : 0,
            stageClutchDelta: t.week3StagePts - t.week1Pts,
            gtCount: t.gts.size,
          };
        })
        .sort((a, b) => b.clutchPct - a.clutchPct || b.week3TotalPts - a.week3TotalPts);

      const cyclists: CyclistClutchRow[] = Array.from(bucket.cyclistMap.values())
        .map((c) => {
          const totalGvPts = c.week1Pts + c.week2Pts + c.week3StagePts + c.finalClassPts;
          const week3TotalPts = c.week3StagePts + c.finalClassPts;
          return {
            ciclista: c.ciclista,
            jugador: c.jugador,
            nombreEquipo: c.nombreEquipo,
            pais: c.pais,
            totalGvPts,
            week1Pts: c.week1Pts,
            week2Pts: c.week2Pts,
            week3StagePts: c.week3StagePts,
            finalClassPts: c.finalClassPts,
            week3TotalPts,
            clutchPct: totalGvPts > 0 ? (week3TotalPts / totalGvPts) * 100 : 0,
          };
        })
        .sort((a, b) => b.week3TotalPts - a.week3TotalPts || b.clutchPct - a.clutchPct);

      return { teams, cyclists, totalPoints: bucket.totalPoints };
    };

    const gtOrder: GrandTourKey[] = ["giro", "tour", "vuelta"];
    const availableGrandTours = gtOrder
      .filter((k) => gtPresence.has(k))
      .map((k) => ({ key: k, label: gtPresence.get(k)! }));

    const clutchByGt = {
      all: finalizeClutchBucket(clutchBuckets.all),
      giro: finalizeClutchBucket(clutchBuckets.giro),
      tour: finalizeClutchBucket(clutchBuckets.tour),
      vuelta: finalizeClutchBucket(clutchBuckets.vuelta),
    };

    // =========================================================================
    // 2. TASA DE PUNTUACIÓN POR DÍA (Días Puntuando / Días Competidos)
    // =========================================================================
    const cyclistScoringAcc = new Map<
      string,
      {
        ciclista: string;
        jugador: string;
        nombreEquipo: string;
        pais: string;
        equipoBreve: string;
        ronda: string;
        puntos: number;
        scoringDayKeys: Set<string>;
      }
    >();

    // Seed with all drafted riders who have competition days so 0-point riders are included accurately
    electionsRows.forEach((row) => {
      const c = String(getVal(row, "Ciclista") || "").trim();
      if (!c) return;
      const cNorm = normalizeStr(c);
      const owner = normOwnerByCyclist[cNorm];
      if (!owner || isNonDraftTeam(owner)) return;
      if (cyclistScoringAcc.has(cNorm)) return;
      const meta = cyclistMetadata?.[c] || normMetaMap[cNorm];
      cyclistScoringAcc.set(cNorm, {
        ciclista: c,
        jugador: owner,
        nombreEquipo: teamDisplayByPlayer[owner] || owner,
        pais: meta?.pais || String(getVal(row, "País") || getVal(row, "Pais") || ""),
        equipoBreve: meta?.equipoBreve || "",
        ronda: String(meta?.ronda || getVal(row, "Ronda") || ""),
        puntos: 0,
        scoringDayKeys: new Set(),
      });
    });

    validLeaderboard.forEach((p) => {
      (p.detalles || []).forEach((d) => {
        const pts = Number(d.puntosObtenidos) || 0;
        if (pts <= 0 || !d.ciclista) return;
        const cNorm = normalizeStr(d.ciclista);
        const meta = cyclistMetadata?.[d.ciclista] || normMetaMap[cNorm];

        let acc = cyclistScoringAcc.get(cNorm);
        if (!acc) {
          acc = {
            ciclista: d.ciclista,
            jugador: p.jugador,
            nombreEquipo: p.nombreEquipo,
            pais: meta?.pais || "",
            equipoBreve: meta?.equipoBreve || "",
            ronda: String(d.ronda || meta?.ronda || ""),
            puntos: 0,
            scoringDayKeys: new Set(),
          };
          cyclistScoringAcc.set(cNorm, acc);
        }
        acc.puntos += pts;

        // Deduplicate multiple scoring rows on the exact same race-day (e.g., Stage 21 + Final GC)
        const rNorm = normalizeRaceName(d.carrera || "");
        const fechaKey = (d.fecha || "").trim();
        const stNum = parseStageNumber(d.etapa, d.tipoResultado);
        const dayKey = fechaKey
          ? `${rNorm}__f:${fechaKey}`
          : stNum !== null
          ? `${rNorm}__st:${stNum}`
          : `${rNorm}__final`;
        acc.scoringDayKeys.add(dayKey);
      });
    });

    const cyclistScoringRates: CyclistScoringRateRow[] = [];
    const teamScoringMap = new Map<
      string,
      {
        jugador: string;
        nombreEquipo: string;
        puntos: number;
        diasCompetidos: number;
        diasPuntuando: number;
        activeCyclists: number;
      }
    >();

    validLeaderboard.forEach((p) => {
      teamScoringMap.set(p.jugador, {
        jugador: p.jugador,
        nombreEquipo: p.nombreEquipo,
        puntos: 0,
        diasCompetidos: 0,
        diasPuntuando: 0,
        activeCyclists: 0,
      });
    });

    cyclistScoringAcc.forEach((acc, cNorm) => {
      const meta = cyclistMetadata?.[acc.ciclista] || normMetaMap[cNorm];
      const rawDays = meta?.diasCompeticion || 0;
      const uniqueScoringDays = acc.scoringDayKeys.size;
      const diasCompetidos = Math.max(rawDays, uniqueScoringDays);
      if (diasCompetidos <= 0) return;

      const diasPuntuando = Math.min(uniqueScoringDays, diasCompetidos);
      const scoringDayRate = (diasPuntuando / diasCompetidos) * 100;
      const ppd = acc.puntos / diasCompetidos;
      const ptsPerScoringDay = diasPuntuando > 0 ? acc.puntos / diasPuntuando : 0;

      cyclistScoringRates.push({
        ciclista: acc.ciclista,
        jugador: acc.jugador,
        nombreEquipo: acc.nombreEquipo,
        pais: acc.pais,
        equipoBreve: acc.equipoBreve,
        ronda: acc.ronda,
        puntos: acc.puntos,
        diasCompetidos,
        diasPuntuando,
        scoringDayRate,
        ppd,
        ptsPerScoringDay,
      });

      const tAcc = teamScoringMap.get(acc.jugador);
      if (tAcc) {
        tAcc.puntos += acc.puntos;
        tAcc.diasCompetidos += diasCompetidos;
        tAcc.diasPuntuando += diasPuntuando;
        tAcc.activeCyclists += 1;
      }
    });

    cyclistScoringRates.sort(
      (a, b) => b.scoringDayRate - a.scoringDayRate || b.puntos - a.puntos
    );

    const teamScoringRates: TeamScoringRateRow[] = Array.from(teamScoringMap.values())
      .map((t) => ({
        ...t,
        scoringDayRate:
          t.diasCompetidos > 0 ? (t.diasPuntuando / t.diasCompetidos) * 100 : 0,
        ppd: t.diasCompetidos > 0 ? t.puntos / t.diasCompetidos : 0,
        ptsPerScoringDay: t.diasPuntuando > 0 ? t.puntos / t.diasPuntuando : 0,
      }))
      .sort((a, b) => b.scoringDayRate - a.scoringDayRate || b.ppd - a.ppd);

    // =========================================================================
    // 3. ÍNDICE "POULIDOR" (Casi-éxitos: Podios y Top-5 sin victoria)
    // =========================================================================
    const cyclistPoulidorAcc = new Map<
      string,
      {
        ciclista: string;
        jugador: string;
        nombreEquipo: string;
        pais: string;
        wins: number;
        seconds: number;
        thirds: number;
        fourthFifth: number;
        puntos: number;
        seenEvents: Set<string>;
      }
    >();

    const ensureCyclistPoulidor = (ciclista: string, owner: string) => {
      const cNorm = normalizeStr(ciclista);
      let entry = cyclistPoulidorAcc.get(cNorm);
      if (!entry) {
        const meta = cyclistMetadata?.[ciclista] || normMetaMap[cNorm];
        entry = {
          ciclista,
          jugador: owner,
          nombreEquipo: teamDisplayByPlayer[owner] || owner,
          pais: meta?.pais || "",
          wins: 0,
          seconds: 0,
          thirds: 0,
          fourthFifth: 0,
          puntos: 0,
          seenEvents: new Set(),
        };
        cyclistPoulidorAcc.set(cNorm, entry);
      }
      return entry;
    };

    // Scan leaderboard details first (captures exact points and positions)
    validLeaderboard.forEach((p) => {
      (p.detalles || []).forEach((d) => {
        if (!d.ciclista) return;
        const entry = ensureCyclistPoulidor(d.ciclista, p.jugador);
        entry.puntos += Number(d.puntosObtenidos) || 0;

        const pos = parseNumericPosition(d.posicion);
        if (pos === null || pos > 5) return;

        // Ignore secondary jersey intermediate leaders for Poulidor podiums unless real finish/stage/GC
        const t = stripLower(d.tipoResultado);
        if (t.includes("lider") || t.includes("equipo")) return;

        const rNorm = normalizeRaceName(d.carrera || "");
        const evKey = `${rNorm}__${t}__${String(d.etapa || "").trim().toLowerCase()}__${pos}`;
        if (entry.seenEvents.has(evKey)) return;
        entry.seenEvents.add(evKey);

        if (pos === 1) entry.wins++;
        else if (pos === 2) entry.seconds++;
        else if (pos === 3) entry.thirds++;
        else if (pos === 4 || pos === 5) entry.fourthFifth++;
      });
    });

    // Also scan raw resultados rows in case a 4th/5th (or 2nd/3rd) in a smaller race didn't award fantasy points
    resultsRows.forEach((row) => {
      const ciclista = String(getVal(row, "Ciclista") || "").trim();
      const race = String(getVal(row, "Carrera") || "").trim();
      if (!ciclista || !race) return;

      const cNorm = normalizeStr(ciclista);
      const owner = normOwnerByCyclist[cNorm];
      if (!owner || isNonDraftTeam(owner)) return;

      const pos = parseNumericPosition(getVal(row, "Posición") ?? getVal(row, "Pos"));
      if (pos === null || pos > 5) return;

      const tipo = stripLower(String(getVal(row, "Tipo") || ""));
      if (tipo.includes("lider") || tipo.includes("equipo")) return;

      const etapa = String(getVal(row, "Etapa") || "").trim().toLowerCase();
      const evKey = `${normalizeRaceName(race)}__${tipo}__${etapa}__${pos}`;
      const entry = ensureCyclistPoulidor(ciclista, owner);
      if (entry.seenEvents.has(evKey)) return;
      entry.seenEvents.add(evKey);

      if (pos === 1) entry.wins++;
      else if (pos === 2) entry.seconds++;
      else if (pos === 3) entry.thirds++;
      else if (pos === 4 || pos === 5) entry.fourthFifth++;
    });

    const cyclistPoulidorAll: CyclistPoulidorRow[] = Array.from(cyclistPoulidorAcc.values())
      .map((e) => {
        const podiumsWithoutWin = e.seconds + e.thirds;
        const top5WithoutWin = e.seconds + e.thirds + e.fourthFifth;
        const poulidorIndex = e.seconds * 3 + e.thirds * 2 + e.fourthFifth;
        return {
          ciclista: e.ciclista,
          jugador: e.jugador,
          nombreEquipo: e.nombreEquipo,
          pais: e.pais,
          wins: e.wins,
          seconds: e.seconds,
          thirds: e.thirds,
          fourthFifth: e.fourthFifth,
          podiumsWithoutWin,
          top5WithoutWin,
          poulidorIndex,
          puntos: e.puntos,
        };
      })
      .filter((r) => r.top5WithoutWin > 0)
      .sort(
        (a, b) =>
          b.poulidorIndex - a.poulidorIndex ||
          b.seconds - a.seconds ||
          b.top5WithoutWin - a.top5WithoutWin
      );

    const cyclistPoulidorPure = cyclistPoulidorAll.filter((r) => r.wins === 0);

    // =========================================================================
    // 4. RITMO PROYECTADO, JORNADAS DE LÍDER, PARIDAD Y POULIDOR DE EQUIPOS
    // =========================================================================
    // Aggregate points per race (completed) per valid team
    const racePointsByNorm = new Map<
      string,
      {
        raceNorm: string;
        label: string;
        category: string;
        dateTs: number;
        orderIdx: number;
        teamPts: Record<string, number>;
      }
    >();

    validLeaderboard.forEach((p) => {
      (p.detalles || []).forEach((d) => {
        if (!d.carrera) return;
        const pts = Number(d.puntosObtenidos) || 0;
        const rNorm = normalizeRaceName(d.carrera);
        let rObj = racePointsByNorm.get(rNorm);
        if (!rObj) {
          const detDate = parseDate(String(d.fecha || ""));
          rObj = {
            raceNorm: rNorm,
            label: d.carrera,
            category: classifyParityCategory(d.carrera, normRaceCategory[rNorm] || ""),
            dateTs: normRaceDate[rNorm] || detDate || 0,
            orderIdx: normRaceOrderIdx[rNorm] ?? 9999,
            teamPts: {},
          };
          racePointsByNorm.set(rNorm, rObj);
        } else if (!rObj.dateTs && d.fecha) {
          const detDate = parseDate(String(d.fecha));
          if (detDate > 0) rObj.dateTs = detDate;
        }
        rObj.teamPts[p.jugador] = (rObj.teamPts[p.jugador] || 0) + pts;
      });
    });

    const orderedCompletedRaces = Array.from(racePointsByNorm.values()).sort((a, b) => {
      if (a.dateTs !== b.dateTs) {
        if (a.dateTs === 0) return 1;
        if (b.dateTs === 0) return -1;
        return a.dateTs - b.dateTs;
      }
      return a.orderIdx - b.orderIdx || a.label.localeCompare(b.label);
    });

    const completedRacesCount = orderedCompletedRaces.length;
    const totalCalendarRaces = Math.max(carrerasRows.length, completedRacesCount);
    const progressPct =
      totalCalendarRaces > 0 ? (completedRacesCount / totalCalendarRaces) * 100 : 0;

    // Track leader count per chronological race + team Poulidor race finishes + parity margins
    const cumPts: Record<string, number> = {};
    const racesLedCount: Record<string, number> = {};
    const teamPoulidorMap: Record<string, TeamPoulidorRow> = {};

    validLeaderboard.forEach((p) => {
      cumPts[p.jugador] = 0;
      racesLedCount[p.jugador] = 0;
      teamPoulidorMap[p.jugador] = {
        jugador: p.jugador,
        nombreEquipo: p.nombreEquipo,
        raceWins: 0,
        raceSeconds: 0,
        raceThirds: 0,
        raceFourthFifth: 0,
        raceTop5NoWin: 0,
        racePoulidorIndex: 0,
        cyclistTop5NoWin: 0,
        cyclistSeconds: 0,
        cyclistThirds: 0,
      };
    });

    // Attach cyclist-level Poulidor counts to teams
    cyclistPoulidorAll.forEach((c) => {
      const t = teamPoulidorMap[c.jugador];
      if (!t) return;
      t.cyclistTop5NoWin += c.top5WithoutWin;
      t.cyclistSeconds += c.seconds;
      t.cyclistThirds += c.thirds;
    });

    const raceMarginList: RaceMarginHighlight[] = [];
    const parityAcc = new Map<
      string,
      {
        category: string;
        marginsPts: number[];
        marginsPct: number[];
        winnerPtsSum: number;
        tightestRace: string;
        tightestMargin: number;
        biggestBlowoutRace: string;
        biggestBlowoutMargin: number;
      }
    >();

    orderedCompletedRaces.forEach((race) => {
      // 1. Update cumulative points & crown leader(s) after this race
      let maxCum = -1;
      validLeaderboard.forEach((p) => {
        cumPts[p.jugador] += race.teamPts[p.jugador] || 0;
        if (cumPts[p.jugador] > maxCum) maxCum = cumPts[p.jugador];
      });
      if (maxCum > 0) {
        validLeaderboard.forEach((p) => {
          if (Math.abs(cumPts[p.jugador] - maxCum) < 0.001) {
            racesLedCount[p.jugador] = (racesLedCount[p.jugador] || 0) + 1;
          }
        });
      }

      // 2. Rank teams within this race (only teams with > 0 pts)
      const ranked = Object.entries(race.teamPts)
        .filter(([, pts]) => pts > 0)
        .sort((a, b) => b[1] - a[1]);

      if (ranked.length === 0) return;

      // Standard competition ranking (1, 2, 2, 4...)
      let currentRank = 1;
      ranked.forEach(([jugador, pts], idx) => {
        if (idx > 0 && pts < ranked[idx - 1][1]) {
          currentRank = idx + 1;
        }
        const tp = teamPoulidorMap[jugador];
        if (!tp) return;
        if (currentRank === 1) tp.raceWins++;
        else if (currentRank === 2) tp.raceSeconds++;
        else if (currentRank === 3) tp.raceThirds++;
        else if (currentRank === 4 || currentRank === 5) tp.raceFourthFifth++;
      });

      // 3. Parity margin (1st vs 2nd team in this race)
      if (ranked.length >= 2) {
        const [wPlayer, wPts] = ranked[0];
        const [rPlayer, rPts] = ranked[1];
        const marginPts = wPts - rPts;
        const marginPct = wPts > 0 ? (marginPts / wPts) * 100 : 0;

        raceMarginList.push({
          raceName: race.label,
          category: race.category,
          winnerTeam: teamDisplayByPlayer[wPlayer] || wPlayer,
          winnerPts: wPts,
          runnerUpTeam: teamDisplayByPlayer[rPlayer] || rPlayer,
          runnerUpPts: rPts,
          marginPts,
          marginPct,
        });

        let catBucket = parityAcc.get(race.category);
        if (!catBucket) {
          catBucket = {
            category: race.category,
            marginsPts: [],
            marginsPct: [],
            winnerPtsSum: 0,
            tightestRace: race.label,
            tightestMargin: marginPts,
            biggestBlowoutRace: race.label,
            biggestBlowoutMargin: marginPts,
          };
          parityAcc.set(race.category, catBucket);
        }
        catBucket.marginsPts.push(marginPts);
        catBucket.marginsPct.push(marginPct);
        catBucket.winnerPtsSum += wPts;
        if (marginPts < catBucket.tightestMargin) {
          catBucket.tightestMargin = marginPts;
          catBucket.tightestRace = race.label;
        }
        if (marginPts > catBucket.biggestBlowoutMargin) {
          catBucket.biggestBlowoutMargin = marginPts;
          catBucket.biggestBlowoutRace = race.label;
        }
      }
    });

    const teamPoulidor: TeamPoulidorRow[] = Object.values(teamPoulidorMap)
      .map((t) => {
        const raceTop5NoWin = t.raceSeconds + t.raceThirds + t.raceFourthFifth;
        const racePoulidorIndex =
          t.raceSeconds * 3 + t.raceThirds * 2 + t.raceFourthFifth;
        return {
          ...t,
          raceTop5NoWin,
          racePoulidorIndex,
        };
      })
      .sort(
        (a, b) =>
          b.racePoulidorIndex - a.racePoulidorIndex ||
          b.raceSeconds - a.raceSeconds ||
          b.cyclistTop5NoWin - a.cyclistTop5NoWin
      );

    // Recent 5 races average & projected season finish
    const last5Races = orderedCompletedRaces.slice(-5);
    const projectionMultiplier =
      completedRacesCount > 0 ? totalCalendarRaces / completedRacesCount : 1;

    const rawProjections = validLeaderboard
      .map((p) => {
        const currentPoints = p.puntos || 0;
        const avgPerRace =
          completedRacesCount > 0 ? currentPoints / completedRacesCount : 0;
        const projectedPoints = Math.round(currentPoints * projectionMultiplier);
        const racesLed = racesLedCount[p.jugador] || 0;
        const racesLedPct =
          completedRacesCount > 0 ? (racesLed / completedRacesCount) * 100 : 0;
        const recent5Sum = last5Races.reduce(
          (acc, r) => acc + (r.teamPts[p.jugador] || 0),
          0
        );
        const recent5Avg = last5Races.length > 0 ? recent5Sum / last5Races.length : 0;

        return {
          jugador: p.jugador,
          nombreEquipo: p.nombreEquipo,
          currentPoints,
          projectedPoints,
          avgPerRace,
          racesLed,
          racesLedPct,
          recent5Avg,
        };
      })
      .sort((a, b) => b.currentPoints - a.currentPoints);

    const leaderCurrentPts = rawProjections[0]?.currentPoints || 0;
    const leaderProjectedPts = rawProjections[0]?.projectedPoints || 0;

    const teamProjections: TeamProjectionRow[] = rawProjections.map((r) => ({
      ...r,
      gapToLeader: leaderCurrentPts - r.currentPoints,
      projectedGapToLeader: leaderProjectedPts - r.projectedPoints,
    }));

    const parityByCategory: ParityCategoryRow[] = Array.from(parityAcc.values())
      .map((c) => {
        const count = c.marginsPts.length;
        return {
          category: c.category,
          racesCount: count,
          avgMarginPts:
            c.marginsPts.reduce((acc, v) => acc + v, 0) / (count || 1),
          avgMarginPct:
            c.marginsPct.reduce((acc, v) => acc + v, 0) / (count || 1),
          avgWinnerPts: c.winnerPtsSum / (count || 1),
          tightestRace: c.tightestRace,
          tightestMargin: c.tightestMargin,
          biggestBlowoutRace: c.biggestBlowoutRace,
          biggestBlowoutMargin: c.biggestBlowoutMargin,
        };
      })
      .sort((a, b) => b.racesCount - a.racesCount || b.avgMarginPts - a.avgMarginPts);

    const overallAvgMarginPts =
      raceMarginList.length > 0
        ? raceMarginList.reduce((acc, r) => acc + r.marginPts, 0) /
          raceMarginList.length
        : 0;
    const overallAvgMarginPct =
      raceMarginList.length > 0
        ? raceMarginList.reduce((acc, r) => acc + r.marginPct, 0) /
          raceMarginList.length
        : 0;

    const tightestRaceOverall =
      raceMarginList.length > 0
        ? [...raceMarginList].sort(
            (a, b) => a.marginPts - b.marginPts || b.winnerPts - a.winnerPts
          )[0]
        : null;

    const biggestBlowoutOverall =
      raceMarginList.length > 0
        ? [...raceMarginList].sort((a, b) => b.marginPts - a.marginPts)[0]
        : null;

    return {
      hasData: validLeaderboard.length > 0,
      validTeamsCount: validLeaderboard.length,
      availableGrandTours,
      clutchByGt,
      cyclistScoringRates,
      teamScoringRates,
      cyclistPoulidorAll,
      cyclistPoulidorPure,
      teamPoulidor,
      totalCalendarRaces,
      completedRacesCount,
      progressPct,
      teamProjections,
      parityByCategory,
      overallAvgMarginPts,
      overallAvgMarginPct,
      tightestRaceOverall,
      biggestBlowoutOverall,
    };
  }, [
    files,
    leaderboard,
    cyclistMetadata,
    raceCategoryByName,
    playerByCyclist,
    playerTeamMap,
  ]);
}
