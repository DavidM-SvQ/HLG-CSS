import { useMemo } from "react";
import { AppState, CyclistMetadata, PlayerScore } from "../../../../lib/types";
import { getVal, normalizeStr, parseDate } from "../../../../lib/data-processing";
import { isGrandTour, isIgnoredCyclistName, isMonument, isSameRace } from "../../../../lib/cyclingDomain";
import { DRAFT_RANK_MAP } from "../../../../lib/constants";

export type PredictionSource =
  | "Histórico categoría"
  | "Histórico disciplina"
  | "Histórico global"
  | "Base Ronda Draft";

export interface PredictedCyclist {
  ciclista: string;
  jugador: string;
  equipoLabel: string;
  equipoNombre: string;
  ronda: string;
  dorsal: string;
  priorRacesCount: number;
  sameCatRacesCount: number;
  globalAvg: number;
  sameCatAvg: number | null;
  seasonAccumPoints: number;
  formFactor: number;
  xPts: number;
  sigma: number;
  source: PredictionSource;
  isDebut: boolean;
  actualPoints: number | null;
  delta: number | null;
}

export interface PredictedTeam {
  jugador: string;
  equipoNombre: string;
  equipoLabel: string;
  orden: string;
  startersCount: number;
  seasonAccumPoints: number;
  xPts: number;
  rangeMin: number;
  rangeMax: number;
  winProbPct: number;
  coveragePct: number;
  confidence: "Alta" | "Media" | "Baja";
  topRider: PredictedCyclist | null;
  riders: PredictedCyclist[];
  actualPoints: number | null;
  delta: number | null;
}

