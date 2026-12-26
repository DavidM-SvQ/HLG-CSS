import { AppState, CyclistMetadata, EleccionRow, PlayerScore } from "../types";
import { PartialWinsSummary } from "../stores/useComputedStore";
import {
  isGrandTour,
  isIgnoredCyclistName,
  isMonument,
} from "../cyclingDomain";
import { formatPoints, formatTeamWithOrder } from "../formatters";
import {
  AchievementDefinition,
  AchievementLeagueStats,
  AchievementRarity,
  LeagueAchievementsReport,
  ManagerAchievementsProfile,
  ManagerAchievementStatus,
} from "./types";
import {
  AchievementsCriteriaMap,
  DEFAULT_ACHIEVEMENTS_CRITERIA,
  formatAchievementRequirement,
  mergeAchievementsCriteria,
} from "./achievementsConfig";

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  // 1. DOMINIO
  {
    id: "maillot_amarillo",
    title: "Maillot Amarillo",
    shortDesc: "Líder absoluto de la clasificación general.",
    requirement: "Ocupar el 1º puesto en la general de la temporada.",
    category: "dominio",
    rarity: "legendary",
    xp: 100,
    icon: "jersey-yellow",
  },
  {
    id: "sube_al_cajon",
    title: "Sube al Cajón",
    shortDesc: "Entre la élite del podio de la liga.",
    requirement: "Situarse en el Top 3 de la clasificación general.",
    category: "dominio",
    rarity: "epic",
    xp: 60,
    icon: "trophy-gold",
  },
  {
    id: "tricampeon",
    title: "Tricampeón del Año",
    shortDesc: "Coleccionista insaciable de victorias de carrera.",
    requirement: "Ganar 3 o más carreras completas en la temporada.",
    category: "dominio",
    rarity: "legendary",
    xp: 100,
    icon: "crown",
  },
  {
    id: "bautismo_victoria",
    title: "Bautismo de Victoria",
    shortDesc: "Alzar los brazos en una meta oficial.",
    requirement: "Ganar al menos 1 carrera completa en la temporada.",
    category: "dominio",
    rarity: "common",
    xp: 20,
    icon: "flag",
  },
  {
    id: "club_puntos",
    title: "Club de los 2.000",
    shortDesc: "Superó la barrera mítica de puntos acumulados en la temporada.",
    requirement: "Alcanzar o superar 2.000 pts totales en la clasificación general.",
    category: "dominio",
    rarity: "epic",
    xp: 60,
    icon: "jersey-rainbow",
  },

  // 2. ESPECIALIDAD
  {
    id: "rey_grandes_vueltas",
    title: "Rey de las 3 Semanas",
    shortDesc: "Dominador del Giro, Tour y Vuelta.",
    requirement: "Ser el #1 de la liga en Grandes Vueltas o superar 1.500 pts en GV.",
    category: "especialidad",
    rarity: "legendary",
    xp: 100,
    icon: "jersey-pink",
  },
  {
    id: "conquistador_monumentos",
    title: "Señor de los Monumentos",
    shortDesc: "Brilla sobre el pavés y las clásicas eternas.",
    requirement: "Ganar un Monumento o liderar el acumulado de los 5 Monumentos.",
    category: "especialidad",
    rarity: "epic",
    xp: 60,
    icon: "mountain",
  },
  {
    id: "rey_clasicas",
    title: "Clasicómano del Pavés",
    shortDesc: "Especialista letal en carreras de un día y clásicas.",
    requirement: "Liderar el acumulado de Clásicas o superar 500 pts en carreras de un día.",
    category: "especialidad",
    rarity: "rare",
    xp: 35,
    icon: "bike",
  },
  {
    id: "cazador_etapas",
    title: "Cazador de Etapas",
    shortDesc: "Pólvora diaria en finales parciales.",
    requirement: "Sumar 10 o más triunfos parciales en la temporada.",
    category: "especialidad",
    rarity: "rare",
    xp: 35,
    icon: "lightning",
  },
  {
    id: "diesel_incansable",
    title: "Diésel Incansable",
    shortDesc: "Regularidad de hierro prueba tras prueba.",
    requirement: "Puntuar en al menos el 80% de las carreras disputadas (mín. 5).",
    category: "especialidad",
    rarity: "rare",
    xp: 35,
    icon: "gauge",
  },

  // 3. DRAFT Y ESTRATEGIA
  {
    id: "ojo_de_lince",
    title: "Ojo de Lince (VOR)",
    shortDesc: "Encontró un tesoro oculto en rondas medias o bajas.",
    requirement: "Un ciclista de Ronda 6+ con VOR ≥ +150 pts o líder VOR de la liga.",
    category: "estrategia",
    rarity: "epic",
    xp: 60,
    icon: "target",
  },
  {
    id: "bloque_solido",
    title: "Bloque de Acero",
    shortDesc: "Plantilla profunda sin depender de una sola estrella.",
    requirement: "10+ ciclistas puntuando y ninguno supera el 25% de tus puntos.",
    category: "estrategia",
    rarity: "rare",
    xp: 35,
    icon: "jersey-green",
  },
  {
    id: "cantera_de_oro",
    title: "Cantera de Oro",
    shortDesc: "Apuesta ganadora por el talento Sub-25.",
    requirement: "Liderar la clasificación Sub-25 o sumar 600+ pts con menores de 26.",
    category: "estrategia",
    rarity: "rare",
    xp: 35,
    icon: "jersey-white",
  },
  {
    id: "remontada_epica",
    title: "Remontada Épica",
    shortDesc: "Desafió su orden de salida en el Draft.",
    requirement: "Mejorar en +4 o más posiciones respecto al orden inicial de Draft.",
    category: "estrategia",
    rarity: "epic",
    xp: 60,
    icon: "cyclist",
  },
  {
    id: "superestrella_mvp",
    title: "Galáctico del Pelotón",
    shortDesc: "Cuenta en sus filas con un corredor de leyenda esta temporada.",
    requirement: "Tener al ciclista #1 (MVP) de la liga o un corredor con 600+ pts.",
    category: "estrategia",
    rarity: "epic",
    xp: 60,
    icon: "star",
  },
  {
    id: "acierto_draft",
    title: "Puntería de Draft",
    shortDesc: "Casi toda tu plantilla elegida en el Draft responde sumando puntos.",
    requirement: "Lograr que al menos el 70% de tus ciclistas elegidos en el Draft puntúen o liderar el % de acierto.",
    category: "estrategia",
    rarity: "common",
    xp: 20,
    icon: "draft-grid",
  },

  // 4. ÉPICA Y DRAMA
  {
    id: "explosion_atomica",
    title: "Explosión Atómica",
    shortDesc: "Una exhibición histórica en una sola carrera.",
    requirement: "Superar 350 pts en una carrera o tener el récord de carrera de la liga.",
    category: "epica",
    rarity: "epic",
    xp: 60,
    icon: "fire",
  },
  {
    id: "racha_imbatible",
    title: "Racha Imbatible",
    shortDesc: "Inercia imparable sumando carrera tras carrera.",
    requirement: "Encadenar 6 o más carreras seguidas del calendario puntuando.",
    category: "epica",
    rarity: "rare",
    xp: 35,
    icon: "swords",
  },
  {
    id: "maldicion_poulidor",
    title: "Maldición Poulidor",
    shortDesc: "Siempre en la pomada, rozando la gloria.",
    requirement: "Acumular 3 o más puestos 2º o 3º en carreras de la temporada.",
    category: "epica",
    rarity: "common",
    xp: 20,
    icon: "lantern",
  },
  {
    id: "habitual_podio",
    title: "Habitual del Podio",
    shortDesc: "Abonado al cajón de las ceremonias carrera tras carrera.",
    requirement: "Subir al podio (1º, 2º o 3º) en 5 o más carreras de la temporada.",
    category: "epica",
    rarity: "rare",
    xp: 35,
    icon: "jersey-polka",
  },
];

