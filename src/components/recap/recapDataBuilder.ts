import {
  AppState,
  CyclistMetadata,
  PlayerScore,
} from "../../lib/types";
import { PartialWinsSummary } from "../../lib/stores/useComputedStore";
import {
  isGrandTour,
  isIgnoredCyclistName,
  isMonument,
  isSameRace,
} from "../../lib/cyclingDomain";
import { formatPoints, formatTeamWithOrder } from "../../lib/formatters";
import { normalizeTeamIdentifier } from "../../lib/stores/useMyTeamStore";
import {
  RecapDeckPayload,
  RecapRankedItem,
  RecapSlide,
  RecapSpecialtyItem,
  RecapSpotlightData,
  RecapSurpriseItem,
} from "./types";

function parseRoundNumber(roundRaw?: string | number | null): number {
  if (roundRaw === undefined || roundRaw === null) return 0;
  const str = String(roundRaw).trim().toLowerCase();
  if (!str || str.includes("no draft") || str === "libre" || str === "-") return 0;
  const digits = str.replace(/[^0-9]/g, "");
  const num = parseInt(digits, 10);
  if (!Number.isFinite(num) || num <= 0 || num >= 99) return 0;
  return num;
}

function isNoDraftTeam(name?: string | null): boolean {
  const clean = String(name || "").trim().toLowerCase();
  return !clean || clean === "no draft" || clean === "libre";
}

function getMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function classifyRacePillar(
  raceName: string,
  categoryRaw: string
): "gv" | "classic" | "stage1w" {
  if (isGrandTour(raceName)) return "gv";
  const cat = String(categoryRaw || "").trim().toUpperCase();
  if (cat === "GV" || cat === "GT" || cat.includes("GRAND TOUR")) return "gv";
  if (
    isMonument(raceName, cat) ||
    cat.startsWith("1.") ||
    cat.includes("MONUMENT") ||
    cat.includes("CLÁSIC") ||
    cat.includes("CLASIC") ||
    cat === "WC" ||
    cat === "EC" ||
    cat === "JJOO" ||
    cat === "OLY"
  ) {
    return "classic";
  }
  return "stage1w";
}

function resolveWinsCount(
  map: Record<string, number> | undefined,
  p: PlayerScore
): number {
  if (!map) return 0;
  return (
    map[p.nombreEquipo] ??
    map[p.jugador] ??
    0
  );
}

export interface BuildSeasonRecapInput {
  selectedSeason: string;
  files: AppState;
  leaderboard: PlayerScore[];
  uniqueRaces: string[];
  raceWinners: Record<string, string>;
  cyclistMetadata: Record<string, CyclistMetadata>;
  playerByCyclist: Record<string, string>;
  playerTeamMap: Record<string, string>;
  cyclistRoundMap: Record<string, string>;
  raceCategoryByName: Record<string, string>;
  globalTeamWinsCount: Record<string, number>;
  globalTeamPartialWinsCount: PartialWinsSummary;
  spotlightManager?: string | null;
  favoriteTeamName?: string | null;
}

