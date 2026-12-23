import { useMemo } from "react";
import { AppState, CyclistMetadata, PlayerScore } from "../../../../lib/types";
import { getVal, normalizeStr } from "../../../../lib/data-processing";
import {
  isGrandTour,
  isMonument,
  isRetiredPosition,
  isSameRace,
  normalizeRaceName,
} from "../../../../lib/cyclingDomain";
import { isNonDraftTeam } from "../../../../lib/hooks/useHallOfFame";

export interface CyclistVorRow {
  ciclista: string;
  jugador: string;
  nombreEquipo: string;
  ronda: number;
  eleccion: number;
  pais: string;
  equipoBreve: string;
  puntos: number;
  roundMedian: number;
  roundMean: number;
  vor: number;
  carrerasDisputadas: number;
}

export interface RoundVorSummary {
  ronda: number;
  picksCount: number;
  median: number;
  mean: number;
  maxPoints: number;
  bestCyclist: string;
}

export interface TeamVorSummary {
  jugador: string;
  nombreEquipo: string;
  totalPoints: number;
  totalVor: number;
  avgVor: number;
  picksCount: number;
  positiveVorCount: number;
  bestPick: CyclistVorRow | null;
  worstPick: CyclistVorRow | null;
}

export type ConcentrationProfile =
  | "Bloque Sólido"
  | "Equilibrado"
  | "Dependiente de Líder"
  | "Sin datos";

export type ConsistencyProfile =
  | "Diésel"
  | "Equilibrado"
  | "Francotirador"
  | "Sin datos";

export interface TeamConcentrationRow {
  jugador: string;
  nombreEquipo: string;
  totalPoints: number;
  scoringCyclists: number;
  rosterSize: number;
  top1Name: string;
  top1Points: number;
  top1Pct: number;
  top3Points: number;
  top3Pct: number;
  hhi: number; // 0 to 10000
  effectiveLeaders: number;
  profile: ConcentrationProfile;
}

export interface TeamConsistencyRow {
  jugador: string;
  nombreEquipo: string;
  totalPoints: number;
  racesTotal: number;
  scoringRaces: number;
  scoringRate: number;
  meanPerRace: number;
  stdDev: number;
  cv: number; // %
  maxRacePoints: number;
  maxRaceName: string;
  bestRaceSharePct: number;
  profile: ConsistencyProfile;
}

export interface TeamDnaBreakdown {
  jugador: string;
  nombreEquipo: string;
  totalPoints: number;
  // Race specialty %
  grandesVueltasPct: number;
  monumentosPct: number;
  clasicasPct: number;
  vueltasPct: number;
  // Raw points by race specialty
  grandesVueltasPts: number;
  monumentosPts: number;
  clasicasPts: number;
  vueltasPts: number;
  // Scoring type %
  etapasPct: number;
  generalesPct: number;
  clasicasDiaPct: number;
  maillotsPct: number;
  // Raw points by scoring type
  etapasPts: number;
  generalesPts: number;
  clasicasDiaPts: number;
  maillotsPts: number;
}

export interface TeamStartlistConversionRow {
  jugador: string;
  nombreEquipo: string;
  racesTracked: number;
  convocados: number;
  puntuaron: number;
  conversionRate: number;
  puntosGenerados: number;
  avgPtsPerStarter: number;
}

export interface RetirementIncident {
  ciclista: string;
  carrera: string;
  status: string;
  lostDays: number;
  early: boolean;
}

export interface TeamBadLuckRow {
  jugador: string;
  nombreEquipo: string;
  totalRetirements: number;
  dnfCount: number;
  dnsCount: number;
  otherRetCount: number;
  earlyRetirements: number;
  estimatedLostDays: number;
  totalRaceStarts: number;
  retirementRate: number;
  incidents: RetirementIncident[];
}

export interface TeamGenerationalRow {
  jugador: string;
  nombreEquipo: string;
  totalPoints: number;
  u25Points: number;
  u25Pct: number;
  u25Count: number;
  primePoints: number;
  primePct: number;
  primeCount: number;
  veteranPoints: number;
  veteranPct: number;
  veteranCount: number;
  unknownPoints: number;
  avgAgeWeighted: number | null;
  topU25Name: string;
  topU25Points: number;
  topU25Age: number | null;
}

export interface ManagerStrategyData {
  hasDraftData: boolean;
  validTeamsCount: number;
  // 1. VOR
  roundSummaries: RoundVorSummary[];
  cyclistVorList: CyclistVorRow[];
  topSteals: CyclistVorRow[];
  topBluffs: CyclistVorRow[];
  teamVorRanking: TeamVorSummary[];
  // 2. Concentration
  teamConcentration: TeamConcentrationRow[];
  // 3. Team DNA
  teamDnaList: TeamDnaBreakdown[];
  leagueDnaAverage: TeamDnaBreakdown;
  // 4. Consistency
  teamConsistency: TeamConsistencyRow[];
  leagueMedianCv: number;
  // 5. Startlist Conversion
  teamStartlistConversion: TeamStartlistConversionRow[];
  startlistRacesCompletedCount: number;
  startlistRacesTotalCount: number;
  // 6. Bad Luck / Retirements
  teamBadLuck: TeamBadLuckRow[];
  totalLeagueRetirements: number;
  // 7. Generational / Maillot Blanco
  teamGenerational: TeamGenerationalRow[];
  seasonYear: number;
}

function calcMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function stripLower(val: string): string {
  return (val || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function extractStageNumber(etapa?: string | number, tipo?: string): number | null {
  const combined = `${etapa ?? ""} ${tipo ?? ""}`.trim();
  if (!combined) return null;
  const match = combined.match(/\d+/);
  if (!match) return null;
  const parsed = parseInt(match[0], 10);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 30 ? parsed : null;
}

function classifyRaceSpecialty(
  raceName: string,
  category: string,
  tipoResultado: string,
  etapa?: string
): "grandesVueltas" | "monumentos" | "clasicas" | "vueltas" {
  if (isGrandTour(raceName)) return "grandesVueltas";
  if (isMonument(raceName, category)) return "monumentos";

  const catClean = (category || "").trim().toUpperCase();
  if (
    catClean.startsWith("1.") ||
    catClean === "1" ||
    catClean.includes("CLASICA") ||
    catClean.includes("CLÁSICA") ||
    catClean === "CM" ||
    catClean === "CE" ||
    catClean === "CN" ||
    catClean === "JO" ||
    catClean.startsWith("WC") ||
    catClean.startsWith("EC")
  ) {
    return "clasicas";
  }

  if (
    catClean.startsWith("2.") ||
    catClean === "2" ||
    catClean.includes("VUELTA") ||
    catClean.includes("TOUR") ||
    catClean.includes("GV")
  ) {
    return "vueltas";
  }

  // Fallback heuristic when race category is absent
  const tipoClean = stripLower(tipoResultado);
  if (
    etapa ||
    tipoClean.includes("etapa") ||
    tipoClean.includes("general") ||
    tipoClean.includes("cg") ||
    tipoClean.includes("montana") ||
    tipoClean.includes("joven") ||
    tipoClean.includes("lider")
  ) {
    return "vueltas";
  }

  return "clasicas";
}

function classifyScoringType(
  tipoResultado: string,
  raceSpecialty: "grandesVueltas" | "monumentos" | "clasicas" | "vueltas"
): "etapas" | "generales" | "clasicasDia" | "maillots" {
  const t = stripLower(tipoResultado);

  if (
    t.includes("montana") ||
    t.includes("regularidad") ||
    t.includes("puntos") ||
    t.includes("joven") ||
    t.includes("lider") ||
    t.includes("maillot") ||
    t.includes("combinada") ||
    t.includes("metas") ||
    t.includes("combatividad") ||
    t.includes("secundaria") ||
    t.includes("equipo")
  ) {
    return "maillots";
  }

  if (
    t.includes("etapa") ||
    t.includes("stage") ||
    t.includes("prologo") ||
    t.includes("cri") ||
    t.includes("cre") ||
    t.includes("contrarreloj") ||
    t.includes("sector")
  ) {
    return "etapas";
  }

  if (
    t.includes("general") ||
    t === "cg" ||
    t === "gc" ||
    t.includes("clasificacion general")
  ) {
    return "generales";
  }

  // "Clasificación final" depends on whether it's a 1-day race or a stage race
  if (raceSpecialty === "grandesVueltas" || raceSpecialty === "vueltas") {
    return "generales";
  }

  return "clasicasDia";
}

export interface UseManagerStrategyParams {
  files: AppState;
  leaderboard: PlayerScore[];
  cyclistMetadata: Record<string, CyclistMetadata>;
  cyclistRoundMap: Record<string, string>;
  raceCategoryByName: Record<string, string>;
  playerByCyclist: Record<string, string>;
  playerTeamMap: Record<string, string>;
  selectedSeason: string;
}

export function useManagerStrategyData({
  files,
  leaderboard,
  cyclistMetadata,
  cyclistRoundMap,
  raceCategoryByName,
  playerByCyclist,
  playerTeamMap,
  selectedSeason,
}: UseManagerStrategyParams): ManagerStrategyData {
  return useMemo(() => {
    const seasonYear = parseInt(selectedSeason || "", 10) || new Date().getFullYear();

    // Valid teams strictly excluding "No draft" / "Libre" / "Sin equipo"
    const validLeaderboard = (leaderboard || []).filter(
      (p) => !isNonDraftTeam(p.jugador) && !isNonDraftTeam(p.nombreEquipo)
    );

    const elections = Array.isArray(files?.elecciones?.data) ? files.elecciones.data : [];
    const resultsRows = Array.isArray(files?.resultados?.data) ? files.resultados.data : [];
    const startlists = Array.isArray(files?.startlist?.data) ? files.startlist.data : [];
    const carrerasRows = Array.isArray(files?.carreras?.data) ? files.carreras.data : [];

    // Build fast normalized race -> category map
    const normRaceCategory: Record<string, string> = {};
    Object.entries(raceCategoryByName || {}).forEach(([race, cat]) => {
      if (!race || !cat) return;
      normRaceCategory[race] = String(cat);
      normRaceCategory[normalizeRaceName(race)] = String(cat);
    });
    carrerasRows.forEach((row) => {
      const rName = String(getVal(row, "Carrera") || getVal(row, "Prueba") || "").trim();
      const cat = String(getVal(row, "Categoría") || getVal(row, "Categoria") || "").trim();
      if (rName && cat) {
        if (!normRaceCategory[rName]) normRaceCategory[rName] = cat;
        const nr = normalizeRaceName(rName);
        if (!normRaceCategory[nr]) normRaceCategory[nr] = cat;
      }
    });

    const getRaceCategory = (raceName: string): string => {
      if (!raceName) return "";
      return (
        normRaceCategory[raceName] ||
        normRaceCategory[normalizeRaceName(raceName)] ||
        ""
      );
    };

    // Build canonical team lookup maps (jugador -> nombreEquipo, normalized jugador/team -> canonical jugador)
    const teamDisplayByPlayer: Record<string, string> = {};
    const canonicalPlayerByNorm: Record<string, string> = {};

    const registerTeam = (jugadorRaw: string, equipoRaw: string) => {
      const j = (jugadorRaw || "").trim();
      const eq = (equipoRaw || j).trim();
      if (!j || isNonDraftTeam(j) || isNonDraftTeam(eq)) return;
      if (!teamDisplayByPlayer[j]) teamDisplayByPlayer[j] = eq;
      canonicalPlayerByNorm[normalizeStr(j)] = j;
      canonicalPlayerByNorm[normalizeStr(eq)] = j;
    };

    validLeaderboard.forEach((p) => registerTeam(p.jugador, p.nombreEquipo));
    Object.entries(playerTeamMap || {}).forEach(([j, eq]) => registerTeam(j, eq));

    // Build cyclist total points & per-team points map from validLeaderboard
    const cyclistPointsMap: Record<string, number> = {};
    const teamCyclistPoints: Record<string, Record<string, number>> = {};
    const teamRacePoints: Record<string, Record<string, number>> = {};
    const allCompletedRaceNorms = new Set<string>();
    const allCompletedRaceLabels: Record<string, string> = {};

    validLeaderboard.forEach((p) => {
      const jugador = p.jugador;
      if (!teamCyclistPoints[jugador]) teamCyclistPoints[jugador] = {};
      if (!teamRacePoints[jugador]) teamRacePoints[jugador] = {};

      (p.detalles || []).forEach((d) => {
        const pts = Number(d.puntosObtenidos) || 0;
        const cNorm = normalizeStr(d.ciclista || "");
        if (cNorm) {
          cyclistPointsMap[cNorm] = (cyclistPointsMap[cNorm] || 0) + pts;
          teamCyclistPoints[jugador][d.ciclista] =
            (teamCyclistPoints[jugador][d.ciclista] || 0) + pts;
        }
        if (d.carrera) {
          const rNorm = normalizeRaceName(d.carrera);
          allCompletedRaceNorms.add(rNorm);
          if (!allCompletedRaceLabels[rNorm]) allCompletedRaceLabels[rNorm] = d.carrera;
          teamRacePoints[jugador][rNorm] = (teamRacePoints[jugador][rNorm] || 0) + pts;
        }
      });
    });

    // Also include completed races found in resultados even if 0 pts were scored by some team
    resultsRows.forEach((row) => {
      const rName = String(getVal(row, "Carrera") || "").trim();
      if (rName) {
        const rNorm = normalizeRaceName(rName);
        allCompletedRaceNorms.add(rNorm);
        if (!allCompletedRaceLabels[rNorm]) allCompletedRaceLabels[rNorm] = rName;
      }
    });

    // Build normalized cyclist -> metadata & election owner maps
    const normMetaMap: Record<string, CyclistMetadata> = {};
    Object.entries(cyclistMetadata || {}).forEach(([name, meta]) => {
      normMetaMap[normalizeStr(name)] = meta;
    });

    const normOwnerByCyclist: Record<string, string> = {};
    Object.entries(playerByCyclist || {}).forEach(([cName, owner]) => {
      const resolved = canonicalPlayerByNorm[normalizeStr(owner)] || owner;
      if (resolved && !isNonDraftTeam(resolved)) {
        normOwnerByCyclist[normalizeStr(cName)] = resolved;
      }
    });

    // Parse drafted picks from elecciones
    interface DraftPick {
      ciclista: string;
      ciclistaNorm: string;
      jugador: string;
      nombreEquipo: string;
      ronda: number;
      eleccion: number;
      pais: string;
      equipoBreve: string;
      edad: number | null;
      puntos: number;
      carrerasDisputadas: number;
    }

    const draftPicks: DraftPick[] = [];
    const seenPickNorms = new Set<string>();
    const rosterCountByPlayer: Record<string, number> = {};

    elections.forEach((row, idx) => {
      const ciclista = String(getVal(row, "Ciclista") || "").trim();
      if (!ciclista) return;
      const cNorm = normalizeStr(ciclista);
      if (seenPickNorms.has(cNorm)) return;

      const rawJugador = String(
        getVal(row, "Nombre_TG") ||
          getVal(row, "Jugador") ||
          getVal(row, "Manager") ||
          ""
      ).trim();
      const rawEquipo = String(
        getVal(row, "Nombre_Equipo") || getVal(row, "Equipo") || ""
      ).trim();

      const resolvedJugador =
        canonicalPlayerByNorm[normalizeStr(rawJugador)] ||
        canonicalPlayerByNorm[normalizeStr(rawEquipo)] ||
        rawJugador ||
        rawEquipo;

      if (!resolvedJugador || isNonDraftTeam(resolvedJugador) || isNonDraftTeam(rawEquipo)) {
        return;
      }

      seenPickNorms.add(cNorm);
      registerTeam(resolvedJugador, rawEquipo || teamDisplayByPlayer[resolvedJugador] || resolvedJugador);
      normOwnerByCyclist[cNorm] = resolvedJugador;
      rosterCountByPlayer[resolvedJugador] = (rosterCountByPlayer[resolvedJugador] || 0) + 1;

      const meta = cyclistMetadata?.[ciclista] || normMetaMap[cNorm];
      const rawRonda =
        getVal(row, "Ronda") ??
        cyclistRoundMap?.[ciclista] ??
        meta?.ronda ??
        "";
      const rondaNum = parseInt(String(rawRonda), 10);

      const rawEdad = parseInt(String(meta?.edad || getVal(row, "Edad") || ""), 10);
      const rawNacido = parseInt(String(meta?.nacido || getVal(row, "Nacido") || ""), 10);
      let computedAge: number | null = null;
      if (Number.isFinite(rawEdad) && rawEdad >= 16 && rawEdad <= 55) {
        computedAge = rawEdad;
      } else if (Number.isFinite(rawNacido) && rawNacido >= 1970 && rawNacido <= seasonYear - 15) {
        computedAge = seasonYear - rawNacido;
      }

      const puntos = cyclistPointsMap[cNorm] ?? meta?.puntosTotales ?? 0;

      draftPicks.push({
        ciclista,
        ciclistaNorm: cNorm,
        jugador: resolvedJugador,
        nombreEquipo: teamDisplayByPlayer[resolvedJugador] || rawEquipo || resolvedJugador,
        ronda: Number.isFinite(rondaNum) && rondaNum > 0 ? rondaNum : 0,
        eleccion: meta?.eleccion || idx + 1,
        pais: String(meta?.pais || getVal(row, "País") || getVal(row, "Pais") || "").trim(),
        equipoBreve: meta?.equipoBreve || "",
        edad: computedAge,
        puntos,
        carrerasDisputadas: meta?.carrerasDisputadas || 0,
      });
    });

    // =========================================================================
    // 1. VOR / EFICIENCIA DE DRAFT POR RONDA (Puntos - Mediana de su Ronda)
    // =========================================================================
    const picksByRound = new Map<number, DraftPick[]>();
    draftPicks.forEach((pick) => {
      if (pick.ronda <= 0) return;
      const list = picksByRound.get(pick.ronda) || [];
      list.push(pick);
      picksByRound.set(pick.ronda, list);
    });

    const roundSummaries: RoundVorSummary[] = [];
    const roundMedianMap = new Map<number, number>();
    const roundMeanMap = new Map<number, number>();

    Array.from(picksByRound.entries())
      .sort((a, b) => a[0] - b[0])
      .forEach(([ronda, picks]) => {
        const ptsList = picks.map((p) => p.puntos);
        const median = calcMedian(ptsList);
        const mean = ptsList.reduce((acc, v) => acc + v, 0) / (ptsList.length || 1);
        let maxPoints = -1;
        let bestCyclist = "-";
        picks.forEach((p) => {
          if (p.puntos > maxPoints) {
            maxPoints = p.puntos;
            bestCyclist = p.ciclista;
          }
        });
        roundMedianMap.set(ronda, median);
        roundMeanMap.set(ronda, mean);
        roundSummaries.push({
          ronda,
          picksCount: picks.length,
          median,
          mean,
          maxPoints: Math.max(0, maxPoints),
          bestCyclist,
        });
      });

    const cyclistVorList: CyclistVorRow[] = draftPicks
      .filter((p) => p.ronda > 0)
      .map((p) => {
        const roundMedian = roundMedianMap.get(p.ronda) ?? 0;
        const roundMean = roundMeanMap.get(p.ronda) ?? 0;
        return {
          ciclista: p.ciclista,
          jugador: p.jugador,
          nombreEquipo: p.nombreEquipo,
          ronda: p.ronda,
          eleccion: p.eleccion,
          pais: p.pais,
          equipoBreve: p.equipoBreve,
          puntos: p.puntos,
          roundMedian,
          roundMean,
          vor: p.puntos - roundMedian,
          carrerasDisputadas: p.carrerasDisputadas,
        };
      });

    const topSteals = [...cyclistVorList]
      .filter((r) => r.vor > 0)
      .sort((a, b) => b.vor - a.vor || b.puntos - a.puntos)
      .slice(0, 20);

    const topBluffs = [...cyclistVorList]
      .filter((r) => r.vor < 0)
      .sort((a, b) => a.vor - b.vor || a.ronda - b.ronda)
      .slice(0, 20);

    const teamVorMap = new Map<string, CyclistVorRow[]>();
    cyclistVorList.forEach((row) => {
      const list = teamVorMap.get(row.jugador) || [];
      list.push(row);
      teamVorMap.set(row.jugador, list);
    });

    const teamVorRanking: TeamVorSummary[] = validLeaderboard
      .map((p) => {
        const rows = teamVorMap.get(p.jugador) || [];
        const totalVor = rows.reduce((acc, r) => acc + r.vor, 0);
        const picksCount = rows.length;
        const avgVor = picksCount > 0 ? totalVor / picksCount : 0;
        const positiveVorCount = rows.filter((r) => r.vor > 0).length;
        const sortedByVor = [...rows].sort((a, b) => b.vor - a.vor);
        return {
          jugador: p.jugador,
          nombreEquipo: p.nombreEquipo,
          totalPoints: p.puntos,
          totalVor,
          avgVor,
          picksCount,
          positiveVorCount,
          bestPick: sortedByVor[0] || null,
          worstPick: sortedByVor[sortedByVor.length - 1] || null,
        };
      })
      .sort((a, b) => b.totalVor - a.totalVor || b.totalPoints - a.totalPoints);

    // =========================================================================
    // 2. ÍNDICE DE DEPENDENCIA / CONCENTRACIÓN (Top-1%, Top-3%, HHI)
    // =========================================================================
    const teamConcentration: TeamConcentrationRow[] = validLeaderboard
      .map((p) => {
        const cMap = teamCyclistPoints[p.jugador] || {};
        const entries = Object.entries(cMap)
          .filter(([, pts]) => pts > 0)
          .sort((a, b) => b[1] - a[1]);

        const totalPoints = p.puntos || entries.reduce((acc, [, v]) => acc + v, 0);
        const top1Name = entries[0]?.[0] || "-";
        const top1Points = entries[0]?.[1] || 0;
        const top3Points = entries.slice(0, 3).reduce((acc, [, v]) => acc + v, 0);

        const top1Pct = totalPoints > 0 ? (top1Points / totalPoints) * 100 : 0;
        const top3Pct = totalPoints > 0 ? (top3Points / totalPoints) * 100 : 0;

        let hhi = 0;
        if (totalPoints > 0) {
          entries.forEach(([, pts]) => {
            const sharePct = (pts / totalPoints) * 100;
            hhi += sharePct * sharePct;
          });
        }
        const effectiveLeaders = hhi > 0 ? 10000 / hhi : 0;

        let profile: ConcentrationProfile = "Sin datos";
        if (totalPoints > 0) {
          if (top1Pct >= 30 || hhi >= 1650) {
            profile = "Dependiente de Líder";
          } else if (top1Pct <= 18 && hhi <= 1050) {
            profile = "Bloque Sólido";
          } else {
            profile = "Equilibrado";
          }
        }

        return {
          jugador: p.jugador,
          nombreEquipo: p.nombreEquipo,
          totalPoints,
          scoringCyclists: entries.length,
          rosterSize: rosterCountByPlayer[p.jugador] || entries.length,
          top1Name,
          top1Points,
          top1Pct,
          top3Points,
          top3Pct,
          hhi: Math.round(hhi),
          effectiveLeaders,
          profile,
        };
      })
      .sort((a, b) => a.hhi - b.hhi || b.totalPoints - a.totalPoints);

    // =========================================================================
    // 3. ADN DEL EQUIPO (Especialidad de carrera y Tipo de puntuación)
    // =========================================================================
    let leagueTotalPts = 0;
    let leagueGV = 0;
    let leagueMon = 0;
    let leagueClas = 0;
    let leagueVueltas = 0;
    let leagueEtapas = 0;
    let leagueGen = 0;
    let leagueClasDia = 0;
    let leagueMaillots = 0;

    const teamDnaList: TeamDnaBreakdown[] = validLeaderboard
      .map((p) => {
        let gv = 0;
        let mon = 0;
        let clas = 0;
        let vueltas = 0;
        let etapas = 0;
        let generales = 0;
        let clasicasDia = 0;
        let maillots = 0;
        let sumPts = 0;

        (p.detalles || []).forEach((d) => {
          const pts = Number(d.puntosObtenidos) || 0;
          if (pts <= 0) return;
          sumPts += pts;

          const cat = getRaceCategory(d.carrera);
          const spec = classifyRaceSpecialty(
            d.carrera,
            cat,
            d.tipoResultado || "",
            d.etapa
          );

          if (spec === "grandesVueltas") gv += pts;
          else if (spec === "monumentos") mon += pts;
          else if (spec === "clasicas") clas += pts;
          else vueltas += pts;

          const scoreType = classifyScoringType(d.tipoResultado || "", spec);
          if (scoreType === "etapas") etapas += pts;
          else if (scoreType === "generales") generales += pts;
          else if (scoreType === "maillots") maillots += pts;
          else clasicasDia += pts;
        });

        leagueTotalPts += sumPts;
        leagueGV += gv;
        leagueMon += mon;
        leagueClas += clas;
        leagueVueltas += vueltas;
        leagueEtapas += etapas;
        leagueGen += generales;
        leagueClasDia += clasicasDia;
        leagueMaillots += maillots;

        const pct = (v: number) => (sumPts > 0 ? (v / sumPts) * 100 : 0);

        return {
          jugador: p.jugador,
          nombreEquipo: p.nombreEquipo,
          totalPoints: sumPts,
          grandesVueltasPct: pct(gv),
          monumentosPct: pct(mon),
          clasicasPct: pct(clas),
          vueltasPct: pct(vueltas),
          grandesVueltasPts: gv,
          monumentosPts: mon,
          clasicasPts: clas,
          vueltasPts: vueltas,
          etapasPct: pct(etapas),
          generalesPct: pct(generales),
          clasicasDiaPct: pct(clasicasDia),
          maillotsPct: pct(maillots),
          etapasPts: etapas,
          generalesPts: generales,
          clasicasDiaPts: clasicasDia,
          maillotsPts: maillots,
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints);

    const leaguePct = (v: number) => (leagueTotalPts > 0 ? (v / leagueTotalPts) * 100 : 0);
    const leagueDnaAverage: TeamDnaBreakdown = {
      jugador: "__LEAGUE_AVG__",
      nombreEquipo: "Media de la Liga",
      totalPoints: validLeaderboard.length > 0 ? Math.round(leagueTotalPts / validLeaderboard.length) : 0,
      grandesVueltasPct: leaguePct(leagueGV),
      monumentosPct: leaguePct(leagueMon),
      clasicasPct: leaguePct(leagueClas),
      vueltasPct: leaguePct(leagueVueltas),
      grandesVueltasPts: leagueGV,
      monumentosPts: leagueMon,
      clasicasPts: leagueClas,
      vueltasPts: leagueVueltas,
      etapasPct: leaguePct(leagueEtapas),
      generalesPct: leaguePct(leagueGen),
      clasicasDiaPct: leaguePct(leagueClasDia),
      maillotsPct: leaguePct(leagueMaillots),
      etapasPts: leagueEtapas,
      generalesPts: leagueGen,
      clasicasDiaPts: leagueClasDia,
      maillotsPts: leagueMaillots,
    };

    // =========================================================================
    // 4. REGULARIDAD VS. EXPLOSIVIDAD (Desviación Estándar y CV por carrera)
    // =========================================================================
    const completedRaceList = Array.from(allCompletedRaceNorms);
    const rawConsistency = validLeaderboard.map((p) => {
      const raceMap = teamRacePoints[p.jugador] || {};
      const racesTotal = completedRaceList.length;
      const values = completedRaceList.map((rNorm) => raceMap[rNorm] || 0);
      const totalPoints = values.reduce((acc, v) => acc + v, 0);
      const scoringRaces = values.filter((v) => v > 0).length;
      const scoringRate = racesTotal > 0 ? (scoringRaces / racesTotal) * 100 : 0;
      const meanPerRace = racesTotal > 0 ? totalPoints / racesTotal : 0;

      let varianceSum = 0;
      values.forEach((v) => {
        const diff = v - meanPerRace;
        varianceSum += diff * diff;
      });
      const stdDev = racesTotal > 0 ? Math.sqrt(varianceSum / racesTotal) : 0;
      const cv = meanPerRace > 0 ? (stdDev / meanPerRace) * 100 : 0;

      let maxRacePoints = 0;
      let maxRaceName = "-";
      completedRaceList.forEach((rNorm) => {
        const pts = raceMap[rNorm] || 0;
        if (pts > maxRacePoints) {
          maxRacePoints = pts;
          maxRaceName = allCompletedRaceLabels[rNorm] || rNorm;
        }
      });

      const bestRaceSharePct = totalPoints > 0 ? (maxRacePoints / totalPoints) * 100 : 0;

      return {
        jugador: p.jugador,
        nombreEquipo: p.nombreEquipo,
        totalPoints,
        racesTotal,
        scoringRaces,
        scoringRate,
        meanPerRace,
        stdDev,
        cv,
        maxRacePoints,
        maxRaceName,
        bestRaceSharePct,
      };
    });

    const activeCvs = rawConsistency.filter((r) => r.totalPoints > 0).map((r) => r.cv);
    const leagueMedianCv = calcMedian(activeCvs);

    const teamConsistency: TeamConsistencyRow[] = rawConsistency
      .map((r) => {
        let profile: ConsistencyProfile = "Sin datos";
        if (r.totalPoints > 0 && leagueMedianCv > 0) {
          if (r.cv <= leagueMedianCv * 0.9) profile = "Diésel";
          else if (r.cv >= leagueMedianCv * 1.1) profile = "Francotirador";
          else profile = "Equilibrado";
        }
        return { ...r, profile };
      })
      .sort((a, b) => {
        if (a.totalPoints === 0 && b.totalPoints > 0) return 1;
        if (b.totalPoints === 0 && a.totalPoints > 0) return -1;
        return a.cv - b.cv || b.totalPoints - a.totalPoints;
      });

    // =========================================================================
    // 5. TASA DE CONVERSIÓN DE STARTLIST
    // =========================================================================
    // Map: player -> raceNorm -> cyclistNorm -> points
    const ptsByPlayerRaceCyclist: Record<string, Record<string, Record<string, number>>> = {};
    validLeaderboard.forEach((p) => {
      ptsByPlayerRaceCyclist[p.jugador] = {};
      (p.detalles || []).forEach((d) => {
        const pts = Number(d.puntosObtenidos) || 0;
        if (!d.carrera || !d.ciclista) return;
        const rNorm = normalizeRaceName(d.carrera);
        const cNorm = normalizeStr(d.ciclista);
        if (!ptsByPlayerRaceCyclist[p.jugador][rNorm]) {
          ptsByPlayerRaceCyclist[p.jugador][rNorm] = {};
        }
        ptsByPlayerRaceCyclist[p.jugador][rNorm][cNorm] =
          (ptsByPlayerRaceCyclist[p.jugador][rNorm][cNorm] || 0) + pts;
      });
    });

    const startlistAcc: Record<
      string,
      {
        races: Set<string>;
        convocados: number;
        puntuaron: number;
        puntosGenerados: number;
      }
    > = {};

    validLeaderboard.forEach((p) => {
      startlistAcc[p.jugador] = {
        races: new Set(),
        convocados: 0,
        puntuaron: 0,
        puntosGenerados: 0,
      };
    });

    let startlistRacesTotalCount = 0;
    let startlistRacesCompletedCount = 0;

    startlists.forEach((entry) => {
      const raceName = String(entry?.carrera || "").trim();
      const grupos = Array.isArray(entry?.resultados) ? entry.resultados : [];
      if (!raceName || grupos.length === 0) return;

      startlistRacesTotalCount++;

      // Check if this startlist corresponds to a race with completed results
      const entryNorm = normalizeRaceName(raceName);
      let matchedRaceNorm: string | null = null;
      if (allCompletedRaceNorms.has(entryNorm)) {
        matchedRaceNorm = entryNorm;
      } else {
        for (const completedNorm of allCompletedRaceNorms) {
          const label = allCompletedRaceLabels[completedNorm] || completedNorm;
          if (isSameRace(raceName, label)) {
            matchedRaceNorm = completedNorm;
            break;
          }
        }
      }

      if (!matchedRaceNorm) return;
      startlistRacesCompletedCount++;

      grupos.forEach((grupo) => {
        const rawPlayer = String(grupo?.jugador || "").trim();
        if (!rawPlayer || isNonDraftTeam(rawPlayer)) return;
        const resolvedJugador = canonicalPlayerByNorm[normalizeStr(rawPlayer)] || rawPlayer;
        if (isNonDraftTeam(resolvedJugador)) return;

        if (!startlistAcc[resolvedJugador]) {
          startlistAcc[resolvedJugador] = {
            races: new Set(),
            convocados: 0,
            puntuaron: 0,
            puntosGenerados: 0,
          };
        }

        const uniqueRiders = new Set<string>();
        (grupo.ciclistas || []).forEach((item) => {
          const name = typeof item === "string" ? item : item?.nombre;
          if (name && name.trim()) {
            uniqueRiders.add(normalizeStr(name));
          }
        });

        if (uniqueRiders.size === 0) return;

        const acc = startlistAcc[resolvedJugador];
        acc.races.add(matchedRaceNorm!);
        const raceRiderPts = ptsByPlayerRaceCyclist[resolvedJugador]?.[matchedRaceNorm!] || {};

        uniqueRiders.forEach((cNorm) => {
          acc.convocados++;
          const pts = raceRiderPts[cNorm] || 0;
          if (pts > 0) {
            acc.puntuaron++;
            acc.puntosGenerados += pts;
          }
        });
      });
    });

    const teamStartlistConversion: TeamStartlistConversionRow[] = Object.entries(startlistAcc)
      .filter(([jugador]) => !isNonDraftTeam(jugador))
      .map(([jugador, acc]) => ({
        jugador,
        nombreEquipo: teamDisplayByPlayer[jugador] || jugador,
        racesTracked: acc.races.size,
        convocados: acc.convocados,
        puntuaron: acc.puntuaron,
        conversionRate: acc.convocados > 0 ? (acc.puntuaron / acc.convocados) * 100 : 0,
        puntosGenerados: acc.puntosGenerados,
        avgPtsPerStarter: acc.convocados > 0 ? acc.puntosGenerados / acc.convocados : 0,
      }))
      .sort(
        (a, b) =>
          b.conversionRate - a.conversionRate ||
          b.avgPtsPerStarter - a.avgPtsPerStarter ||
          b.convocados - a.convocados
      );

    // =========================================================================
    // 6. ÍNDICE DE MALA SUERTE (Impacto de Abandonos DNF/DNS/OTL/DSQ/OOT)
    // =========================================================================
    const maxStageByRaceNorm: Record<string, number> = {};
    const teamRaceStartsSets: Record<string, Set<string>> = {};

    validLeaderboard.forEach((p) => {
      teamRaceStartsSets[p.jugador] = new Set();
    });

    // Pass 1: track max stages per race & total unique (race, cyclist) appearances per team
    resultsRows.forEach((row) => {
      const race = String(getVal(row, "Carrera") || "").trim();
      const ciclista = String(getVal(row, "Ciclista") || "").trim();
      if (!race) return;

      const rNorm = normalizeRaceName(race);
      const etapaNum = extractStageNumber(getVal(row, "Etapa"), String(getVal(row, "Tipo") || ""));
      if (etapaNum !== null) {
        if (!maxStageByRaceNorm[rNorm] || etapaNum > maxStageByRaceNorm[rNorm]) {
          maxStageByRaceNorm[rNorm] = etapaNum;
        }
      }

      if (ciclista) {
        const cNorm = normalizeStr(ciclista);
        const owner = normOwnerByCyclist[cNorm];
        if (owner && !isNonDraftTeam(owner)) {
          if (!teamRaceStartsSets[owner]) teamRaceStartsSets[owner] = new Set();
          teamRaceStartsSets[owner].add(`${rNorm}__${cNorm}`);
        }
      }
    });

    // Pass 2: collect unique (race, cyclist) retirements per team
    const retiredByTeamAndKey: Record<
      string,
      Record<string, RetirementIncident>
    > = {};

    validLeaderboard.forEach((p) => {
      retiredByTeamAndKey[p.jugador] = {};
    });

    resultsRows.forEach((row) => {
      const rawPos = getVal(row, "Posición") ?? getVal(row, "Pos");
      if (!isRetiredPosition(rawPos)) return;

      const race = String(getVal(row, "Carrera") || "").trim();
      const ciclista = String(getVal(row, "Ciclista") || "").trim();
      if (!race || !ciclista) return;

      const cNorm = normalizeStr(ciclista);
      const owner = normOwnerByCyclist[cNorm];
      if (!owner || isNonDraftTeam(owner)) return;

      const rNorm = normalizeRaceName(race);
      const key = `${rNorm}__${cNorm}`;
      const status = String(rawPos).trim().toUpperCase();
      const maxStage = maxStageByRaceNorm[rNorm] || (isGrandTour(race) ? 21 : 1);
      const stageNum = extractStageNumber(getVal(row, "Etapa"), String(getVal(row, "Tipo") || ""));

      let lostDays = 1;
      let early = false;

      if (maxStage > 1) {
        if (stageNum !== null && stageNum <= maxStage) {
          lostDays = Math.max(1, maxStage - stageNum + (status === "DNS" ? 1 : 0));
          lostDays = Math.min(lostDays, maxStage);
          early = stageNum <= Math.ceil(maxStage / 2) || status === "DNS";
        } else {
          // Retirement recorded on general classification without stage number
          lostDays = Math.max(1, Math.round(maxStage * 0.45));
          early = status === "DNS";
        }
      } else {
        lostDays = 1;
        early = status === "DNS";
      }

      if (!retiredByTeamAndKey[owner]) retiredByTeamAndKey[owner] = {};
      const existing = retiredByTeamAndKey[owner][key];
      // Prefer an entry with explicit stage info or higher lostDays
      if (!existing || lostDays > existing.lostDays) {
        retiredByTeamAndKey[owner][key] = {
          ciclista,
          carrera: race,
          status,
          lostDays,
          early,
        };
      }
    });

    // Also use cyclistMetadata.carrerasDisputadas as a denominator floor if resultados doesn't list every non-scoring finish
    const metaStartsByTeam: Record<string, number> = {};
    draftPicks.forEach((pick) => {
      metaStartsByTeam[pick.jugador] =
        (metaStartsByTeam[pick.jugador] || 0) + (pick.carrerasDisputadas || 0);
    });

    let totalLeagueRetirements = 0;

    const teamBadLuck: TeamBadLuckRow[] = validLeaderboard
      .map((p) => {
        const incidents = Object.values(retiredByTeamAndKey[p.jugador] || {}).sort(
          (a, b) => b.lostDays - a.lostDays
        );
        const totalRetirements = incidents.length;
        totalLeagueRetirements += totalRetirements;

        let dnfCount = 0;
        let dnsCount = 0;
        let otherRetCount = 0;
        let earlyRetirements = 0;
        let estimatedLostDays = 0;

        incidents.forEach((inc) => {
          if (inc.status === "DNF") dnfCount++;
          else if (inc.status === "DNS") dnsCount++;
          else otherRetCount++;
          if (inc.early) earlyRetirements++;
          estimatedLostDays += inc.lostDays;
        });

        const totalRaceStarts = Math.max(
          teamRaceStartsSets[p.jugador]?.size || 0,
          metaStartsByTeam[p.jugador] || 0,
          totalRetirements
        );
        const retirementRate =
          totalRaceStarts > 0 ? (totalRetirements / totalRaceStarts) * 100 : 0;

        return {
          jugador: p.jugador,
          nombreEquipo: p.nombreEquipo,
          totalRetirements,
          dnfCount,
          dnsCount,
          otherRetCount,
          earlyRetirements,
          estimatedLostDays,
          totalRaceStarts,
          retirementRate,
          incidents,
        };
      })
      .sort(
        (a, b) =>
          b.estimatedLostDays - a.estimatedLostDays ||
          b.totalRetirements - a.totalRetirements ||
          b.retirementRate - a.retirementRate
      );

    // =========================================================================
    // 7. CLASIFICACIÓN GENERACIONAL ("MAILLOT BLANCO DE MÁNAGERS" — SUB-25)
    // =========================================================================
    const genAcc: Record<
      string,
      {
        u25Points: number;
        u25Count: number;
        primePoints: number;
        primeCount: number;
        veteranPoints: number;
        veteranCount: number;
        unknownPoints: number;
        weightedAgeSum: number;
        weightedPtsSum: number;
        topU25Name: string;
        topU25Points: number;
        topU25Age: number | null;
      }
    > = {};

    validLeaderboard.forEach((p) => {
      genAcc[p.jugador] = {
        u25Points: 0,
        u25Count: 0,
        primePoints: 0,
        primeCount: 0,
        veteranPoints: 0,
        veteranCount: 0,
        unknownPoints: 0,
        weightedAgeSum: 0,
        weightedPtsSum: 0,
        topU25Name: "-",
        topU25Points: 0,
        topU25Age: null,
      };
    });

    draftPicks.forEach((pick) => {
      const acc = genAcc[pick.jugador];
      if (!acc) return;

      if (pick.edad !== null) {
        if (pick.puntos > 0) {
          acc.weightedAgeSum += pick.edad * pick.puntos;
          acc.weightedPtsSum += pick.puntos;
        }
        if (pick.edad <= 25) {
          acc.u25Count++;
          acc.u25Points += pick.puntos;
          if (pick.puntos > acc.topU25Points || (acc.topU25Name === "-" && pick.puntos === 0)) {
            acc.topU25Points = pick.puntos;
            acc.topU25Name = pick.ciclista;
            acc.topU25Age = pick.edad;
          }
        } else if (pick.edad <= 29) {
          acc.primeCount++;
          acc.primePoints += pick.puntos;
        } else {
          acc.veteranCount++;
          acc.veteranPoints += pick.puntos;
        }
      } else {
        acc.unknownPoints += pick.puntos;
      }
    });

    const teamGenerational: TeamGenerationalRow[] = validLeaderboard
      .map((p) => {
        const acc = genAcc[p.jugador];
        const knownTotal = acc.u25Points + acc.primePoints + acc.veteranPoints;
        const totalPoints = knownTotal + acc.unknownPoints;
        const denom = knownTotal > 0 ? knownTotal : totalPoints;

        return {
          jugador: p.jugador,
          nombreEquipo: p.nombreEquipo,
          totalPoints,
          u25Points: acc.u25Points,
          u25Pct: denom > 0 ? (acc.u25Points / denom) * 100 : 0,
          u25Count: acc.u25Count,
          primePoints: acc.primePoints,
          primePct: denom > 0 ? (acc.primePoints / denom) * 100 : 0,
          primeCount: acc.primeCount,
          veteranPoints: acc.veteranPoints,
          veteranPct: denom > 0 ? (acc.veteranPoints / denom) * 100 : 0,
          veteranCount: acc.veteranCount,
          unknownPoints: acc.unknownPoints,
          avgAgeWeighted:
            acc.weightedPtsSum > 0 ? acc.weightedAgeSum / acc.weightedPtsSum : null,
          topU25Name: acc.topU25Points > 0 ? acc.topU25Name : "-",
          topU25Points: acc.topU25Points,
          topU25Age: acc.topU25Points > 0 ? acc.topU25Age : null,
        };
      })
      .sort(
        (a, b) =>
          b.u25Points - a.u25Points ||
          b.u25Pct - a.u25Pct ||
          b.totalPoints - a.totalPoints
      );

    return {
      hasDraftData: draftPicks.length > 0 || validLeaderboard.length > 0,
      validTeamsCount: validLeaderboard.length,
      roundSummaries,
      cyclistVorList,
      topSteals,
      topBluffs,
      teamVorRanking,
      teamConcentration,
      teamDnaList,
      leagueDnaAverage,
      teamConsistency,
      leagueMedianCv,
      teamStartlistConversion,
      startlistRacesCompletedCount,
      startlistRacesTotalCount,
      teamBadLuck,
      totalLeagueRetirements,
      teamGenerational,
      seasonYear,
    };
  }, [
    files,
    leaderboard,
    cyclistMetadata,
    cyclistRoundMap,
    raceCategoryByName,
    playerByCyclist,
    playerTeamMap,
    selectedSeason,
  ]);
}