export interface RacePredictorReport {
  raceName: string;
  raceCategory: string;
  isStageRace: boolean;
  baremoPool: number;
  categoryMultiplier: number;
  calibrationFactor: number;
  totalStarters: number;
  historicalCoveragePct: number;
  hasActualResults: boolean;
  actualWinnerTeam: string | null;
  predictedTop3MatchedWinner: boolean;
  teams: PredictedTeam[];
  cyclists: PredictedCyclist[];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function isCategoryStageRace(category: string, raceName: string, racePoints: any[]): boolean {
  if (isGrandTour(raceName)) return true;
  const cat = normalizeStr(category);
  if (cat.startsWith("2.") || cat === "gv" || cat.includes("gran vuelta") || cat.includes("vuelta")) {
    return true;
  }
  if (cat.startsWith("1.") || isMonument(raceName, category)) {
    return false;
  }
  return racePoints.some((p) => {
    const t = normalizeStr(String(getVal(p, "Tipo") || ""));
    return t.includes("etapa") || t.includes("general") || t === "cg";
  });
}

function defaultCategoryMultiplier(category: string, raceName: string): number {
  if (isGrandTour(raceName)) return 2.5;
  if (isMonument(raceName, category)) return 1.55;
  const cat = normalizeStr(category);
  if (cat === "gv") return 2.5;
  if (cat.includes("2.uwt") || cat.includes("2uwt")) return 1.35;
  if (cat.includes("1.uwt") || cat.includes("1uwt")) return 1.05;
  if (cat.includes("2.pro") || cat.includes("2pro")) return 0.9;
  if (cat.includes("1.pro") || cat.includes("1pro")) return 0.8;
  if (cat.includes("2.1")) return 0.72;
  if (cat.includes("1.1")) return 0.62;
  return 1.0;
}

function estimateBaremoPool(racePoints: any[], category: string, raceName: string, isStage: boolean): number {
  if (!racePoints || racePoints.length === 0) return 0;

  let stageSum = 0;
  let nonStageSum = 0;
  racePoints.forEach((p) => {
    const pts = Number(getVal(p, "Puntos") || 0);
    if (!Number.isFinite(pts) || pts <= 0) return;
    const tipo = normalizeStr(String(getVal(p, "Tipo") || ""));
    if (tipo.includes("etapa") && !tipo.includes("general")) {
      stageSum += pts;
    } else {
      nonStageSum += pts;
    }
  });

  if (!isStage) {
    return Math.round(stageSum + nonStageSum);
  }

  let estStages = 6;
  const cat = normalizeStr(category);
  if (isGrandTour(raceName) || cat === "gv") estStages = 21;
  else if (cat.includes("2.uwt")) estStages = 7;
  else if (cat.includes("2.pro") || cat.includes("2.1")) estStages = 5;

  return Math.round(nonStageSum + stageSum * estStages);
}

export function useRacePredictorData(params: {
  publicStartlistRace: string;
  files: AppState;
  leaderboard: PlayerScore[];
  cyclistMetadata: Record<string, CyclistMetadata>;
  cyclistRoundMap: Record<string, string>;
  playerTeamMap: Record<string, string>;
  playerOrderMap: Record<string, string>;
  raceCategoryByName: Record<string, string>;
}): RacePredictorReport {
  const {
    publicStartlistRace,
    files,
    leaderboard,
    cyclistMetadata,
    cyclistRoundMap,
    playerTeamMap,
    playerOrderMap,
    raceCategoryByName,
  } = params;

  return useMemo(() => {
    const emptyReport: RacePredictorReport = {
      raceName: publicStartlistRace,
      raceCategory: "",
      isStageRace: false,
      baremoPool: 0,
      categoryMultiplier: 1,
      calibrationFactor: 1,
      totalStarters: 0,
      historicalCoveragePct: 0,
      hasActualResults: false,
      actualWinnerTeam: null,
      predictedTop3MatchedWinner: false,
      teams: [],
      cyclists: [],
    };

    if (!publicStartlistRace) return emptyReport;

    const startlistRaw = files?.startlist?.data;
    const startlistArr = Array.isArray(startlistRaw)
      ? startlistRaw
      : startlistRaw
      ? [startlistRaw]
      : [];
    const selectedStartlist = startlistArr.find(
      (sl) => sl && sl.carrera && isSameRace(String(sl.carrera), publicStartlistRace)
    );
    if (!selectedStartlist) return emptyReport;

    // 1. Race category & baremo
    const carrerasRows = Array.isArray(files?.carreras?.data) ? files.carreras.data : [];
    const raceCalMatch = carrerasRows.find((c) =>
      isSameRace(String(getVal(c, "Carrera") || getVal(c, "Prueba") || ""), publicStartlistRace)
    );
    const raceCategory =
      raceCategoryByName[publicStartlistRace] ||
      String(getVal(raceCalMatch, "Categoría") || getVal(raceCalMatch, "Categoria") || "").trim();

    const puntosRows = Array.isArray(files?.puntos?.data) ? files.puntos.data : [];
    const racePoints = raceCategory
      ? puntosRows.filter(
          (p) => normalizeStr(String(getVal(p, "Categoría") || "")) === normalizeStr(raceCategory)
        )
      : [];

    const isStageRace = isCategoryStageRace(raceCategory, publicStartlistRace, racePoints);
    const baremoPool = estimateBaremoPool(racePoints, raceCategory, publicStartlistRace, isStageRace);

    // Helper: lookup category & date for any race
    const raceMetaCache = new Map<string, { category: string; dateTs: number; isStage: boolean }>();
    const getRaceMeta = (rName: string) => {
      const existing = raceMetaCache.get(rName);
      if (existing) return existing;
      const directCat = raceCategoryByName[rName] || "";
      const cal = carrerasRows.find((c) =>
        isSameRace(String(getVal(c, "Carrera") || getVal(c, "Prueba") || ""), rName)
      );
      const cat =
        directCat ||
        String(getVal(cal, "Categoría") || getVal(cal, "Categoria") || "").trim();
      const dateTs = parseDate(String(getVal(cal, "Fecha") || ""));
      const meta = {
        category: cat,
        dateTs,
        isStage: isCategoryStageRace(cat, rName, []),
      };
      raceMetaCache.set(rName, meta);
      return meta;
    };

    // 2. Build historical points per (cyclistNorm, raceName) & per race totals, EXCLUDING target race
    const riderRacePoints = new Map<string, Map<string, number>>();
    const raceLeagueTotalPoints = new Map<string, number>();
    const actualCyclistPoints = new Map<string, number>();
    const actualTeamPoints = new Map<string, number>();
    let hasActualResults = false;

    (leaderboard || []).forEach((player) => {
      if (!player || player.nombreEquipo === "No draft" || player.jugador === "No draft") {
        return;
      }
      const detalles = Array.isArray(player.detalles) ? player.detalles : [];
      detalles.forEach((d) => {
        const rName = String(d.carrera || "").trim();
        const cName = String(d.ciclista || "").trim();
        const pts = Number(d.puntosObtenidos || 0);
        if (!rName || !cName) return;

        const cNorm = normalizeStr(cName);
        if (isSameRace(rName, publicStartlistRace)) {
          hasActualResults = true;
          actualCyclistPoints.set(cNorm, (actualCyclistPoints.get(cNorm) || 0) + pts);
          actualTeamPoints.set(
            player.jugador,
            (actualTeamPoints.get(player.jugador) || 0) + pts
          );
          return;
        }

        raceLeagueTotalPoints.set(rName, (raceLeagueTotalPoints.get(rName) || 0) + pts);

        let rMap = riderRacePoints.get(cNorm);
        if (!rMap) {
          rMap = new Map();
          riderRacePoints.set(cNorm, rMap);
        }
        rMap.set(rName, (rMap.get(rName) || 0) + pts);
      });
    });

    // Also include 0-point race participations from files.resultados so averages reflect true starts!
    const riderParticipations = new Map<string, Set<string>>();
    const resultadosRows = Array.isArray(files?.resultados?.data) ? files.resultados.data : [];
    resultadosRows.forEach((row) => {
      const rName = String(getVal(row, "Carrera") || "").trim();
      const cName = String(getVal(row, "Ciclista") || "").trim();
      if (!rName || !cName) return;
      if (isSameRace(rName, publicStartlistRace)) {
        hasActualResults = true;
        return;
      }
      if (isIgnoredCyclistName(cName)) return;
      const cNorm = normalizeStr(cName);
      let set = riderParticipations.get(cNorm);
      if (!set) {
        set = new Set();
        riderParticipations.set(cNorm, set);
      }
      set.add(rName);
    });

    // Ensure every race where a rider scored points is also in their participation set
    riderRacePoints.forEach((rMap, cNorm) => {
      let set = riderParticipations.get(cNorm);
      if (!set) {
        set = new Set();
        riderParticipations.set(cNorm, set);
      }
      rMap.forEach((_pts, rName) => set!.add(rName));
    });

    // 3. Compute category multiplier from completed races (or canonical cycling tier prior)
    const completedRacePools = Array.from(raceLeagueTotalPoints.entries());
    const leagueAvgRacePool =
      completedRacePools.length > 0
        ? completedRacePools.reduce((s, [, p]) => s + p, 0) / completedRacePools.length
        : 0;

    const targetCatNorm = normalizeStr(raceCategory);
    const sameCatPools = targetCatNorm
      ? completedRacePools.filter(
          ([rName]) => normalizeStr(getRaceMeta(rName).category) === targetCatNorm
        )
      : [];
    const sameTypePools = completedRacePools.filter(
      ([rName]) => getRaceMeta(rName).isStage === isStageRace
    );

    let categoryMultiplier = defaultCategoryMultiplier(raceCategory, publicStartlistRace);
    if (leagueAvgRacePool > 0) {
      if (sameCatPools.length >= 2) {
        const avgCat =
          sameCatPools.reduce((s, [, p]) => s + p, 0) / sameCatPools.length;
        categoryMultiplier = avgCat / leagueAvgRacePool;
      } else if (sameCatPools.length === 1) {
        const empirical = sameCatPools[0][1] / leagueAvgRacePool;
        categoryMultiplier = empirical * 0.6 + categoryMultiplier * 0.4;
      } else if (baremoPool > 0 && sameTypePools.length >= 1) {
        const avgType =
          sameTypePools.reduce((s, [, p]) => s + p, 0) / sameTypePools.length;
        const typeRatio = avgType / leagueAvgRacePool;
        categoryMultiplier = typeRatio * 0.5 + categoryMultiplier * 0.5;
      }
    }
    categoryMultiplier = clamp(categoryMultiplier, 0.45, 3.2);

    // 4. Compute draft round priors (avg points per race per draft round across league)
    const roundStats = new Map<string, { totalPts: number; totalRaces: number }>();
    let globalDraftPts = 0;
    let globalDraftRaces = 0;

    Object.entries(cyclistRoundMap || {}).forEach(([cName, roundRaw]) => {
      const round = String(roundRaw || "").trim();
      if (!round) return;
      const cNorm = normalizeStr(cName);
      const racesSet = riderParticipations.get(cNorm);
      const nRaces = racesSet ? racesSet.size : 0;
      if (nRaces === 0) return;

      const ptsMap = riderRacePoints.get(cNorm);
      let pts = 0;
      ptsMap?.forEach((v) => {
        pts += v;
      });

      const curr = roundStats.get(round) || { totalPts: 0, totalRaces: 0 };
      curr.totalPts += pts;
      curr.totalRaces += nRaces;
      roundStats.set(round, curr);

      globalDraftPts += pts;
      globalDraftRaces += nRaces;
    });

    const fallbackGlobalAvgPerRace =
      globalDraftRaces > 0 ? globalDraftPts / globalDraftRaces : 8;

    const getRoundPrior = (round: string): number => {
      const st = roundStats.get(round);
      if (st && st.totalRaces >= 3) {
        return st.totalPts / st.totalRaces;
      }
      // Graceful fallback scaled by round number if round has little data yet
      const rNum = parseInt(round, 10);
      if (!isNaN(rNum) && rNum >= 1) {
        const decay = Math.max(0.35, 1.45 - (rNum - 1) * 0.08);
        return fallbackGlobalAvgPerRace * decay;
      }
      return fallbackGlobalAvgPerRace * 0.7;
    };

    // 5. Evaluate every drafted starter in selectedStartlist
    const rawPredictedCyclists: PredictedCyclist[] = [];
    const seenCyclists = new Set<string>();

    const grupos = Array.isArray(selectedStartlist.resultados)
      ? selectedStartlist.resultados
      : [];

    grupos.forEach((grupo) => {
      const jugador = String(grupo?.jugador || "").trim();
      if (!jugador || jugador === "No draft") return;

      const equipoNombre = playerTeamMap[jugador] || jugador;
      const orden = playerOrderMap[jugador] || DRAFT_RANK_MAP[jugador] || "99";
      const equipoLabel = `${equipoNombre} [#${orden}]`;

      const lista = Array.isArray(grupo?.ciclistas) ? grupo.ciclistas : [];
      lista.forEach((item) => {
        const ciclista = (typeof item === "string" ? item : item?.nombre || "").trim();
        const dorsal = typeof item === "string" ? "" : String(item?.dorsal || "").trim();
        if (!ciclista) return;

        const cNorm = normalizeStr(ciclista);
        const dedupKey = `${jugador}__${cNorm}`;
        if (seenCyclists.has(dedupKey)) return;
        seenCyclists.add(dedupKey);

        const ronda = String(
          cyclistRoundMap[ciclista] || cyclistMetadata[ciclista]?.ronda || ""
        ).trim();

        const participatedRaces = Array.from(riderParticipations.get(cNorm) || []);
        const ptsMap = riderRacePoints.get(cNorm);

        const raceHistory = participatedRaces
          .map((rName) => {
            const meta = getRaceMeta(rName);
            return {
              raceName: rName,
              category: meta.category,
              isStage: meta.isStage,
              dateTs: meta.dateTs,
              points: ptsMap?.get(rName) || 0,
            };
          })
          .sort((a, b) => a.dateTs - b.dateTs);

        const priorRacesCount = raceHistory.length;
        const totalPriorPts = raceHistory.reduce((s, h) => s + h.points, 0);
        const globalAvg = priorRacesCount > 0 ? totalPriorPts / priorRacesCount : 0;

        const sameCatEntries = targetCatNorm
          ? raceHistory.filter((h) => normalizeStr(h.category) === targetCatNorm)
          : [];
        const sameCatRacesCount = sameCatEntries.length;
        const sameCatAvg =
          sameCatRacesCount > 0
            ? sameCatEntries.reduce((s, h) => s + h.points, 0) / sameCatRacesCount
            : null;

        const sameTypeEntries = raceHistory.filter((h) => h.isStage === isStageRace);
        const sameTypeAvg =
          sameTypeEntries.length > 0
            ? sameTypeEntries.reduce((s, h) => s + h.points, 0) / sameTypeEntries.length
            : null;

        // Empirical Bayes blended expectation
        const scaledGlobal = globalAvg * categoryMultiplier;
        let baseRate = 0;
        let source: PredictionSource = "Base Ronda Draft";

        if (sameCatRacesCount > 0 && sameCatAvg !== null) {
          const wCat = sameCatRacesCount / (sameCatRacesCount + 2);
          baseRate = wCat * sameCatAvg + (1 - wCat) * scaledGlobal;
          source = "Histórico categoría";
        } else if (sameTypeEntries.length > 0 && sameTypeAvg !== null) {
          const wType = sameTypeEntries.length / (sameTypeEntries.length + 3);
          const typeScaled = sameTypeAvg * clamp(categoryMultiplier / (isStageRace ? 1.25 : 0.9), 0.7, 1.8);
          baseRate = wType * typeScaled + (1 - wType) * scaledGlobal;
          source = "Histórico disciplina";
        } else if (priorRacesCount > 0) {
          baseRate = scaledGlobal;
          source = "Histórico global";
        } else {
          const roundPrior = getRoundPrior(ronda);
          baseRate = roundPrior * categoryMultiplier * 0.85;
          source = "Base Ronda Draft";
        }

        // Recent Form Factor (last 3 races vs season avg, smoothly damped into [0.85, 1.20])
        let formFactor = 1.0;
        if (priorRacesCount >= 3 && globalAvg > 0) {
          const recentSlice = raceHistory.slice(-3);
          const recentAvg =
            recentSlice.reduce((s, h) => s + h.points, 0) / recentSlice.length;
          const rawRatio = recentAvg / globalAvg;
          formFactor = clamp(1 + (rawRatio - 1) * 0.35, 0.85, 1.2);
        }

        const rawXPts = Math.max(0, baseRate * formFactor);

        // Rider variance estimate
        let sigma = rawXPts * 0.7 + 5;
        if (priorRacesCount >= 3) {
          const mean = globalAvg;
          const variance =
            raceHistory.reduce((acc, h) => acc + Math.pow(h.points - mean, 2), 0) /
            priorRacesCount;
          const stdDev = Math.sqrt(variance) * categoryMultiplier;
          sigma = clamp(stdDev, rawXPts * 0.35 + 2, rawXPts * 1.15 + 10);
        }

        const actualPts = hasActualResults ? actualCyclistPoints.get(cNorm) || 0 : null;

        rawPredictedCyclists.push({
          ciclista,
          jugador,
          equipoLabel,
          equipoNombre,
          ronda,
          dorsal,
          priorRacesCount,
          sameCatRacesCount,
          globalAvg: Number(globalAvg.toFixed(1)),
          sameCatAvg: sameCatAvg !== null ? Number(sameCatAvg.toFixed(1)) : null,
          seasonAccumPoints: Math.round(totalPriorPts),
          formFactor: Number(formFactor.toFixed(2)),
          xPts: rawXPts,
          sigma,
          source,
          isDebut: priorRacesCount === 0,
          actualPoints: actualPts,
          delta: null,
        });
      });
    });

    // 6. Soft pool calibration against baremo ceiling
    const rawTotalXPts = rawPredictedCyclists.reduce((s, c) => s + c.xPts, 0);
    let calibrationFactor = 1.0;
    if (baremoPool > 0 && rawTotalXPts > baremoPool * 1.15) {
      calibrationFactor = (baremoPool * 1.15) / rawTotalXPts;
    }

    const cyclists: PredictedCyclist[] = rawPredictedCyclists
      .map((c) => {
        const calibratedXPts = Number((c.xPts * calibrationFactor).toFixed(1));
        const calibratedSigma = Number((c.sigma * calibrationFactor).toFixed(1));
        return {
          ...c,
          xPts: calibratedXPts,
          sigma: calibratedSigma,
          delta:
            c.actualPoints !== null
              ? Number((c.actualPoints - calibratedXPts).toFixed(1))
              : null,
        };
      })
      .sort((a, b) => b.xPts - a.xPts || a.ciclista.localeCompare(b.ciclista));

    // 7. Aggregate by manager team (all league teams, excluding No draft)
    const mapToUse =
      Object.keys(playerOrderMap || {}).length > 0 ? playerOrderMap : DRAFT_RANK_MAP;

    const allManagerKeys = new Set<string>(
      Object.keys(mapToUse).filter((k) => k && k !== "No draft")
    );
    cyclists.forEach((c) => {
      if (c.jugador && c.jugador !== "No draft") allManagerKeys.add(c.jugador);
    });

    const teamsIntermediate = Array.from(allManagerKeys).map((jugador) => {
      const orden = mapToUse[jugador] || "99";
      const equipoNombre = playerTeamMap[jugador] || jugador;
      const equipoLabel = `${equipoNombre} [#${orden}]`;
      const teamRiders = cyclists.filter((c) => c.jugador === jugador);
      const startersCount = teamRiders.length;
      const seasonAccumPoints = teamRiders.reduce((s, r) => s + r.seasonAccumPoints, 0);
      const xPts = Number(teamRiders.reduce((s, r) => s + r.xPts, 0).toFixed(1));
      const teamSigma = Math.sqrt(
        teamRiders.reduce((s, r) => s + r.sigma * r.sigma, 0)
      );
      const rangeMin = startersCount > 0 ? Math.max(0, Math.round(xPts - 0.67 * teamSigma)) : 0;
      const rangeMax = startersCount > 0 ? Math.round(xPts + 0.67 * teamSigma) : 0;

      const withHistoryCount = teamRiders.filter((r) => !r.isDebut).length;
      const coveragePct =
        startersCount > 0 ? Math.round((withHistoryCount / startersCount) * 100) : 0;

      const confidence: "Alta" | "Media" | "Baja" =
        startersCount === 0
          ? "Baja"
          : coveragePct >= 75
          ? "Alta"
          : coveragePct >= 40
          ? "Media"
          : "Baja";

      const actualPts = hasActualResults ? actualTeamPoints.get(jugador) || 0 : null;

      return {
        jugador,
        equipoNombre,
        equipoLabel,
        orden,
        startersCount,
        seasonAccumPoints,
        xPts,
        teamSigma,
        rangeMin,
        rangeMax,
        coveragePct,
        confidence,
        topRider: teamRiders[0] || null,
        riders: teamRiders,
        actualPoints: actualPts,
        delta: actualPts !== null ? Number((actualPts - xPts).toFixed(1)) : null,
      };
    });

    // Analytical softmax Win Probability among active teams
    const activeTeams = teamsIntermediate.filter((t) => t.startersCount > 0);
    const avgSigma =
      activeTeams.length > 0
        ? activeTeams.reduce((s, t) => s + t.teamSigma, 0) / activeTeams.length
        : 20;
    const temperature = Math.max(12, avgSigma * 0.85);
    const maxXPts = activeTeams.reduce((m, t) => Math.max(m, t.xPts), 0);

    const expScores = new Map<string, number>();
    let expSum = 0;
    activeTeams.forEach((t) => {
      const val = Math.exp((t.xPts - maxXPts) / temperature);
      expScores.set(t.jugador, val);
      expSum += val;
    });

    const teams: PredictedTeam[] = teamsIntermediate
      .map(({ teamSigma: _sigma, ...rest }) => {
        const prob =
          rest.startersCount > 0 && expSum > 0
            ? Number((((expScores.get(rest.jugador) || 0) / expSum) * 100).toFixed(1))
            : 0;
        return {
          ...rest,
          winProbPct: prob,
        };
      })
      .sort((a, b) => b.xPts - a.xPts || b.startersCount - a.startersCount);

    const totalStarters = cyclists.length;
    const startersWithHistory = cyclists.filter((c) => !c.isDebut).length;
    const historicalCoveragePct =
      totalStarters > 0 ? Math.round((startersWithHistory / totalStarters) * 100) : 0;

    let actualWinnerTeam: string | null = null;
    let predictedTop3MatchedWinner = false;
    if (hasActualResults && teams.length > 0) {
      const byActual = [...teams].sort(
        (a, b) => (b.actualPoints || 0) - (a.actualPoints || 0)
      );
      if ((byActual[0]?.actualPoints || 0) > 0) {
        actualWinnerTeam = byActual[0].equipoLabel;
        const top3Pred = teams.slice(0, 3).map((t) => t.jugador);
        predictedTop3MatchedWinner = top3Pred.includes(byActual[0].jugador);
      }
    }

    return {
      raceName: publicStartlistRace,
      raceCategory,
      isStageRace,
      baremoPool,
      categoryMultiplier: Number(categoryMultiplier.toFixed(2)),
      calibrationFactor: Number(calibrationFactor.toFixed(2)),
      totalStarters,
      historicalCoveragePct,
      hasActualResults,
      actualWinnerTeam,
      predictedTop3MatchedWinner,
      teams,
      cyclists,
    };
  }, [
    publicStartlistRace,
    files,
    leaderboard,
    cyclistMetadata,
    cyclistRoundMap,
    playerTeamMap,
    playerOrderMap,
    raceCategoryByName,
  ]);
}