export function buildSeasonRecapDeck(input: BuildSeasonRecapInput): RecapDeckPayload {
  const {
    selectedSeason,
    files,
    leaderboard,
    uniqueRaces,
    cyclistMetadata,
    playerByCyclist,
    playerTeamMap,
    cyclistRoundMap,
    raceCategoryByName,
    globalTeamWinsCount,
    globalTeamPartialWinsCount,
    spotlightManager,
    favoriteTeamName,
  } = input;

  const activeTeams = [...(leaderboard || [])]
    .filter((p) => !isNoDraftTeam(p.nombreEquipo) && !isNoDraftTeam(p.jugador))
    .sort((a, b) => (b.puntos || 0) - (a.puntos || 0));

  const noDraftEntry = (leaderboard || []).find(
    (p) => isNoDraftTeam(p.nombreEquipo) || isNoDraftTeam(p.jugador)
  );

  const totalCalendarRaces = Array.isArray(files?.carreras?.data)
    ? files.carreras.data.length
    : 0;
  const completedRaces = uniqueRaces?.length || 0;
  const progressPct =
    totalCalendarRaces > 0
      ? Math.min(100, Math.round((completedRaces / totalCalendarRaces) * 100))
      : 0;

  const totalLeaguePoints = activeTeams.reduce((acc, t) => acc + (t.puntos || 0), 0);
  const totalLeagueWins = activeTeams.reduce(
    (acc, t) => acc + resolveWinsCount(globalTeamWinsCount, t),
    0
  );

  const leader = activeTeams[0];
  const leaderPoints = leader?.puntos || 0;

  const favNorm = normalizeTeamIdentifier(favoriteTeamName);
  const isTeamFav = (t?: PlayerScore | null) => {
    if (!t || !favNorm) return false;
    return (
      normalizeTeamIdentifier(t.nombreEquipo) === favNorm ||
      normalizeTeamIdentifier(t.jugador) === favNorm
    );
  };

  // Build cyclist leaderboard across drafted & free agents (excluding ignored names like ANULADO)
  interface CyclistAgg {
    name: string;
    points: number;
    wins: number;
    days: number;
    racesCount: number;
    teamName: string;
    manager: string;
    roundStr: string;
    roundNum: number;
    isFreeAgent: boolean;
  }

  const cyclistAggMap = new Map<string, CyclistAgg>();
  const raceSetByCyclist = new Map<string, Set<string>>();

  (leaderboard || []).forEach((team) => {
    const teamIsFree = isNoDraftTeam(team.nombreEquipo) || isNoDraftTeam(team.jugador);
    (team.detalles || []).forEach((d) => {
      const name = String(d.ciclista || "").trim();
      if (!name || isIgnoredCyclistName(name)) return;
      const pts = Number(d.puntosObtenidos || 0);
      if (!cyclistAggMap.has(name)) {
        const meta = cyclistMetadata?.[name];
        const mappedPlayer = playerByCyclist?.[name] || team.jugador || "";
        const free = teamIsFree || isNoDraftTeam(mappedPlayer);
        const teamDisplay = free
          ? "Agente Libre (No draft)"
          : formatTeamWithOrder(
              playerTeamMap?.[mappedPlayer] || team.nombreEquipo || mappedPlayer,
              team.orden
            );
        const roundStr = cyclistRoundMap?.[name] || meta?.ronda || d.ronda || "";
        cyclistAggMap.set(name, {
          name,
          points: 0,
          wins: meta?.victorias || 0,
          days: meta?.diasCompeticion || 0,
          racesCount: meta?.carrerasDisputadas || 0,
          teamName: teamDisplay,
          manager: free ? "No draft" : team.nombreEquipo || team.jugador,
          roundStr: free ? "Libre" : roundStr ? `R${parseRoundNumber(roundStr) || roundStr}` : "Draft",
          roundNum: free ? 0 : parseRoundNumber(roundStr),
          isFreeAgent: free,
        });
        raceSetByCyclist.set(name, new Set());
      }
      const entry = cyclistAggMap.get(name)!;
      entry.points += pts;
      if (d.carrera) raceSetByCyclist.get(name)!.add(d.carrera);
    });
  });

  cyclistAggMap.forEach((entry, name) => {
    const countedRaces = raceSetByCyclist.get(name)?.size || 0;
    if (entry.racesCount === 0) entry.racesCount = countedRaces;
  });

  const allCyclists = Array.from(cyclistAggMap.values()).sort(
    (a, b) => b.points - a.points || b.wins - a.wins
  );
  const scoringCyclistsCount = allCyclists.filter((c) => c.points > 0).length;
  const topCyclists = allCyclists.slice(0, 5);
  const topFreeAgent = allCyclists.find((c) => c.isFreeAgent && c.points > 0) || null;

  // Draft Steal (VOR: points - round median, drafted riders round >= 4)
  const pointsByRound = new Map<number, number[]>();
  allCyclists.forEach((c) => {
    if (!c.isFreeAgent && c.roundNum > 0) {
      if (!pointsByRound.has(c.roundNum)) pointsByRound.set(c.roundNum, []);
      pointsByRound.get(c.roundNum)!.push(c.points);
    }
  });
  const roundMedians = new Map<number, number>();
  pointsByRound.forEach((vals, r) => roundMedians.set(r, getMedian(vals)));

  let bestDraftSteal: (CyclistAgg & { vor: number; roundMedian: number }) | null = null;
  allCyclists.forEach((c) => {
    if (c.isFreeAgent || c.roundNum < 4 || c.points <= 0) return;
    const med = roundMedians.get(c.roundNum) ?? 0;
    const vor = Math.round(c.points - med);
    if (
      !bestDraftSteal ||
      vor > bestDraftSteal.vor ||
      (vor === bestDraftSteal.vor && c.points > bestDraftSteal.points)
    ) {
      bestDraftSteal = { ...c, vor, roundMedian: Math.round(med) };
    }
  });

  // Pillar scores & race-by-race scores per manager
  const teamPillars = new Map<
    string,
    { team: PlayerScore; gv: number; classic: number; stage1w: number }
  >();
  const teamRaceScores = new Map<string, Map<string, number>>();
  const raceScoresByRace = new Map<string, Array<{ team: PlayerScore; pts: number }>>();

  activeTeams.forEach((t) => {
    const key = t.nombreEquipo || t.jugador;
    const pillar = { team: t, gv: 0, classic: 0, stage1w: 0 };
    const perRace = new Map<string, number>();

    (t.detalles || []).forEach((d) => {
      if (!d.carrera || isIgnoredCyclistName(d.ciclista)) return;
      const pts = Number(d.puntosObtenidos || 0);
      const cat = raceCategoryByName?.[d.carrera] || "";
      const bucket = classifyRacePillar(d.carrera, cat);
      pillar[bucket] += pts;
      perRace.set(d.carrera, (perRace.get(d.carrera) || 0) + pts);
    });

    teamPillars.set(key, pillar);
    teamRaceScores.set(key, perRace);

    perRace.forEach((pts, raceName) => {
      if (!raceScoresByRace.has(raceName)) raceScoresByRace.set(raceName, []);
      raceScoresByRace.get(raceName)!.push({ team: t, pts });
    });
  });

  const pickPillarLeader = (field: "gv" | "classic" | "stage1w") => {
    const sorted = Array.from(teamPillars.values()).sort((a, b) => b[field] - a[field]);
    return sorted[0] && sorted[0][field] > 0 ? sorted[0] : null;
  };

  const gvLeader = pickPillarLeader("gv");
  const classicLeader = pickPillarLeader("classic");
  const stage1wLeader = pickPillarLeader("stage1w");
  const winsLeader = [...activeTeams].sort(
    (a, b) =>
      resolveWinsCount(globalTeamWinsCount, b) -
        resolveWinsCount(globalTeamWinsCount, a) ||
      (b.puntos || 0) - (a.puntos || 0)
  )[0];

  // Biggest single-race explosion by a manager
  let biggestExplosion: { team: PlayerScore; race: string; pts: number } | null = null;
  teamRaceScores.forEach((perRace, teamKey) => {
    const teamObj = teamPillars.get(teamKey)?.team;
    if (!teamObj) return;
    perRace.forEach((pts, race) => {
      if (!biggestExplosion || pts > biggestExplosion.pts) {
        biggestExplosion = { team: teamObj, race, pts };
      }
    });
  });

  // Poulidor Index (near misses: 2nd * 3 + 3rd * 2 + 4th-5th * 1 across finished races)
  const poulidorByTeam = new Map<
    string,
    { team: PlayerScore; score: number; seconds: number; thirds: number; top5: number }
  >();
  raceScoresByRace.forEach((entries) => {
    const ranked = [...entries].sort((a, b) => b.pts - a.pts);
    ranked.forEach((entry, idx) => {
      const rank = idx + 1;
      if (rank < 2 || rank > 5 || entry.pts <= 0) return;
      const key = entry.team.nombreEquipo || entry.team.jugador;
      if (!poulidorByTeam.has(key)) {
        poulidorByTeam.set(key, {
          team: entry.team,
          score: 0,
          seconds: 0,
          thirds: 0,
          top5: 0,
        });
      }
      const p = poulidorByTeam.get(key)!;
      if (rank === 2) {
        p.score += 3;
        p.seconds += 1;
      } else if (rank === 3) {
        p.score += 2;
        p.thirds += 1;
      } else {
        p.score += 1;
        p.top5 += 1;
      }
    });
  });
  const topPoulidor =
    Array.from(poulidorByTeam.values()).sort(
      (a, b) => b.score - a.score || b.seconds - a.seconds
    )[0] || null;

  // Slide 1: Cover
  const slide1: RecapSlide = {
    id: "season-cover",
    chapter: "01",
    shortTitle: "Portada",
    title: `Temporada ${selectedSeason} en Cifras`,
    subtitle: "Pulso oficial del pelotón Fantasy Ciclismo HLG hasta hoy",
    kind: "cover",
    theme: "yellow",
    footerTag: `Fantasy Ciclismo HLG · Recap ${selectedSeason}`,
    cover: {
      eyebrow: `Recap Oficial · Temporada ${selectedSeason}`,
      heroValue: formatPoints(totalLeaguePoints),
      heroLabel: "puntos repartidos entre los mánagers",
      leaderName: leader
        ? formatTeamWithOrder(leader.nombreEquipo || leader.jugador, leader.orden)
        : "Sin líder",
      leaderValue: leader ? formatPoints(leader.puntos, true) : "0 pts",
      progressPct,
      progressText: `${completedRaces} de ${totalCalendarRaces || completedRaces} carreras disputadas`,
      metrics: [
        {
          label: "Carreras cerradas",
          value: String(completedRaces),
          sublabel: totalCalendarRaces ? `${progressPct}% del calendario` : "Calendario activo",
          accent: "amber",
        },
        {
          label: "Mánagers",
          value: String(activeTeams.length),
          sublabel: `${totalLeagueWins} victorias de carrera`,
          accent: "sky",
        },
        {
          label: "Ciclistas puntuando",
          value: String(scoringCyclistsCount),
          sublabel: topFreeAgent ? `No draft: ${formatPoints(noDraftEntry?.puntos || 0, true)}` : "Pelotón activo",
          accent: "emerald",
        },
      ],
    },
  };

  // Slide 2: Podium & Yellow Jersey Battle
  const mapTeamRankItem = (t: PlayerScore, idx: number): RecapRankedItem => {
    const wins = resolveWinsCount(globalTeamWinsCount, t);
    const partials = resolveWinsCount(globalTeamPartialWinsCount?.totals, t);
    const gap = idx === 0 ? "Líder" : `-${formatPoints(leaderPoints - (t.puntos || 0))} pts`;
    return {
      rank: idx + 1,
      name: formatTeamWithOrder(t.nombreEquipo || t.jugador, t.orden),
      subtitle: `${wins} ${wins === 1 ? "victoria" : "victorias"} · ${partials} ${partials === 1 ? "parcial" : "parciales"}`,
      value: formatPoints(t.puntos, true),
      delta: gap,
      ratio: leaderPoints > 0 ? Math.round(((t.puntos || 0) / leaderPoints) * 100) : 0,
      isHighlighted: isTeamFav(t),
    };
  };

  const favIndex = activeTeams.findIndex((t) => isTeamFav(t));
  const slide2: RecapSlide = {
    id: "season-podium",
    chapter: "02",
    shortTitle: "Podio",
    title: "La Batalla por el Maillot Amarillo",
    subtitle:
      activeTeams.length >= 2
        ? `Diferencia en cabeza: ${formatPoints(
            (activeTeams[0].puntos || 0) - (activeTeams[1].puntos || 0),
            true
          )} entre 1º y 2º`
        : "Clasificación general de la liga",
    kind: "podium",
    theme: "carbon",
    footerTag: `Clasificación General · Temp. ${selectedSeason}`,
    podium: {
      topThree: activeTeams.slice(0, 3).map((t, i) => mapTeamRankItem(t, i)),
      rest: activeTeams.slice(3, 6).map((t, i) => mapTeamRankItem(t, i + 3)),
      footnote:
        favIndex >= 6
          ? `Tu equipo (${formatTeamWithOrder(
              activeTeams[favIndex].nombreEquipo,
              activeTeams[favIndex].orden
            )}) marcha ${favIndex + 1}º con ${formatPoints(activeTeams[favIndex].puntos, true)}.`
          : undefined,
    },
  };

  // Slide 3: MVP Cyclist
  const mvpLeader = topCyclists[0];
  const mvpPoints = mvpLeader?.points || 1;
  const mapCyclistRank = (c: CyclistAgg, idx: number): RecapRankedItem => {
    const ppd = c.days > 0 ? (c.points / c.days).toFixed(1) : null;
    return {
      rank: idx + 1,
      name: c.name,
      subtitle: `${c.teamName} · ${c.roundStr}`,
      value: formatPoints(c.points, true),
      delta: c.wins > 0 ? `${c.wins} ${c.wins === 1 ? "vic." : "vics."}` : undefined,
      meta: ppd ? `${ppd} pts/día` : `${c.racesCount} carreras`,
      ratio: Math.round((c.points / mvpPoints) * 100),
      isHighlighted: !c.isFreeAgent && Boolean(favNorm) && normalizeTeamIdentifier(c.manager) === favNorm,
    };
  };

  const slide3: RecapSlide = {
    id: "season-mvp",
    chapter: "03",
    shortTitle: "MVP",
    title: "El Rey del Pelotón",
    subtitle: "Ciclistas más determinantes de la temporada por puntos acumulados",
    kind: "mvp",
    theme: "pink",
    footerTag: `Top Ciclistas · Temp. ${selectedSeason}`,
    mvp: {
      featured: mvpLeader
        ? mapCyclistRank(mvpLeader, 0)
        : {
            rank: 1,
            name: "Sin datos todavía",
            subtitle: "Sube resultados para ver el MVP",
            value: "0 pts",
          },
      runnersUp: topCyclists.slice(1, 5).map((c, i) => mapCyclistRank(c, i + 1)),
      footnote: topFreeAgent
        ? `Mejor agente libre sin draftear: ${topFreeAgent.name} (${formatPoints(topFreeAgent.points, true)}).`
        : undefined,
    },
  };

  // Slide 4: Kings by Specialty
  const specialtiesItems: RecapSpecialtyItem[] = [
    {
      id: "spec-gv",
      title: "Grandes Vueltas",
      leader: gvLeader
        ? formatTeamWithOrder(gvLeader.team.nombreEquipo, gvLeader.team.orden)
        : "Pendiente",
      value: gvLeader ? formatPoints(gvLeader.gv, true) : "—",
      detail: gvLeader ? "Giro, Tour y Vuelta combinados" : "Aún sin puntos en Grandes Vueltas",
      icon: "jersey-yellow",
    },
    {
      id: "spec-classic",
      title: "Monumentos y Clásicas",
      leader: classicLeader
        ? formatTeamWithOrder(classicLeader.team.nombreEquipo, classicLeader.team.orden)
        : "Pendiente",
      value: classicLeader ? formatPoints(classicLeader.classic, true) : "—",
      detail: "Pruebas de un día (1.UWT, 1.Pro y Monumentos)",
      icon: "mountain",
    },
    {
      id: "spec-stage1w",
      title: "Vueltas de 1 Semana",
      leader: stage1wLeader
        ? formatTeamWithOrder(stage1wLeader.team.nombreEquipo, stage1wLeader.team.orden)
        : "Pendiente",
      value: stage1wLeader ? formatPoints(stage1wLeader.stage1w, true) : "—",
      detail: "Carreras por etapas 2.UWT / 2.Pro",
      icon: "jersey-green",
    },
    {
      id: "spec-wins",
      title: "Cazador de Victorias",
      leader: winsLeader
        ? formatTeamWithOrder(winsLeader.nombreEquipo, winsLeader.orden)
        : "Pendiente",
      value: winsLeader
        ? `${resolveWinsCount(globalTeamWinsCount, winsLeader)} victorias`
        : "—",
      detail: winsLeader
        ? `${resolveWinsCount(globalTeamPartialWinsCount?.totals, winsLeader)} triunfos parciales`
        : "Sin victorias registradas",
      icon: "flag",
    },
  ];

  const slide4: RecapSlide = {
    id: "season-specialties",
    chapter: "04",
    shortTitle: "Maillots",
    title: "Reyes por Especialidad",
    subtitle: "Quién domina cada terreno del calendario ciclista",
    kind: "specialties",
    theme: "emerald",
    footerTag: `Especialistas · Temp. ${selectedSeason}`,
    specialties: {
      items: specialtiesItems,
      footnote: "Cada maillot refleja el acumulado real de puntos o victorias en esa categoría.",
    },
  };

  // Slide 5: Surprises, Steals & Drama
  const surpriseItems: RecapSurpriseItem[] = [];

  if (bestDraftSteal) {
    const steal = bestDraftSteal as CyclistAgg & { vor: number; roundMedian: number };
    surpriseItems.push({
      id: "steal",
      kicker: "Robo del Draft (VOR)",
      title: steal.name,
      value: `+${formatPoints(steal.vor)} pts`,
      detail: `${steal.roundStr} · ${steal.teamName} (${formatPoints(steal.points, true)} vs mediana ${formatPoints(steal.roundMedian)})`,
      icon: "star",
      tone: "amber",
    });
  }

  if (biggestExplosion) {
    const exp = biggestExplosion as { team: PlayerScore; race: string; pts: number };
    surpriseItems.push({
      id: "explosion",
      kicker: "Mayor Explosión en Carrera",
      title: formatTeamWithOrder(exp.team.nombreEquipo, exp.team.orden),
      value: formatPoints(exp.pts, true),
      detail: `Cosecha récord en ${exp.race}`,
      icon: "lightning",
      tone: "sky",
    });
  }

  if (topFreeAgent) {
    surpriseItems.push({
      id: "free-agent",
      kicker: "Joya Agente Libre",
      title: topFreeAgent.name,
      value: formatPoints(topFreeAgent.points, true),
      detail: `Sin draftear · ${topFreeAgent.racesCount} carreras puntuando`,
      icon: "crown",
      tone: "emerald",
    });
  }

  if (topPoulidor) {
    surpriseItems.push({
      id: "poulidor",
      kicker: "Índice Poulidor (Casi-éxitos)",
      title: formatTeamWithOrder(topPoulidor.team.nombreEquipo, topPoulidor.team.orden),
      value: `${topPoulidor.score} pts`,
      detail: `${topPoulidor.seconds} segundos · ${topPoulidor.thirds} terceros · ${topPoulidor.top5} top-5`,
      icon: "lantern",
      tone: "rose",
    });
  }

  const slide5: RecapSlide = {
    id: "season-surprises",
    chapter: "05",
    shortTitle: "Sorpresas",
    title: "Robos, Explosiones y Dramas",
    subtitle: "Las historias que están marcando la diferencia en el vestuario",
    kind: "surprises",
    theme: "sky",
    footerTag: `Momentos Clave · Temp. ${selectedSeason}`,
    surprises: {
      items:
        surpriseItems.length > 0
          ? surpriseItems
          : [
              {
                id: "empty-surprise",
                kicker: "Temporada en preparación",
                title: "Aún sin hitos destacados",
                value: "—",
                detail: "Cuando se carguen resultados aparecerán robos, explosiones y rachas.",
                icon: "star",
                tone: "amber",
              },
            ],
    },
  };

  // Slide 6: Personalized Manager Spotlight OR Executive League Summary
  const resolvedManagerName =
    spotlightManager === "__league__"
      ? null
      : spotlightManager || favoriteTeamName || null;

  const targetTeam = resolvedManagerName
    ? activeTeams.find(
        (t) =>
          normalizeTeamIdentifier(t.nombreEquipo) ===
            normalizeTeamIdentifier(resolvedManagerName) ||
          normalizeTeamIdentifier(t.jugador) ===
            normalizeTeamIdentifier(resolvedManagerName)
      ) || null
    : null;

  let spotlightData: RecapSpotlightData;
  let slide6Title = `Veredicto Temporada ${selectedSeason}`;
  let slide6Subtitle = "Tarjeta resumen lista para compartir en el grupo de la liga";

  if (targetTeam) {
    const rankIdx = activeTeams.indexOf(targetTeam);
    const rank = rankIdx + 1;
    const wins = resolveWinsCount(globalTeamWinsCount, targetTeam);
    const partials = resolveWinsCount(globalTeamPartialWinsCount?.totals, targetTeam);
    const teamKey = targetTeam.nombreEquipo || targetTeam.jugador;
    const pillar = teamPillars.get(teamKey);
    const perRace = teamRaceScores.get(teamKey) || new Map<string, number>();

    let bestRace = "—";
    let bestRacePts = 0;
    perRace.forEach((pts, race) => {
      if (pts > bestRacePts) {
        bestRacePts = pts;
        bestRace = race;
      }
    });

    const teamCyclists = allCyclists.filter(
      (c) =>
        !c.isFreeAgent &&
        normalizeTeamIdentifier(c.manager) === normalizeTeamIdentifier(teamKey)
    );
    const starRider = teamCyclists[0];
    const teamTotal = targetTeam.puntos || 0;
    const starShare =
      starRider && teamTotal > 0 ? Math.round((starRider.points / teamTotal) * 100) : 0;

    // Determine authentic archetype from real data
    const gvPts = pillar?.gv || 0;
    const classicPts = pillar?.classic || 0;
    const stagePts = pillar?.stage1w || 0;
    let archetype = "Bloque Equilibrado";
    let archetypeNote = "Puntuación repartida en todo tipo de terreno";

    if (rank === 1) {
      archetype = "Patrón del Pelotón";
      archetypeNote = "Marca el ritmo de la clasificación general";
    } else if (gvPts > classicPts && gvPts > stagePts && gvPts >= teamTotal * 0.4) {
      archetype = "Escalador de 3 Semanas";
      archetypeNote = "Su fuerte llega en las Grandes Vueltas";
    } else if (classicPts > gvPts && classicPts > stagePts && classicPts >= teamTotal * 0.38) {
      archetype = "Clasicómano del Pavés";
      archetypeNote = "Especialista en pruebas de un día y Monumentos";
    } else if (starShare >= 32) {
      archetype = "Estrategia de Líder Único";
      archetypeNote = `${starRider?.name} concentra el ${starShare}% de sus puntos`;
    } else if (wins >= 2) {
      archetype = "Francotirador de Metas";
      archetypeNote = `Suma ${wins} triunfos de carrera en lo que va de año`;
    } else if (perRace.size >= Math.max(4, Math.round(completedRaces * 0.75))) {
      archetype = "Diésel Incansable";
      archetypeNote = `Puntúa en ${perRace.size} de ${completedRaces} carreras disputadas`;
    }

    const gapToLeader =
      rank === 1
        ? activeTeams[1]
          ? `+${formatPoints(teamTotal - (activeTeams[1].puntos || 0))} pts sobre el 2º`
          : "Líder en solitario"
        : `A ${formatPoints(leaderPoints - teamTotal)} pts del líder`;

    slide6Title = `Tarjeta de ${targetTeam.nombreEquipo}`;
    slide6Subtitle = `Radiografía personalizada de la Temporada ${selectedSeason}`;

    spotlightData = {
      subjectName: formatTeamWithOrder(targetTeam.nombreEquipo, targetTeam.orden),
      subjectSubtitle: `Mánager: ${targetTeam.jugador} · ${gapToLeader}`,
      archetype,
      archetypeNote,
      headlineMetric: {
        label: "Posición General",
        value: `${rank}º`,
        context: `${formatPoints(teamTotal, true)} · ${wins} ${wins === 1 ? "victoria" : "victorias"}`,
      },
      stats: [
        {
          label: "Puntos totales",
          value: formatPoints(teamTotal),
          sublabel: `${partials} parciales`,
          accent: "amber",
        },
        {
          label: "Carreras puntuando",
          value: `${perRace.size}/${completedRaces}`,
          sublabel: completedRaces > 0 ? `${Math.round((perRace.size / completedRaces) * 100)}% constancia` : "—",
          accent: "sky",
        },
        {
          label: "Ciclistas sumando",
          value: String(teamCyclists.filter((c) => c.points > 0).length),
          sublabel: starShare ? `Top-1: ${starShare}%` : "Plantilla activa",
          accent: "emerald",
        },
      ],
      highlights: [
        {
          label: "Ciclista Estrella",
          value: starRider ? starRider.name : "—",
          detail: starRider ? `${formatPoints(starRider.points, true)} · ${starRider.roundStr}` : undefined,
        },
        {
          label: "Mejor Carrera",
          value: bestRace,
          detail: bestRacePts > 0 ? formatPoints(bestRacePts, true) : undefined,
        },
      ],
    };
  } else {
    const gap12 =
      activeTeams.length >= 2
        ? (activeTeams[0].puntos || 0) - (activeTeams[1].puntos || 0)
        : 0;
    spotlightData = {
      subjectName: `Liga Fantasy HLG ${selectedSeason}`,
      subjectSubtitle: `${completedRaces} carreras oficiales · ${activeTeams.length} mánagers en liza`,
      archetype: gap12 <= 150 && activeTeams.length >= 2 ? "Liga al Rojo Vivo" : "Dominio en Cabeza",
      archetypeNote:
        activeTeams.length >= 2
          ? `Solo ${formatPoints(gap12, true)} separan al 1º del 2º`
          : "Resumen general de la temporada",
      headlineMetric: {
        label: "Maillot Amarillo",
        value: leader ? formatPoints(leader.puntos, true) : "0 pts",
        context: leader
          ? formatTeamWithOrder(leader.nombreEquipo, leader.orden)
          : "Sin líder",
      },
      stats: [
        {
          label: "MVP Ciclista",
          value: mvpLeader ? formatPoints(mvpLeader.points, true) : "—",
          sublabel: mvpLeader?.name || "—",
          accent: "pink",
        },
        {
          label: "Robo del Draft",
          value: bestDraftSteal
            ? `+${formatPoints((bestDraftSteal as CyclistAgg & { vor: number }).vor)}`
            : "—",
          sublabel: bestDraftSteal
            ? (bestDraftSteal as CyclistAgg).name
            : "Sin datos",
          accent: "amber",
        },
        {
          label: "Récord en 1 Carrera",
          value: biggestExplosion
            ? formatPoints((biggestExplosion as { pts: number }).pts, true)
            : "—",
          sublabel: biggestExplosion
            ? (biggestExplosion as { team: PlayerScore }).team.nombreEquipo
            : "—",
          accent: "sky",
        },
      ],
      highlights: [
        {
          label: "Podio Actual",
          value: activeTeams
            .slice(0, 3)
            .map((t, i) => `${i + 1}º ${t.nombreEquipo}`)
            .join(" · ") || "—",
        },
        {
          label: "Joya sin Draftear",
          value: topFreeAgent ? topFreeAgent.name : "—",
          detail: topFreeAgent ? formatPoints(topFreeAgent.points, true) : undefined,
        },
      ],
    };
  }

  const slide6: RecapSlide = {
    id: "season-spotlight",
    chapter: "06",
    shortTitle: targetTeam ? "Mi Tarjeta" : "Resumen",
    title: slide6Title,
    subtitle: slide6Subtitle,
    kind: "spotlight",
    theme: "crimson",
    footerTag: `Fantasy Ciclismo HLG · ${selectedSeason}`,
    spotlight: spotlightData,
  };

  const slides = [slide1, slide2, slide3, slide4, slide5, slide6];

  // Build crisp WhatsApp shareable summary text
  const waLines: string[] = [
    `🚴‍♂️ *RECAP TEMPORADA ${selectedSeason} — FANTASY CICLISMO HLG*`,
    `🏁 ${completedRaces}${totalCalendarRaces ? `/${totalCalendarRaces}` : ""} carreras disputadas · ${formatPoints(totalLeaguePoints, true)} repartidos`,
    "",
    `🏆 *PODIO GENERAL*`,
    ...activeTeams.slice(0, 3).map((t, i) => {
      const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉";
      return `${medal} ${formatTeamWithOrder(t.nombreEquipo, t.orden)} — *${formatPoints(t.puntos, true)}*`;
    }),
  ];

  if (mvpLeader) {
    waLines.push(
      "",
      `⭐ *MVP DEL PELOTÓN*: ${mvpLeader.name} (*${formatPoints(mvpLeader.points, true)}* · ${mvpLeader.teamName})`
    );
  }
  if (bestDraftSteal) {
    const steal = bestDraftSteal as CyclistAgg & { vor: number };
    waLines.push(
      `🎯 *ROBO DEL DRAFT*: ${steal.name} (${steal.roundStr}, +${formatPoints(steal.vor)} pts sobre mediana · ${steal.teamName})`
    );
  }
  if (biggestExplosion) {
    const exp = biggestExplosion as { team: PlayerScore; race: string; pts: number };
    waLines.push(
      `⚡ *MAYOR EXPLOSIÓN*: ${exp.team.nombreEquipo} con *${formatPoints(exp.pts, true)}* en ${exp.race}`
    );
  }
  if (topFreeAgent) {
    waLines.push(
      `🆓 *MEJOR AGENTE LIBRE*: ${topFreeAgent.name} (*${formatPoints(topFreeAgent.points, true)}*)`
    );
  }

  return {
    mode: "season",
    title: `Recap Temporada ${selectedSeason}`,
    contextLabel: `${completedRaces} carreras disputadas · ${activeTeams.length} mánagers`,
    fileSlug: `recap-temporada-${selectedSeason}`,
    slides,
    whatsappText: waLines.join("\n"),
    availableManagers: activeTeams.map((t) => t.nombreEquipo || t.jugador),
    activeManager: targetTeam ? targetTeam.nombreEquipo || targetTeam.jugador : null,
  };
}