function isNoDraft(name?: string | null): boolean {
  const clean = String(name || "").trim().toLowerCase();
  return !clean || clean === "no draft" || clean === "libre";
}

function parseRoundNum(roundRaw?: string | number | null): number {
  if (roundRaw === undefined || roundRaw === null) return 0;
  const s = String(roundRaw).trim().toLowerCase();
  if (!s || s.includes("no draft") || s === "libre" || s === "-") return 0;
  const parsed = parseInt(s.replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(parsed) && parsed > 0 && parsed < 99 ? parsed : 0;
}

function parseOrderNum(orderRaw?: string | number | null): number {
  if (orderRaw === undefined || orderRaw === null) return 0;
  const parsed = parseInt(String(orderRaw).replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function getMedian(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function resolveWins(map: Record<string, number> | undefined, p: PlayerScore): number {
  if (!map) return 0;
  return map[p.nombreEquipo] ?? map[p.jugador] ?? 0;
}

function computeCollectorTitle(unlockedCount: number, totalCount: number): string {
  const ratio = totalCount > 0 ? unlockedCount / totalCount : 0;
  if (ratio >= 0.75) return "Leyenda del Salón";
  if (ratio >= 0.55) return "Director de Oro";
  if (ratio >= 0.35) return "Estratega Consagrado";
  if (ratio >= 0.18) return "Aspirante del Pelotón";
  return "Gregario en Marcha";
}

export interface ComputeLeagueAchievementsInput {
  season: string;
  files?: Partial<AppState>;
  elecciones?: EleccionRow[];
  leaderboard: PlayerScore[];
  uniqueRaces: string[];
  raceWinners: Record<string, string>;
  cyclistMetadata: Record<string, CyclistMetadata>;
  playerByCyclist: Record<string, string>;
  cyclistRoundMap: Record<string, string>;
  raceCategoryByName: Record<string, string>;
  globalTeamWinsCount: Record<string, number>;
  globalTeamPartialWinsCount: PartialWinsSummary;
  criteria?: AchievementsCriteriaMap;
  includeDisabled?: boolean;
}

export function computeLeagueAchievements(
  input: ComputeLeagueAchievementsInput
): LeagueAchievementsReport {
  const {
    season,
    files,
    elecciones,
    leaderboard,
    uniqueRaces,
    raceWinners,
    cyclistMetadata,
    cyclistRoundMap,
    raceCategoryByName,
    globalTeamWinsCount,
    globalTeamPartialWinsCount,
    criteria: rawCriteria,
    includeDisabled = false,
  } = input;

  const criteria = mergeAchievementsCriteria(rawCriteria);

  const resolvedDefinitions: AchievementDefinition[] = ACHIEVEMENT_DEFINITIONS.filter(
    (def) => includeDisabled || (criteria[def.id]?.enabled ?? true)
  ).map((def) => {
    const c = criteria[def.id] || DEFAULT_ACHIEVEMENTS_CRITERIA[def.id];
    return {
      ...def,
      title: c.title?.trim() || def.title,
      shortDesc: c.shortDesc?.trim() || def.shortDesc,
      category: c.category || def.category,
      rarity: c.rarity || def.rarity,
      xp: c.xp ?? def.xp,
      requirement: formatAchievementRequirement(def.id, c),
    };
  });

  const activeTeams = [...(leaderboard || [])]
    .filter((t) => !isNoDraft(t.nombreEquipo) && !isNoDraft(t.jugador))
    .sort((a, b) => (b.puntos || 0) - (a.puntos || 0));

  const maxPossibleXp = resolvedDefinitions.reduce(
    (acc, a) => acc + ((criteria[a.id]?.enabled ?? true) ? a.xp : 0),
    0
  );
  const completedRaces = uniqueRaces || [];
  const totalManagers = activeTeams.length;

  if (totalManagers === 0) {
    const emptyStats: Record<string, AchievementLeagueStats> = {};
    resolvedDefinitions.forEach((def) => {
      emptyStats[def.id] = {
        holdersCount: 0,
        totalManagers: 0,
        holdersPct: 0,
        summaryText: "Sin datos en la temporada actual",
      };
    });
    return {
      season,
      totalAchievements: resolvedDefinitions.length,
      maxPossibleXp,
      definitions: resolvedDefinitions,
      profiles: [],
      holdersByAchievement: {},
      leagueStatsByAchievement: emptyStats,
    };
  }

  const stealMinRound = criteria.ojo_de_lince?.minRound ?? 6;
  const youngMaxAge = criteria.cantera_de_oro?.maxAge ?? 25;

  // 1. Pre-compute round medians for drafted cyclists (for VOR achievement)
  const draftedCyclistPoints = new Map<
    string,
    { name: string; managerKey: string; round: number; points: number; age: number }
  >();

  activeTeams.forEach((t) => {
    const key = t.nombreEquipo || t.jugador;
    const riderPts = new Map<string, number>();
    (t.detalles || []).forEach((d) => {
      const cName = String(d.ciclista || "").trim();
      if (!cName || isIgnoredCyclistName(cName)) return;
      riderPts.set(cName, (riderPts.get(cName) || 0) + Number(d.puntosObtenidos || 0));
    });

    riderPts.forEach((pts, cName) => {
      const meta = cyclistMetadata?.[cName];
      const round = parseRoundNum(cyclistRoundMap?.[cName] || meta?.ronda);
      const ageNum = parseInt(String(meta?.edad || "").replace(/[^0-9]/g, ""), 10);
      draftedCyclistPoints.set(`${key}::${cName}`, {
        name: cName,
        managerKey: key,
        round,
        points: pts,
        age: Number.isFinite(ageNum) && ageNum > 0 ? ageNum : 99,
      });
    });
  });

  // Also include 0-point drafted cyclists from elecciones so round medians are accurate
  const eleccionesRows = Array.isArray(elecciones)
    ? elecciones
    : Array.isArray(files?.elecciones?.data)
      ? files.elecciones.data
      : [];
  const teamLookupByPlayer = new Map<string, string>();
  activeTeams.forEach((t) => {
    teamLookupByPlayer.set(t.jugador.toLowerCase(), t.nombreEquipo || t.jugador);
    teamLookupByPlayer.set((t.nombreEquipo || t.jugador).toLowerCase(), t.nombreEquipo || t.jugador);
  });

  const draftedRosterByTeam = new Map<string, Set<string>>();

  eleccionesRows.forEach((row) => {
    const cName = String(row.Ciclista || "").trim();
    if (!cName || isIgnoredCyclistName(cName)) return;
    const rawMgr = String(row.Nombre_Equipo || row.Nombre_TG || row.Jugador || "").trim();
    const mgrKey = teamLookupByPlayer.get(rawMgr.toLowerCase());
    if (!mgrKey) return;
    if (!draftedRosterByTeam.has(mgrKey)) {
      draftedRosterByTeam.set(mgrKey, new Set());
    }
    draftedRosterByTeam.get(mgrKey)!.add(cName);
    const mapKey = `${mgrKey}::${cName}`;
    if (!draftedCyclistPoints.has(mapKey)) {
      const meta = cyclistMetadata?.[cName];
      const round = parseRoundNum(row.Ronda || cyclistRoundMap?.[cName] || meta?.ronda);
      const ageNum = parseInt(String(row.Edad || meta?.edad || "").replace(/[^0-9]/g, ""), 10);
      draftedCyclistPoints.set(mapKey, {
        name: cName,
        managerKey: mgrKey,
        round,
        points: 0,
        age: Number.isFinite(ageNum) && ageNum > 0 ? ageNum : 99,
      });
    }
  });

  const pointsByRound = new Map<number, number[]>();
  draftedCyclistPoints.forEach((c) => {
    if (c.round > 0) {
      if (!pointsByRound.has(c.round)) pointsByRound.set(c.round, []);
      pointsByRound.get(c.round)!.push(c.points);
    }
  });
  const roundMedians = new Map<number, number>();
  pointsByRound.forEach((arr, r) => roundMedians.set(r, getMedian(arr)));

  // 2. Per-team deep metrics & race rankings (for Poulidor, streaks, explosions, specialties, Draft hit-rate)
  interface TeamDeepMetrics {
    team: PlayerScore;
    key: string;
    rank: number;
    points: number;
    wins: number;
    partials: number;
    gvPoints: number;
    monumentPoints: number;
    monumentWins: string[];
    classicsPoints: number;
    u25Points: number;
    scoredRacesCount: number;
    maxConsecutiveRaces: number;
    bestRaceName: string;
    bestRacePoints: number;
    bestSteal: { name: string; round: number; vor: number; points: number } | null;
    scoringRidersCount: number;
    topRiderSharePct: number;
    topRiderPts: number;
    topRiderName: string;
    orderGain: number;
    draftOrderNum: number;
    nearPodiumsCount: number; // 2nd or 3rd in finished races
    racePodiumsCount: number; // 1st, 2nd or 3rd in finished races
    draftedTotalCount: number;
    draftedScoringCount: number;
    draftHitPct: number;
  }

  const raceTeamTotals = new Map<string, Array<{ key: string; pts: number }>>();
  const perTeamRaceMap = new Map<string, Map<string, number>>();
  const multiStageRaces = new Set<string>();

  activeTeams.forEach((t) => {
    const key = t.nombreEquipo || t.jugador;
    const rMap = new Map<string, number>();
    (t.detalles || []).forEach((d) => {
      if (!d.carrera || isIgnoredCyclistName(d.ciclista)) return;
      rMap.set(d.carrera, (rMap.get(d.carrera) || 0) + Number(d.puntosObtenidos || 0));
      const etapaStr = String(d.etapa || "").toLowerCase();
      if (etapaStr.includes("etapa") || /^e\d+/i.test(etapaStr.trim()) || etapaStr.includes("prólogo") || etapaStr.includes("prologo")) {
        multiStageRaces.add(d.carrera);
      }
    });
    perTeamRaceMap.set(key, rMap);
    rMap.forEach((pts, race) => {
      if (!raceTeamTotals.has(race)) raceTeamTotals.set(race, []);
      raceTeamTotals.get(race)!.push({ key, pts });
    });
  });

  const isClassicOrOneDayRace = (raceName: string, category: string): boolean => {
    const catNorm = (category || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
    if (isGrandTour(raceName) || catNorm === "gv" || catNorm === "gt") return false;
    if (isMonument(raceName, category)) return true;
    if (
      catNorm.startsWith("1.") ||
      catNorm.includes("clasic") ||
      catNorm.includes("monum") ||
      catNorm.includes("un dia") ||
      catNorm === "c1" ||
      catNorm === "c2" ||
      catNorm === "c3" ||
      catNorm === "m"
    ) {
      return true;
    }
    if (
      catNorm.startsWith("2.") ||
      catNorm.includes("vuelta") ||
      catNorm.includes("etapa") ||
      catNorm.includes("tour")
    ) {
      return false;
    }
    return !multiStageRaces.has(raceName);
  };

  // Race podiums (1st, 2nd, 3rd) & near podiums (2nd, 3rd) in each race
  const nearPodiumsByTeam = new Map<string, number>();
  const racePodiumsByTeam = new Map<string, number>();
  raceTeamTotals.forEach((entries) => {
    const sorted = [...entries].sort((a, b) => b.pts - a.pts);
    sorted.forEach((e, i) => {
      if (i <= 2 && e.pts > 0) {
        racePodiumsByTeam.set(e.key, (racePodiumsByTeam.get(e.key) || 0) + 1);
      }
      if ((i === 1 || i === 2) && e.pts > 0) {
        nearPodiumsByTeam.set(e.key, (nearPodiumsByTeam.get(e.key) || 0) + 1);
      }
    });
  });

  const deepMetricsMap = new Map<string, TeamDeepMetrics>();
  let leagueMaxGv = 0;
  let leagueMaxMonument = 0;
  let leagueMaxClassics = 0;
  let leagueMaxU25 = 0;
  let leagueMaxSingleRiderPts = 0;
  let leagueMaxRaceExplosion = 0;
  let leagueMaxStealVor = -Infinity;
  let leagueMaxDraftHitPct = 0;

  activeTeams.forEach((t, idx) => {
    const key = t.nombreEquipo || t.jugador;
    const rank = idx + 1;
    const pts = t.puntos || 0;
    const wins = resolveWins(globalTeamWinsCount, t);
    const partials = resolveWins(globalTeamPartialWinsCount?.totals, t);

    let gvPoints = 0;
    let monumentPoints = 0;
    let classicsPoints = 0;
    const rMap = perTeamRaceMap.get(key) || new Map<string, number>();

    let bestRaceName = "";
    let bestRacePoints = 0;
    rMap.forEach((rPts, rName) => {
      const cat = raceCategoryByName?.[rName] || "";
      if (isGrandTour(rName) || cat.toUpperCase() === "GV" || cat.toUpperCase() === "GT") {
        gvPoints += rPts;
      }
      if (isMonument(rName, cat)) {
        monumentPoints += rPts;
      }
      if (isClassicOrOneDayRace(rName, cat)) {
        classicsPoints += rPts;
      }
      if (rPts > bestRacePoints) {
        bestRacePoints = rPts;
        bestRaceName = rName;
      }
    });

    // Monument wins directly from raceWinners
    const monumentWins: string[] = [];
    Object.entries(raceWinners || {}).forEach(([raceName, winnerName]) => {
      const cat = raceCategoryByName?.[raceName] || "";
      if (!isMonument(raceName, cat)) return;
      if (
        winnerName === t.nombreEquipo ||
        winnerName === t.jugador
      ) {
        monumentWins.push(raceName);
      }
    });

    // Consecutive races scoring streak along uniqueRaces order
    let maxConsecutiveRaces = 0;
    let curStreak = 0;
    completedRaces.forEach((raceName) => {
      if ((rMap.get(raceName) || 0) > 0) {
        curStreak += 1;
        if (curStreak > maxConsecutiveRaces) maxConsecutiveRaces = curStreak;
      } else {
        curStreak = 0;
      }
    });

    // Rider breakdown for U25, VOR steal (R6+), Solid Block, and MVP Superstar
    let u25Points = 0;
    let scoringRidersCount = 0;
    let topRiderPts = 0;
    let topRiderName = "";
    let bestSteal: TeamDeepMetrics["bestSteal"] = null;

    draftedCyclistPoints.forEach((c) => {
      if (c.managerKey !== key) return;
      if (c.points > 0) {
        scoringRidersCount += 1;
        if (c.points > topRiderPts) {
          topRiderPts = c.points;
          topRiderName = c.name;
        }
        if (c.age <= youngMaxAge) {
          u25Points += c.points;
        }
      }
      if (c.round >= stealMinRound && c.points > 0) {
        const med = roundMedians.get(c.round) ?? 0;
        const vor = Math.round(c.points - med);
        if (!bestSteal || vor > bestSteal.vor) {
          bestSteal = { name: c.name, round: c.round, vor, points: c.points };
        }
      }
    });

    const topRiderSharePct = pts > 0 ? Math.round((topRiderPts / pts) * 100) : 0;
    const draftOrderNum = parseOrderNum(t.orden);
    const orderGain = draftOrderNum > 0 ? draftOrderNum - rank : 0;
    const nearPodiumsCount = nearPodiumsByTeam.get(key) || 0;
    const racePodiumsCount = racePodiumsByTeam.get(key) || 0;
    const draftedRoster = draftedRosterByTeam.get(key);
    const draftedTotalCount = draftedRoster ? draftedRoster.size : 0;
    let draftedScoringCount = 0;
    if (draftedRoster) {
      draftedRoster.forEach((cName) => {
        const entry = draftedCyclistPoints.get(`${key}::${cName}`);
        if (entry && entry.points > 0) draftedScoringCount += 1;
      });
    }
    const draftHitPct =
      draftedTotalCount > 0
        ? Math.round((draftedScoringCount / draftedTotalCount) * 100)
        : 0;

    if (gvPoints > leagueMaxGv) leagueMaxGv = gvPoints;
    if (monumentPoints > leagueMaxMonument) leagueMaxMonument = monumentPoints;
    if (classicsPoints > leagueMaxClassics) leagueMaxClassics = classicsPoints;
    if (u25Points > leagueMaxU25) leagueMaxU25 = u25Points;
    if (topRiderPts > leagueMaxSingleRiderPts) leagueMaxSingleRiderPts = topRiderPts;
    if (bestRacePoints > leagueMaxRaceExplosion) leagueMaxRaceExplosion = bestRacePoints;
    if (bestSteal && bestSteal.vor > leagueMaxStealVor) {
      leagueMaxStealVor = bestSteal.vor;
    }
    if (draftedTotalCount > 0 && draftHitPct > leagueMaxDraftHitPct) {
      leagueMaxDraftHitPct = draftHitPct;
    }

    deepMetricsMap.set(key, {
      team: t,
      key,
      rank,
      points: pts,
      wins,
      partials,
      gvPoints,
      monumentPoints,
      monumentWins,
      classicsPoints,
      u25Points,
      scoredRacesCount: Array.from(rMap.values()).filter((v) => v > 0).length,
      maxConsecutiveRaces,
      bestRaceName,
      bestRacePoints,
      bestSteal,
      scoringRidersCount,
      topRiderSharePct,
      topRiderPts,
      topRiderName,
      orderGain,
      draftOrderNum,
      nearPodiumsCount,
      racePodiumsCount,
      draftedTotalCount,
      draftedScoringCount,
      draftHitPct,
    });
  });

  const leaderPts = activeTeams[0]?.puntos || 0;
  const podiumCutoffRank = criteria.sube_al_cajon?.maxRank ?? 3;
  const podiumCutoffPts =
    activeTeams[Math.min(activeTeams.length - 1, Math.max(0, podiumCutoffRank - 1))]?.puntos ??
    leaderPts;

  // 4. Evaluate every achievement for every manager
  const holdersByAchievement: Record<string, string[]> = {};
  resolvedDefinitions.forEach((def) => {
    holdersByAchievement[def.id] = [];
  });

  const rawStatusesByManager = new Map<string, Omit<ManagerAchievementStatus, "holdersCount" | "totalManagers">[]>();

  activeTeams.forEach((t) => {
    const key = t.nombreEquipo || t.jugador;
    const m = deepMetricsMap.get(key)!;
    const statuses: Omit<ManagerAchievementStatus, "holdersCount" | "totalManagers">[] = [];

    resolvedDefinitions.forEach((def) => {
      const c = criteria[def.id] || DEFAULT_ACHIEVEMENTS_CRITERIA[def.id];
      let unlocked = false;
      let progressPct = 0;
      let currentLabel = "";
      let proofText = "";

      switch (def.id) {
        case "maillot_amarillo": {
          const maxRank = c.maxRank ?? 1;
          const cutoffPts =
            activeTeams[Math.min(activeTeams.length - 1, Math.max(0, maxRank - 1))]?.puntos ??
            leaderPts;
          unlocked = m.rank <= maxRank && m.points > 0;
          progressPct = unlocked
            ? 100
            : cutoffPts > 0
            ? Math.min(99, Math.round((m.points / cutoffPts) * 100))
            : 0;
          currentLabel = `${m.rank}º (${formatPoints(m.points, true)})`;
          proofText = unlocked
            ? maxRank === 1
              ? `Líder actual con ${formatPoints(m.points, true)}`
              : `Top ${maxRank} actual (${m.rank}º con ${formatPoints(m.points, true)})`
            : `A ${formatPoints(Math.max(0, cutoffPts - m.points), true)} del objetivo`;
          break;
        }
        case "sube_al_cajon": {
          const maxRank = c.maxRank ?? 3;
          unlocked = m.rank <= maxRank && m.points > 0;
          progressPct = unlocked
            ? 100
            : podiumCutoffPts > 0
            ? Math.min(99, Math.round((m.points / podiumCutoffPts) * 100))
            : 0;
          currentLabel = `${m.rank}º general`;
          proofText = unlocked
            ? `En Top ${maxRank} (${m.rank}º con ${formatPoints(m.points, true)})`
            : `A ${formatPoints(Math.max(0, podiumCutoffPts - m.points), true)} del ${maxRank}º puesto`;
          break;
        }
        case "tricampeon": {
          const minWins = Math.max(1, c.minWins ?? 3);
          unlocked = m.wins >= minWins;
          progressPct = Math.min(100, Math.round((m.wins / minWins) * 100));
          currentLabel = `${m.wins}/${minWins} victorias`;
          proofText = unlocked
            ? `${m.wins} carreras ganadas en la temporada`
            : `Lleva ${m.wins} de ${minWins} victorias de carrera`;
          break;
        }
        case "bautismo_victoria": {
          const minWins = Math.max(1, c.minWins ?? 1);
          unlocked = m.wins >= minWins;
          progressPct = Math.min(100, Math.round((m.wins / minWins) * 100));
          currentLabel = `${m.wins} ${m.wins === 1 ? "victoria" : "victorias"}`;
          proofText = unlocked
            ? `Ya sabe lo que es ganar (${m.wins} ${m.wins === 1 ? "triunfo" : "triunfos"})`
            : minWins === 1
            ? "Aún busca su primera victoria de carrera"
            : `Lleva ${m.wins} de ${minWins} victorias de carrera`;
          break;
        }
        case "club_puntos": {
          const minPts = Math.max(1, c.minPoints ?? 2000);
          unlocked = m.points >= minPts;
          progressPct = Math.min(100, Math.round((m.points / minPts) * 100));
          currentLabel = formatPoints(m.points, true);
          proofText = unlocked
            ? `Superó la barrera con ${formatPoints(m.points, true)}`
            : `Acumula ${formatPoints(m.points)} de ${formatPoints(minPts, true)}`;
          break;
        }
        case "rey_grandes_vueltas": {
          const minPts = Math.max(1, c.minPoints ?? 1500);
          const allowLeader = c.allowLeader ?? true;
          const isLeader = allowLeader && m.gvPoints > 0 && m.gvPoints === leagueMaxGv;
          unlocked = isLeader || m.gvPoints >= minPts;
          const target =
            allowLeader && leagueMaxGv > 0 ? Math.min(minPts, leagueMaxGv) : minPts;
          progressPct = unlocked
            ? 100
            : target > 0
            ? Math.min(99, Math.round((m.gvPoints / target) * 100))
            : 0;
          currentLabel = formatPoints(m.gvPoints, true);
          proofText = unlocked
            ? isLeader
              ? `Líder de Grandes Vueltas con ${formatPoints(m.gvPoints, true)}`
              : `Superó la barrera con ${formatPoints(m.gvPoints, true)} en GV`
            : m.gvPoints > 0
            ? `${formatPoints(m.gvPoints, true)} en GV (objetivo: ${formatPoints(target, true)})`
            : "Sin puntos en Grandes Vueltas todavía";
          break;
        }
        case "conquistador_monumentos": {
          const minMonWins = Math.max(1, c.minMonumentWins ?? 1);
          const allowLeader = c.allowLeader ?? true;
          const isLeader =
            allowLeader && m.monumentPoints > 0 && m.monumentPoints === leagueMaxMonument;
          unlocked = m.monumentWins.length >= minMonWins || isLeader;
          progressPct = unlocked
            ? 100
            : allowLeader && leagueMaxMonument > 0
            ? Math.min(99, Math.round((m.monumentPoints / leagueMaxMonument) * 100))
            : Math.min(99, Math.round((m.monumentWins.length / minMonWins) * 100));
          currentLabel = formatPoints(m.monumentPoints, true);
          proofText =
            m.monumentWins.length >= minMonWins
              ? `Ganó ${m.monumentWins.join(", ")}`
              : isLeader
              ? `Líder en Monumentos (${formatPoints(m.monumentPoints, true)})`
              : leagueMaxMonument > 0
              ? `${m.monumentWins.length}/${minMonWins} vict. · ${formatPoints(m.monumentPoints, true)} en Monumentos`
              : "Aún sin Monumentos disputados";
          break;
        }
        case "rey_clasicas": {
          const minPts = Math.max(1, c.minPoints ?? 500);
          const allowLeader = c.allowLeader ?? true;
          const isLeader =
            allowLeader && m.classicsPoints > 0 && m.classicsPoints === leagueMaxClassics;
          unlocked = isLeader || m.classicsPoints >= minPts;
          const target =
            allowLeader && leagueMaxClassics > 0
              ? Math.min(minPts, leagueMaxClassics)
              : minPts;
          progressPct = unlocked
            ? 100
            : target > 0
            ? Math.min(99, Math.round((m.classicsPoints / target) * 100))
            : 0;
          currentLabel = formatPoints(m.classicsPoints, true);
          proofText = unlocked
            ? isLeader
              ? `Líder en Clásicas de un día con ${formatPoints(m.classicsPoints, true)}`
              : `Sumó ${formatPoints(m.classicsPoints, true)} en Clásicas`
            : m.classicsPoints > 0
            ? `${formatPoints(m.classicsPoints, true)} en Clásicas (objetivo: ${formatPoints(target, true)})`
            : "Aún sin puntos en Clásicas de un día";
          break;
        }
        case "cazador_etapas": {
          const minPartials = Math.max(1, c.minPartials ?? 10);
          unlocked = m.partials >= minPartials;
          progressPct = Math.min(100, Math.round((m.partials / minPartials) * 100));
          currentLabel = `${m.partials}/${minPartials} parciales`;
          proofText = unlocked
            ? `${m.partials} triunfos parciales acumulados`
            : `Faltan ${Math.max(0, minPartials - m.partials)} parciales para desbloquear`;
          break;
        }
        case "diesel_incansable": {
          const minPct = Math.max(1, c.minPct ?? 80);
          const minRaces = Math.max(1, c.minRaces ?? 5);
          const totalRaces = completedRaces.length;
          const pct = totalRaces > 0 ? Math.round((m.scoredRacesCount / totalRaces) * 100) : 0;
          unlocked = totalRaces >= minRaces && pct >= minPct;
          progressPct =
            totalRaces < minRaces
              ? Math.min(90, Math.round((m.scoredRacesCount / minRaces) * 100))
              : Math.min(100, Math.round((pct / minPct) * 100));
          currentLabel = `${pct}% (${m.scoredRacesCount}/${totalRaces})`;
          proofText = unlocked
            ? `Puntuó en ${m.scoredRacesCount} de ${totalRaces} carreras (${pct}%)`
            : totalRaces < minRaces
            ? `Necesita mín. ${minRaces} carreras disputadas (${m.scoredRacesCount}/${totalRaces})`
            : `Constancia actual: ${pct}% (objetivo: ${minPct}%)`;
          break;
        }
        case "ojo_de_lince": {
          const minVor = Math.max(1, c.minVor ?? 150);
          const allowLeader = c.allowLeader ?? true;
          const isBestLeagueVor =
            allowLeader &&
            Boolean(m.bestSteal) &&
            leagueMaxStealVor > 0 &&
            m.bestSteal!.vor === leagueMaxStealVor;
          unlocked = (m.bestSteal?.vor ?? 0) >= minVor || isBestLeagueVor;
          const curVor = Math.max(0, m.bestSteal?.vor ?? 0);
          progressPct = unlocked ? 100 : Math.min(99, Math.round((curVor / minVor) * 100));
          currentLabel = m.bestSteal ? `+${formatPoints(m.bestSteal.vor)} VOR` : "0 VOR";
          proofText = m.bestSteal
            ? unlocked
              ? `${m.bestSteal.name} (R${m.bestSteal.round}): +${formatPoints(m.bestSteal.vor)} pts sobre mediana`
              : `Mejor pick R${stealMinRound}+: ${m.bestSteal.name} (+${formatPoints(m.bestSteal.vor)} VOR / objetivo +${formatPoints(minVor)})`
            : `Aún sin ciclistas de Ronda ${stealMinRound}+ puntuando`;
          break;
        }
        case "bloque_solido": {
          const minRiders = Math.max(1, c.minRiders ?? 10);
          const maxShare = Math.max(1, c.maxTopSharePct ?? 25);
          const meetsCount = m.scoringRidersCount >= minRiders;
          const meetsShare = m.topRiderSharePct > 0 && m.topRiderSharePct <= maxShare;
          unlocked = meetsCount && meetsShare;
          const countRatio = Math.min(1, m.scoringRidersCount / minRiders);
          const shareBonus = meetsShare ? 1 : 0.65;
          progressPct = unlocked ? 100 : Math.min(95, Math.round(countRatio * shareBonus * 100));
          currentLabel = `${m.scoringRidersCount} ciclistas · Top1 ${m.topRiderSharePct}%`;
          proofText = unlocked
            ? `${m.scoringRidersCount} corredores sumando (máx. dependencia ${m.topRiderSharePct}%)`
            : `${m.scoringRidersCount}/${minRiders} ciclistas sumando · ${m.topRiderName || "Líder"} aporta ${m.topRiderSharePct}% (máx. ${maxShare}%)`;
          break;
        }
        case "cantera_de_oro": {
          const minPts = Math.max(1, c.minPoints ?? 600);
          const allowLeader = c.allowLeader ?? true;
          const isU25Leader = allowLeader && m.u25Points > 0 && m.u25Points === leagueMaxU25;
          unlocked = isU25Leader || m.u25Points >= minPts;
          const target =
            allowLeader && leagueMaxU25 > 0 ? Math.min(minPts, leagueMaxU25) : minPts;
          progressPct = unlocked
            ? 100
            : target > 0
            ? Math.min(99, Math.round((m.u25Points / target) * 100))
            : 0;
          currentLabel = `${formatPoints(m.u25Points, true)} Sub-${youngMaxAge}`;
          proofText = unlocked
            ? isU25Leader
              ? `Líder Sub-${youngMaxAge} de la liga con ${formatPoints(m.u25Points, true)}`
              : `${formatPoints(m.u25Points, true)} aportados por jóvenes Sub-${youngMaxAge}`
            : `${formatPoints(m.u25Points, true)} con Sub-${youngMaxAge} (objetivo: ${formatPoints(target, true)})`;
          break;
        }
        case "remontada_epica": {
          const minPositions = Math.max(1, c.minPositions ?? 4);
          unlocked = m.draftOrderNum > 0 && m.orderGain >= minPositions;
          const clampedGain = Math.max(0, m.orderGain);
          progressPct = unlocked ? 100 : Math.min(99, Math.round((clampedGain / minPositions) * 100));
          currentLabel =
            m.draftOrderNum > 0
              ? `Draft #${m.draftOrderNum} → ${m.rank}º`
              : `${m.rank}º general`;
          proofText = unlocked
            ? `Subió +${m.orderGain} puestos desde el Draft #${m.draftOrderNum} hasta el ${m.rank}º`
            : m.draftOrderNum > 0
            ? m.orderGain > 0
              ? `Gana +${m.orderGain} puestos respecto a su Draft #${m.draftOrderNum} (objetivo: +${minPositions})`
              : `Salió #${m.draftOrderNum} en el Draft y marcha ${m.rank}º`
            : "Sin orden de draft asignado";
          break;
        }
        case "superestrella_mvp": {
          const minPts = Math.max(1, c.minPoints ?? 600);
          const allowLeader = c.allowLeader ?? true;
          const isMvpOwner =
            allowLeader &&
            m.topRiderPts > 0 &&
            m.topRiderPts === leagueMaxSingleRiderPts;
          unlocked = m.topRiderPts >= minPts || isMvpOwner;
          const target =
            allowLeader && leagueMaxSingleRiderPts > 0
              ? Math.min(minPts, leagueMaxSingleRiderPts)
              : minPts;
          progressPct = unlocked
            ? 100
            : target > 0
            ? Math.min(99, Math.round((m.topRiderPts / target) * 100))
            : 0;
          currentLabel = m.topRiderName
            ? `${m.topRiderName} (${formatPoints(m.topRiderPts)})`
            : "0 pts";
          proofText = m.topRiderName
            ? unlocked
              ? `${m.topRiderName}: ${formatPoints(m.topRiderPts, true)}${isMvpOwner ? " (MVP de la liga)" : ""}`
              : `Mejor corredor: ${m.topRiderName} con ${formatPoints(m.topRiderPts, true)} (objetivo: ${formatPoints(target, true)})`
            : "Aún sin corredores puntuando";
          break;
        }
        case "explosion_atomica": {
          const minPts = Math.max(1, c.minPoints ?? 350);
          const allowLeader = c.allowLeader ?? true;
          const isLeagueRecord =
            allowLeader && m.bestRacePoints > 0 && m.bestRacePoints === leagueMaxRaceExplosion;
          unlocked = m.bestRacePoints >= minPts || isLeagueRecord;
          progressPct = unlocked
            ? 100
            : Math.min(99, Math.round((m.bestRacePoints / minPts) * 100));
          currentLabel = `${formatPoints(m.bestRacePoints, true)}`;
          proofText = unlocked
            ? `${formatPoints(m.bestRacePoints, true)} en ${m.bestRaceName}${isLeagueRecord ? " (récord liga)" : ""}`
            : m.bestRaceName
            ? `Mejor marca: ${formatPoints(m.bestRacePoints, true)} en ${m.bestRaceName} (objetivo: ${formatPoints(minPts)})`
            : "Aún sin carreras puntuadas";
          break;
        }
        case "racha_imbatible": {
          const minStreak = Math.max(1, c.minStreak ?? 6);
          unlocked = m.maxConsecutiveRaces >= minStreak;
          progressPct = Math.min(100, Math.round((m.maxConsecutiveRaces / minStreak) * 100));
          currentLabel = `${m.maxConsecutiveRaces}/${minStreak} seguidas`;
          proofText = unlocked
            ? `Encadenó ${m.maxConsecutiveRaces} carreras consecutivas puntuando`
            : `Mejor racha: ${m.maxConsecutiveRaces} carreras seguidas (objetivo: ${minStreak})`;
          break;
        }
        case "maldicion_poulidor": {
          const minNear = Math.max(1, c.minNearPodiums ?? 3);
          unlocked = m.nearPodiumsCount >= minNear;
          progressPct = Math.min(100, Math.round((m.nearPodiumsCount / minNear) * 100));
          currentLabel = `${m.nearPodiumsCount}/${minNear} podios`;
          proofText = unlocked
            ? `${m.nearPodiumsCount} veces 2º o 3º en carreras de la temporada`
            : `Suma ${m.nearPodiumsCount} puestos 2º/3º en carreras (objetivo: ${minNear})`;
          break;
        }
        case "habitual_podio": {
          const minPod = Math.max(1, c.minPodiums ?? 5);
          unlocked = m.racePodiumsCount >= minPod;
          progressPct = Math.min(100, Math.round((m.racePodiumsCount / minPod) * 100));
          currentLabel = `${m.racePodiumsCount}/${minPod} podios`;
          proofText = unlocked
            ? `${m.racePodiumsCount} podios (Top 3) en carreras de la temporada`
            : `Lleva ${m.racePodiumsCount} de ${minPod} podios en carreras`;
          break;
        }
        case "acierto_draft": {
          const minPct = Math.max(1, c.minPct ?? 70);
          const allowLeader = c.allowLeader ?? true;
          const isLeader =
            allowLeader &&
            m.draftedTotalCount > 0 &&
            m.draftHitPct > 0 &&
            m.draftHitPct === leagueMaxDraftHitPct;
          unlocked = m.draftedTotalCount > 0 && (m.draftHitPct >= minPct || isLeader);
          const targetPct =
            allowLeader && leagueMaxDraftHitPct > 0
              ? Math.min(minPct, leagueMaxDraftHitPct)
              : minPct;
          progressPct = unlocked
            ? 100
            : targetPct > 0
            ? Math.min(99, Math.round((m.draftHitPct / targetPct) * 100))
            : 0;
          currentLabel =
            m.draftedTotalCount > 0
              ? `${m.draftHitPct}% (${m.draftedScoringCount}/${m.draftedTotalCount})`
              : "Sin datos Draft";
          proofText =
            m.draftedTotalCount > 0
              ? unlocked
                ? isLeader
                  ? `Mejor puntería de Draft: ${m.draftedScoringCount}/${m.draftedTotalCount} fichajes puntuando (${m.draftHitPct}%)`
                  : `${m.draftedScoringCount} de ${m.draftedTotalCount} ciclistas del Draft puntuaron (${m.draftHitPct}%)`
                : `${m.draftedScoringCount}/${m.draftedTotalCount} del Draft puntuando (${m.draftHitPct}% · objetivo: ${targetPct}%)`
              : "Sin elecciones de Draft cargadas";
          break;
        }
      }

      if (unlocked) {
        holdersByAchievement[def.id].push(
          formatTeamWithOrder(t.nombreEquipo || t.jugador, t.orden)
        );
      }

      statuses.push({
        ...def,
        unlocked,
        progressPct,
        currentLabel,
        proofText,
      });
    });

    rawStatusesByManager.set(key, statuses);
  });

  // 4b. Compute live league distribution summaries per achievement (for Admin calibrator)
  const allMetrics = Array.from(deepMetricsMap.values());
  const buildLeagueSummary = (id: string): string => {
    const totalRaces = completedRaces.length;
    switch (id) {
      case "maillot_amarillo":
      case "sube_al_cajon":
        return `Líder: ${formatPoints(leaderPts, true)} · 3º: ${formatPoints(
          activeTeams[2]?.puntos ?? 0,
          true
        )}`;
      case "tricampeon":
      case "bautismo_victoria": {
        const vals = allMetrics.map((m) => m.wins);
        return `Máx: ${Math.max(0, ...vals)} vict. · Mediana: ${Math.round(getMedian(vals))}`;
      }
      case "club_puntos": {
        const vals = allMetrics.map((m) => m.points);
        return `Máx: ${formatPoints(Math.max(0, ...vals), true)} · Mediana: ${formatPoints(
          Math.round(getMedian(vals)),
          true
        )}`;
      }
      case "rey_grandes_vueltas": {
        const vals = allMetrics.map((m) => m.gvPoints);
        return `Máx GV: ${formatPoints(Math.max(0, ...vals), true)} · Mediana: ${formatPoints(
          Math.round(getMedian(vals)),
          true
        )}`;
      }
      case "conquistador_monumentos": {
        const winVals = allMetrics.map((m) => m.monumentWins.length);
        return `Máx vict.: ${Math.max(0, ...winVals)} · Máx pts: ${formatPoints(
          leagueMaxMonument,
          true
        )}`;
      }
      case "rey_clasicas": {
        const vals = allMetrics.map((m) => m.classicsPoints);
        return `Máx Clásicas: ${formatPoints(
          Math.max(0, ...vals),
          true
        )} · Mediana: ${formatPoints(Math.round(getMedian(vals)), true)}`;
      }
      case "cazador_etapas": {
        const vals = allMetrics.map((m) => m.partials);
        return `Máx: ${Math.max(0, ...vals)} parciales · Mediana: ${Math.round(getMedian(vals))}`;
      }
      case "diesel_incansable": {
        const pcts = allMetrics.map((m) =>
          totalRaces > 0 ? Math.round((m.scoredRacesCount / totalRaces) * 100) : 0
        );
        return `Máx: ${Math.max(0, ...pcts)}% · Mediana: ${Math.round(
          getMedian(pcts)
        )}% (${totalRaces} carr.)`;
      }
      case "ojo_de_lince": {
        const vors = allMetrics.map((m) => Math.max(0, m.bestSteal?.vor ?? 0));
        return `Mejor VOR R${stealMinRound}+: +${formatPoints(
          Math.max(0, ...vors)
        )} · Mediana: +${formatPoints(Math.round(getMedian(vors)))}`;
      }
      case "bloque_solido": {
        const riders = allMetrics.map((m) => m.scoringRidersCount);
        const shares = allMetrics.map((m) => m.topRiderSharePct).filter((s) => s > 0);
        return `Ciclistas: ${Math.min(...riders)}–${Math.max(
          ...riders
        )} · Top1: ${shares.length ? `${Math.min(...shares)}%–${Math.max(...shares)}%` : "0%"}`;
      }
      case "cantera_de_oro": {
        const vals = allMetrics.map((m) => m.u25Points);
        return `Máx Sub-${youngMaxAge}: ${formatPoints(
          Math.max(0, ...vals),
          true
        )} · Mediana: ${formatPoints(Math.round(getMedian(vals)), true)}`;
      }
      case "remontada_epica": {
        const vals = allMetrics.map((m) => m.orderGain);
        return `Mayor subida: +${Math.max(0, ...vals)} puestos`;
      }
      case "superestrella_mvp": {
        const vals = allMetrics.map((m) => m.topRiderPts);
        return `MVP liga: ${formatPoints(
          Math.max(0, ...vals),
          true
        )} · Mediana Top1: ${formatPoints(Math.round(getMedian(vals)), true)}`;
      }
      case "explosion_atomica": {
        const vals = allMetrics.map((m) => m.bestRacePoints);
        return `Récord carrera: ${formatPoints(
          Math.max(0, ...vals),
          true
        )} · Mediana: ${formatPoints(Math.round(getMedian(vals)), true)}`;
      }
      case "racha_imbatible": {
        const vals = allMetrics.map((m) => m.maxConsecutiveRaces);
        return `Racha máx: ${Math.max(0, ...vals)} seg. · Mediana: ${Math.round(
          getMedian(vals)
        )}`;
      }
      case "maldicion_poulidor": {
        const vals = allMetrics.map((m) => m.nearPodiumsCount);
        return `Máx 2º/3º: ${Math.max(0, ...vals)} · Mediana: ${Math.round(getMedian(vals))}`;
      }
      case "habitual_podio": {
        const vals = allMetrics.map((m) => m.racePodiumsCount);
        return `Máx podios: ${Math.max(0, ...vals)} · Mediana: ${Math.round(getMedian(vals))}`;
      }
      case "acierto_draft": {
        const pcts = allMetrics
          .filter((m) => m.draftedTotalCount > 0)
          .map((m) => m.draftHitPct);
        if (pcts.length === 0) return "Sin elecciones de Draft cargadas";
        return `Máx acierto: ${Math.max(0, ...pcts)}% · Mediana: ${Math.round(getMedian(pcts))}%`;
      }
      default:
        return "";
    }
  };

  const leagueStatsByAchievement: Record<string, AchievementLeagueStats> = {};
  resolvedDefinitions.forEach((def) => {
    const holdersCount = holdersByAchievement[def.id]?.length || 0;
    leagueStatsByAchievement[def.id] = {
      holdersCount,
      totalManagers,
      holdersPct: totalManagers > 0 ? Math.round((holdersCount / totalManagers) * 100) : 0,
      summaryText: buildLeagueSummary(def.id),
    };
  });

  // 5. Assemble final profiles sorted by Prestige XP desc, unlockedCount desc, points desc
  const profiles: ManagerAchievementsProfile[] = activeTeams.map((t, idx) => {
    const key = t.nombreEquipo || t.jugador;
    const rawList = rawStatusesByManager.get(key) || [];
    const achievements: ManagerAchievementStatus[] = rawList.map((s) => ({
      ...s,
      holdersCount: holdersByAchievement[s.id]?.length || 0,
      totalManagers,
    }));

    const rarityCounts: Record<AchievementRarity, number> = {
      legendary: 0,
      epic: 0,
      rare: 0,
      common: 0,
    };

    let unlockedCount = 0;
    let totalXp = 0;
    achievements.forEach((a) => {
      if (a.unlocked && (criteria[a.id]?.enabled ?? true)) {
        unlockedCount += 1;
        totalXp += a.xp;
        rarityCounts[a.rarity] += 1;
      }
    });

    const totalCount = achievements.filter((a) => criteria[a.id]?.enabled ?? true).length;
    const completionPct =
      totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

    return {
      managerKey: key,
      teamName: t.nombreEquipo || t.jugador,
      managerName: t.jugador,
      order: t.orden || "",
      rank: idx + 1,
      points: t.puntos || 0,
      unlockedCount,
      totalCount,
      completionPct,
      totalXp,
      maxXp: maxPossibleXp,
      rarityCounts,
      collectorTitle: computeCollectorTitle(unlockedCount, totalCount),
      achievements,
    };
  });

  profiles.sort(
    (a, b) =>
      b.totalXp - a.totalXp ||
      b.unlockedCount - a.unlockedCount ||
      b.points - a.points
  );

  return {
    season,
    totalAchievements: resolvedDefinitions.filter((d) => criteria[d.id]?.enabled ?? true).length,
    maxPossibleXp,
    definitions: resolvedDefinitions,
    profiles,
    holdersByAchievement,
    leagueStatsByAchievement,
  };
}

export function buildAchievementsWhatsAppText(
  profile: ManagerAchievementsProfile,
  season: string
): string {
  const unlocked = profile.achievements.filter((a) => a.unlocked);
  const lines = [
    `🏅 *ÁLBUM DE LOGROS ${season} — ${formatTeamWithOrder(profile.teamName, profile.order)}*`,
    `🎖️ Rango: *${profile.collectorTitle}* · ${profile.unlockedCount}/${profile.totalCount} logros (${profile.completionPct}%) · *${profile.totalXp} XP*`,
    `📊 General: ${profile.rank}º (${formatPoints(profile.points, true)})`,
    "",
  ];

  if (unlocked.length > 0) {
    lines.push("✨ *MEDALLAS DESBLOQUEADAS*");
    unlocked.forEach((a) => {
      const tier =
        a.rarity === "legendary"
          ? "🟡"
          : a.rarity === "epic"
          ? "🟣"
          : a.rarity === "rare"
          ? "🔵"
          : "⚪";
      lines.push(`${tier} *${a.title}* — ${a.proofText}`);
    });
  } else {
    lines.push("⏳ Todavía sin logros desbloqueados esta temporada — ¡la carretera es larga!");
  }

  return lines.join("\n");
}