export interface BuildRaceRecapInput {
  selectedRace: string;
  selectedSeason: string;
  raceCategory?: string;
  isFinished: boolean;
  totalPointsAwarded: number;
  totalTeams: number;
  avgPointsPerTeam: number;
  leadMargin: number;
  rankedTeams: any[];
  topCyclists: any[];
  retiredCyclists: any[];
  sortedRetiredTeams: Array<{ team: string; count: number }>;
  stageWinnerSummary: Array<{
    colName: string;
    maxPoints: number;
    winnerTeam: string;
    topCyclistName: string;
    topCyclistPoints: number;
  }>;
  teamsWithMaxStreak: any[];
  maxStreakVal: number;
  lateDraftHighScores: any[];
  earlyDraftLowScores: any[];
  getTeamLabel: (t: any) => string;
  favoriteTeamName?: string | null;
}

export function buildRaceRecapDeck(input: BuildRaceRecapInput): RecapDeckPayload {
  const {
    selectedRace,
    selectedSeason,
    raceCategory,
    isFinished,
    totalPointsAwarded,
    totalTeams,
    avgPointsPerTeam,
    leadMargin,
    rankedTeams,
    topCyclists,
    retiredCyclists,
    sortedRetiredTeams,
    stageWinnerSummary,
    teamsWithMaxStreak,
    maxStreakVal,
    lateDraftHighScores,
    earlyDraftLowScores,
    getTeamLabel,
    favoriteTeamName,
  } = input;

  const favNorm = normalizeTeamIdentifier(favoriteTeamName);
  const isFavRaceTeam = (t: any) => {
    if (!t || !favNorm) return false;
    return (
      normalizeTeamIdentifier(t.nombreEquipo) === favNorm ||
      normalizeTeamIdentifier(t.jugador) === favNorm
    );
  };

  const validTeams = (rankedTeams || []).filter(
    (t) => !isNoDraftTeam(t.nombreEquipo) && !isNoDraftTeam(t.jugador)
  );
  const winner = validTeams[0];
  const winnerPoints = winner?.totalPoints || 0;

  const validTopCyclists = (topCyclists || []).filter(
    (c) => !isIgnoredCyclistName(c.nombre || c.ciclista)
  );
  const mvp = validTopCyclists[0];
  const mvpPts = mvp?.puntos || 1;

  // Slide 1: Cover
  const slide1: RecapSlide = {
    id: "race-cover",
    chapter: "01",
    shortTitle: "Portada",
    title: selectedRace,
    subtitle: `${raceCategory ? `${raceCategory} · ` : ""}${
      isFinished ? "Carrera finalizada" : "Carrera en curso"
    } · Temporada ${selectedSeason}`,
    kind: "cover",
    theme: "yellow",
    footerTag: `Recap Carrera · ${selectedRace}`,
    cover: {
      eyebrow: `Recap Oficial · ${raceCategory || `Temporada ${selectedSeason}`}`,
      heroValue: formatPoints(totalPointsAwarded),
      heroLabel: "puntos totales repartidos en esta prueba",
      leaderName: winner ? getTeamLabel(winner) : "Sin ganador",
      leaderValue: winner ? formatPoints(winner.totalPoints, true) : "0 pts",
      metrics: [
        {
          label: "Mánagers",
          value: String(totalTeams),
          sublabel: `Media: ${formatPoints(avgPointsPerTeam, true)}`,
          accent: "sky",
        },
        {
          label: "Margen 1º vs 2º",
          value: `+${formatPoints(leadMargin)}`,
          sublabel: leadMargin <= 20 ? "Final de foto-finish" : "Ventaja del vencedor",
          accent: "amber",
        },
        {
          label: "Abandonos",
          value: String(retiredCyclists?.length || 0),
          sublabel: sortedRetiredTeams[0]
            ? `Más afectado: ${sortedRetiredTeams[0].team}`
            : "Sin bajas destacadas",
          accent: "rose",
        },
      ],
    },
  };

  // Slide 2: Race Podium
  const mapRaceTeam = (t: any, idx: number): RecapRankedItem => ({
    rank: idx + 1,
    name: getTeamLabel(t),
    subtitle: `${t.uniqueCyclistsCount || 0} ciclistas puntuando${
      t.partialWins ? ` · ${t.partialWins} parciales` : ""
    }`,
    value: formatPoints(t.totalPoints, true),
    delta:
      idx === 0
        ? isFinished
          ? "Campeón"
          : "Líder"
        : `-${formatPoints(winnerPoints - (t.totalPoints || 0))} pts`,
    ratio: winnerPoints > 0 ? Math.round(((t.totalPoints || 0) / winnerPoints) * 100) : 0,
    isHighlighted: isFavRaceTeam(t),
  });

  const favIdx = validTeams.findIndex((t) => isFavRaceTeam(t));
  const slide2: RecapSlide = {
    id: "race-podium",
    chapter: "02",
    shortTitle: "Podio",
    title: isFinished ? "Podio de Mánagers" : "Cabeza de Carrera",
    subtitle:
      validTeams.length >= 2
        ? `${getTeamLabel(winner)} aventaja en ${formatPoints(leadMargin, true)} al segundo clasificado`
        : "Clasificación de la prueba",
    kind: "podium",
    theme: "carbon",
    footerTag: `Podio · ${selectedRace}`,
    podium: {
      topThree: validTeams.slice(0, 3).map((t, i) => mapRaceTeam(t, i)),
      rest: validTeams.slice(3, 6).map((t, i) => mapRaceTeam(t, i + 3)),
      footnote:
        favIdx >= 6
          ? `Tu equipo (${getTeamLabel(validTeams[favIdx])}) terminó ${favIdx + 1}º con ${formatPoints(validTeams[favIdx].totalPoints, true)}.`
          : undefined,
    },
  };

  // Slide 3: Race MVP Cyclists
  const mapRaceCyclist = (c: any, idx: number): RecapRankedItem => {
    const teamStr = c.equipo || c.jugador || "Libre";
    const roundStr = c.ronda ? `R${c.ronda}` : "Libre";
    return {
      rank: idx + 1,
      name: c.nombre || c.ciclista || "Ciclista",
      subtitle: `${teamStr} · ${roundStr}`,
      value: formatPoints(c.puntos, true),
      ratio: Math.round(((c.puntos || 0) / mvpPts) * 100),
      isHighlighted: Boolean(favNorm) && normalizeTeamIdentifier(teamStr) === favNorm,
    };
  };

  const slide3: RecapSlide = {
    id: "race-mvp",
    chapter: "03",
    shortTitle: "MVP",
    title: "Estrellas sobre el Asfalto",
    subtitle: "Ciclistas con mayor cosecha de puntos en la prueba",
    kind: "mvp",
    theme: "pink",
    footerTag: `MVP · ${selectedRace}`,
    mvp: {
      featured: mvp
        ? mapRaceCyclist(mvp, 0)
        : {
            rank: 1,
            name: "Sin datos",
            subtitle: "Sin puntos registrados",
            value: "0 pts",
          },
      runnersUp: validTopCyclists.slice(1, 5).map((c, i) => mapRaceCyclist(c, i + 1)),
    },
  };

  // Slide 4: Dominant Stages / Key Days
  const stageWinsByTeam = new Map<string, number>();
  (stageWinnerSummary || []).forEach((s) => {
    stageWinsByTeam.set(s.winnerTeam, (stageWinsByTeam.get(s.winnerTeam) || 0) + 1);
  });
  const topStageDominator = Array.from(stageWinsByTeam.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0];

  const topStageHighlights = [...(stageWinnerSummary || [])]
    .sort((a, b) => b.maxPoints - a.maxPoints)
    .slice(0, 6);

  const slide4: RecapSlide = {
    id: "race-stages",
    chapter: "04",
    shortTitle: "Jornadas",
    title:
      (stageWinnerSummary?.length || 0) > 1
        ? "Jornadas Decisivas"
        : "Desglose de la Victoria",
    subtitle:
      (stageWinnerSummary?.length || 0) > 1
        ? "Las etapas y clasificaciones que más puntos movieron en la general"
        : "Cómo se construyó el resultado en esta clásica de un día",
    kind: "race-stages",
    theme: "emerald",
    footerTag: `Jornadas · ${selectedRace}`,
    raceStages: {
      modeLabel:
        (stageWinnerSummary?.length || 0) > 1
          ? `${stageWinnerSummary.length} clasificaciones con puntos`
          : "Prueba de un día",
      items: topStageHighlights.map((s) => ({
        stage: s.colName,
        winner: s.winnerTeam,
        points: formatPoints(s.maxPoints, true),
        topCyclist: s.topCyclistName || undefined,
      })),
      dominantTeam: topStageDominator
        ? {
            name: topStageDominator[0],
            wins: topStageDominator[1],
            detail: `Ganó ${topStageDominator[1]} de ${stageWinnerSummary.length} parciales`,
          }
        : undefined,
    },
  };

  // Slide 5: Steals, Flops, Streaks & Drama
  const bestSteal = (lateDraftHighScores || []).find(
    (c) => (c.puntos || 0) > 0 && !isIgnoredCyclistName(c.nombre || c.ciclista)
  );
  const biggestFlop = (earlyDraftLowScores || []).find(
    (c) => !isIgnoredCyclistName(c.nombre || c.ciclista)
  );
  const raceSurprises: RecapSurpriseItem[] = [];

  if (bestSteal) {
    raceSurprises.push({
      id: "race-steal",
      kicker: "Chollo de la Carrera (R6+)",
      title: bestSteal.nombre || bestSteal.ciclista,
      value: formatPoints(bestSteal.puntos, true),
      detail: `Ronda ${bestSteal.ronda} · ${bestSteal.equipo || bestSteal.jugador}`,
      icon: "star",
      tone: "amber",
    });
  }
  if (maxStreakVal > 1 && teamsWithMaxStreak.length > 0) {
    raceSurprises.push({
      id: "race-streak",
      kicker: "Mejor Racha de Etapas",
      title: teamsWithMaxStreak.map((t) => getTeamLabel(t)).slice(0, 2).join(", "),
      value: `${maxStreakVal} seguidas`,
      detail: "Etapas consecutivas sumando puntos",
      icon: "lightning",
      tone: "sky",
    });
  }
  if (sortedRetiredTeams.length > 0) {
    raceSurprises.push({
      id: "race-dnf",
      kicker: "Mala Suerte (Abandonos)",
      title: sortedRetiredTeams[0].team,
      value: `${sortedRetiredTeams[0].count} ${sortedRetiredTeams[0].count === 1 ? "baja" : "bajas"}`,
      detail: `${retiredCyclists.length} abandonos totales en la carrera`,
      icon: "lantern",
      tone: "rose",
    });
  }
  if (biggestFlop) {
    raceSurprises.push({
      id: "race-flop",
      kicker: "Ronda Alta más Discreta (R1–R3)",
      title: biggestFlop.nombre || biggestFlop.ciclista,
      value: formatPoints(biggestFlop.puntos, true),
      detail: `Ronda ${biggestFlop.ronda} · ${biggestFlop.equipo || biggestFlop.jugador}`,
      icon: "flag",
      tone: "emerald",
    });
  }

  const slide5: RecapSlide = {
    id: "race-surprises",
    chapter: "05",
    shortTitle: "Historias",
    title: "Chollos, Rachas y Drama",
    subtitle: "Lo mejor y lo más duro que dejó la carretera",
    kind: "surprises",
    theme: "sky",
    footerTag: `Historias · ${selectedRace}`,
    surprises: {
      items:
        raceSurprises.length > 0
          ? raceSurprises
          : [
              {
                id: "race-clean",
                kicker: "Sin sobresaltos",
                title: "Carrera muy estable",
                value: "—",
                detail: "No se registraron abandonos ni sorpresas extremas en esta edición.",
                icon: "star",
                tone: "amber",
              },
            ],
    },
  };

  // Slide 6: Final Verdict Card
  const slide6: RecapSlide = {
    id: "race-verdict",
    chapter: "06",
    shortTitle: "Veredicto",
    title: `Resumen Final · ${selectedRace}`,
    subtitle: "Tarjeta oficial lista para compartir en el grupo de WhatsApp",
    kind: "spotlight",
    theme: "crimson",
    footerTag: `Fantasy Ciclismo HLG · ${selectedSeason}`,
    spotlight: {
      subjectName: selectedRace,
      subjectSubtitle: `${raceCategory ? `${raceCategory} · ` : ""}${
        isFinished ? "Resultado definitivo" : "Balance parcial en curso"
      }`,
      archetype:
        leadMargin <= 15
          ? "Victoria al Sprint"
          : leadMargin >= 100
          ? "Exhibición en Solitario"
          : "Triunfo Trabajado",
      archetypeNote: winner
        ? `${getTeamLabel(winner)} ganó con +${formatPoints(leadMargin, true)} de margen`
        : "Sin vencedor confirmado",
      headlineMetric: {
        label: isFinished ? "Vencedor" : "Líder Actual",
        value: winner ? formatPoints(winner.totalPoints, true) : "0 pts",
        context: winner ? getTeamLabel(winner) : "—",
      },
      stats: [
        {
          label: "MVP Ciclista",
          value: mvp ? formatPoints(mvp.puntos, true) : "—",
          sublabel: mvp ? mvp.nombre || mvp.ciclista : "—",
          accent: "pink",
        },
        {
          label: "Chollo R6+",
          value: bestSteal ? formatPoints(bestSteal.puntos, true) : "—",
          sublabel: bestSteal ? bestSteal.nombre || bestSteal.ciclista : "Sin destacar",
          accent: "amber",
        },
        {
          label: "Abandonos",
          value: String(retiredCyclists?.length || 0),
          sublabel: `Media: ${formatPoints(avgPointsPerTeam)} pts`,
          accent: "rose",
        },
      ],
      highlights: [
        {
          label: "Podio de la Prueba",
          value: validTeams
            .slice(0, 3)
            .map((t, i) => `${i + 1}º ${t.nombreEquipo || t.jugador}`)
            .join(" · ") || "—",
        },
        {
          label: "Más Parciales Ganados",
          value: topStageDominator ? topStageDominator[0] : "—",
          detail: topStageDominator ? `${topStageDominator[1]} jornadas` : undefined,
        },
      ],
    },
  };

  const safeSlug = selectedRace
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const waLines: string[] = [
    `🏁 *RECAP ${selectedRace.toUpperCase()} (${selectedSeason})*`,
    `${isFinished ? "✅ Carrera finalizada" : "⏱️ En curso"} · ${formatPoints(totalPointsAwarded, true)} repartidos`,
    "",
    `🏆 *PODIO*`,
    ...validTeams.slice(0, 3).map((t, i) => {
      const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉";
      return `${medal} ${getTeamLabel(t)} — *${formatPoints(t.totalPoints, true)}*`;
    }),
  ];

  if (mvp) {
    waLines.push(
      "",
      `⭐ *MVP*: ${mvp.nombre || mvp.ciclista} (*${formatPoints(mvp.puntos, true)}* · ${mvp.equipo || mvp.jugador || "Libre"})`
    );
  }
  if (bestSteal) {
    waLines.push(
      `🎯 *CHOLLO R6+*: ${bestSteal.nombre || bestSteal.ciclista} (*${formatPoints(bestSteal.puntos, true)}* · R${bestSteal.ronda})`
    );
  }
  if (sortedRetiredTeams.length > 0) {
    waLines.push(
      `🚑 *MÁS BAJAS*: ${sortedRetiredTeams[0].team} (${sortedRetiredTeams[0].count} abandonos)`
    );
  }

  return {
    mode: "race",
    title: `Recap · ${selectedRace}`,
    contextLabel: `${raceCategory ? `${raceCategory} · ` : ""}${isFinished ? "Finalizada" : "En curso"}`,
    fileSlug: `recap-${safeSlug || "carrera"}`,
    slides: [slide1, slide2, slide3, slide4, slide5, slide6],
    whatsappText: waLines.join("\n"),
  };
}

export function findRaceCategoryFromCalendar(
  selectedRace: string,
  raceCategoryByName: Record<string, string>,
  carrerasData?: Array<Record<string, any>> | null
): string {
  if (raceCategoryByName?.[selectedRace]) return raceCategoryByName[selectedRace];
  const match = (carrerasData || []).find((r) =>
    isSameRace(String(r.Carrera || r.Prueba || ""), selectedRace)
  );
  return String(match?.Categoría || match?.Categoria || "").trim();
}
