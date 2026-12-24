import { useMemo } from "react";
import { AppState, CyclistMetadata, PlayerScore } from "../../../../lib/types";
import { getVal, parseSafeDateStr } from "../../../../lib/data-processing";
import { isGrandTour, isIgnoredCyclistName, isMonument } from "../../../../lib/cyclingDomain";
import { isNonDraftTeam } from "../../../../lib/hooks/useHallOfFame";

export type RadarSpecialtyKey =
  | "grandesVueltas"
  | "monumentos"
  | "clasicas"
  | "vueltas";

export const RADAR_SPECIALTY_LABELS: Record<RadarSpecialtyKey, string> = {
  grandesVueltas: "Grandes Vueltas",
  monumentos: "Monumentos",
  clasicas: "Clásicas 1.x",
  vueltas: "Vueltas 1 Sem.",
};

export const SPANISH_MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export interface FreeAgentDetailItem {
  carrera: string;
  month: number | null; // 0..11
  category: string;
  specialty: RadarSpecialtyKey;
  puntos: number;
  isWin: boolean;
  dias: number;
}

export interface FreeAgentRow {
  name: string;
  pais: string;
  equipoBreve: string;
  age: number | null;
  isU23: boolean;
  isU25: boolean;
  totalPoints: number;
  victorias: number;
  carrerasCount: number;
  dias: number;
  ppc: number;
  ppd: number;
  topRaceName: string;
  topRacePoints: number;
  pointsByMonth: Record<number, number>;
  pointsBySpecialty: Record<RadarSpecialtyKey, number>;
  details: FreeAgentDetailItem[];
}

export interface MonthlyFreeAgentLeader {
  month: number;
  monthLabel: string;
  leaderName: string;
  leaderPoints: number;
  leaderAge: number | null;
  leaderTeam: string;
  totalMonthPoints: number;
  scoringCount: number;
}

export interface SpecialtyFreeAgentSummary {
  specialty: RadarSpecialtyKey;
  label: string;
  totalPoints: number;
  topCyclists: Array<{
    name: string;
    points: number;
    age: number | null;
    equipoBreve: string;
  }>;
}

export interface VirtualNoDraftTeamSummary {
  rosterSize: number;
  virtualPoints: number;
  virtualRank: number;
  totalTeams: number;
  gapToLeader: number;
  topRiders: Array<{ name: string; points: number; age: number | null }>;
}

export interface WhatIfDraftPick {
  pickNumber: number;
  round: string;
  roundNum: number;
  jugador: string;
  teamName: string;
  ciclista: string;
  points: number;
  pais: string;
  equipoBreve: string;
  age: number | null;
}

export interface WhatIfTeamInfo {
  jugador: string;
  nombreEquipo: string;
  order: string;
  realPoints: number;
  realRank: number;
  picks: WhatIfDraftPick[];
}

export interface WhatIfCandidate {
  name: string;
  points: number;
  isFreeAgent: boolean;
  draftedByJugador: string | null;
  draftedByTeam: string | null;
  draftedAtPick: number | null;
  draftedAtRound: string | null;
  pais: string;
  equipoBreve: string;
  age: number | null;
}

export interface WhatIfSwap {
  pickNumber: number;
  round: string;
  originalCyclist: string;
  originalPoints: number;
  replacementCyclist: string;
  replacementPoints: number;
  isFreeAgent: boolean;
  stolenFromJugador: string | null;
  stolenFromTeam: string | null;
}

export interface WhatIfSimulatedTeamRow {
  jugador: string;
  nombreEquipo: string;
  order: string;
  realPoints: number;
  simPoints: number;
  pointsDiff: number;
  realRank: number;
  simRank: number;
  rankDiff: number; // positive = climbs up
  gapToLeader: number;
  isSelectedTeam: boolean;
  isAffectedRival: boolean;
  stolenCyclists: string[];
}

export type WhatIfMode = "isolated" | "steal";

function parseSeasonYear(selectedSeason?: string): number {
  const m = String(selectedSeason || "").match(/\d{4}/);
  return m ? parseInt(m[0], 10) : new Date().getFullYear();
}

function resolveAge(
  rawEdad: unknown,
  rawNacido: unknown,
  seasonYear: number
): number | null {
  if (rawEdad !== undefined && rawEdad !== null && String(rawEdad).trim() !== "") {
    const parsed = parseInt(String(rawEdad).replace(/\D/g, ""), 10);
    if (Number.isFinite(parsed) && parsed >= 16 && parsed <= 60) {
      return parsed;
    }
  }
  if (rawNacido !== undefined && rawNacido !== null && String(rawNacido).trim() !== "") {
    const str = String(rawNacido).trim();
    const yearMatch = str.match(/(19\d{2}|20\d{2})/);
    if (yearMatch) {
      const birthYear = parseInt(yearMatch[1], 10);
      const computed = seasonYear - birthYear;
      if (computed >= 16 && computed <= 60) return computed;
    }
  }
  return null;
}

function classifySpecialty(
  raceName: string,
  category: string,
  tipoResultado?: string
): RadarSpecialtyKey {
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

  const t = (tipoResultado || "").toLowerCase();
  if (t.includes("etapa") || t.includes("general") || t.includes("montaña") || t.includes("joven")) {
    return "vueltas";
  }
  return "clasicas";
}

export function computeWhatIfSimulation(
  teams: WhatIfTeamInfo[],
  selectedJugador: string,
  swaps: WhatIfSwap[],
  mode: WhatIfMode
): WhatIfSimulatedTeamRow[] {
  if (!teams.length) return [];

  const pointsDeltaByJugador = new Map<string, number>();
  const stolenCyclistsByJugador = new Map<string, string[]>();

  swaps.forEach((swap) => {
    const diff = swap.replacementPoints - swap.originalPoints;
    pointsDeltaByJugador.set(
      selectedJugador,
      (pointsDeltaByJugador.get(selectedJugador) || 0) + diff
    );

    if (
      mode === "steal" &&
      swap.stolenFromJugador &&
      swap.stolenFromJugador !== selectedJugador
    ) {
      pointsDeltaByJugador.set(
        swap.stolenFromJugador,
        (pointsDeltaByJugador.get(swap.stolenFromJugador) || 0) - swap.replacementPoints
      );
      const list = stolenCyclistsByJugador.get(swap.stolenFromJugador) || [];
      list.push(swap.replacementCyclist);
      stolenCyclistsByJugador.set(swap.stolenFromJugador, list);
    }
  });

  const simList = teams.map((team) => {
    const delta = pointsDeltaByJugador.get(team.jugador) || 0;
    const simPoints = Math.max(0, team.realPoints + delta);
    const stolenCyclists = stolenCyclistsByJugador.get(team.jugador) || [];
    return {
      jugador: team.jugador,
      nombreEquipo: team.nombreEquipo,
      order: team.order,
      realPoints: team.realPoints,
      simPoints,
      pointsDiff: simPoints - team.realPoints,
      realRank: team.realRank,
      simRank: team.realRank,
      rankDiff: 0,
      gapToLeader: 0,
      isSelectedTeam: team.jugador === selectedJugador,
      isAffectedRival: stolenCyclists.length > 0,
      stolenCyclists,
    };
  });

  simList.sort(
    (a, b) =>
      b.simPoints - a.simPoints ||
      a.realRank - b.realRank ||
      a.nombreEquipo.localeCompare(b.nombreEquipo)
  );

  const leaderPts = simList[0]?.simPoints ?? 0;

  return simList.map((row, idx) => {
    const simRank = idx + 1;
    return {
      ...row,
      simRank,
      rankDiff: row.realRank - simRank,
      gapToLeader: row.simPoints - leaderPts,
    };
  });
}

export function useFreeAgentsAndWhatIfData({
  files,
  leaderboard,
  cyclistMetadata,
  playerTeamMap,
  playerOrderMap,
  raceCategoryByName,
  selectedSeason,
}: {
  files: AppState;
  leaderboard: PlayerScore[];
  cyclistMetadata: Record<string, CyclistMetadata>;
  playerTeamMap: Record<string, string>;
  playerOrderMap: Record<string, string>;
  raceCategoryByName: Record<string, string>;
  selectedSeason?: string;
}) {
  return useMemo(() => {
    const seasonYear = parseSeasonYear(selectedSeason);

    // 1. Build birth year / age fallback map from resultados + elecciones
    const ageByCyclist = new Map<string, number>();

    Object.entries(cyclistMetadata || {}).forEach(([name, meta]) => {
      if (isIgnoredCyclistName(name)) return;
      const a = resolveAge(meta?.edad, meta?.nacido, seasonYear);
      if (a !== null) ageByCyclist.set(name, a);
    });

    files?.elecciones?.data?.forEach((row) => {
      const name = String(getVal(row, "Ciclista") || "").trim();
      if (!name || isIgnoredCyclistName(name) || ageByCyclist.has(name)) return;
      const a = resolveAge(getVal(row, "Edad"), getVal(row, "Nacido"), seasonYear);
      if (a !== null) ageByCyclist.set(name, a);
    });

    files?.resultados?.data?.forEach((row) => {
      const name = String(getVal(row, "Ciclista") || "").trim();
      if (!name || isIgnoredCyclistName(name) || ageByCyclist.has(name)) return;
      const a = resolveAge(getVal(row, "Edad"), getVal(row, "Nacido"), seasonYear);
      if (a !== null) ageByCyclist.set(name, a);
    });

    // 2. Build race info map (month, category, days)
    const raceInfoMap = new Map<
      string,
      { month: number | null; category: string; dias: number }
    >();

    files?.carreras?.data?.forEach((r) => {
      const carreraName = String(getVal(r, "Carrera") || "").trim();
      if (!carreraName) return;
      const fecha = String(getVal(r, "Fecha") || "").trim();
      let month: number | null = null;
      if (fecha) {
        const parsedStr = parseSafeDateStr(fecha);
        const parts = parsedStr.split(/[-/]/);
        if (parts.length >= 2) {
          const m = parseInt(parts[1], 10) - 1;
          if (m >= 0 && m <= 11) month = m;
        }
      }
      const category =
        String(getVal(r, "Categoría") || getVal(r, "Categoria") || "").trim() ||
        raceCategoryByName[carreraName] ||
        "";
      const diasRaw = parseInt(String(getVal(r, "Días") || getVal(r, "Dias") || ""), 10);
      const dias = Number.isFinite(diasRaw) && diasRaw > 0 ? diasRaw : 1;
      raceInfoMap.set(carreraName, { month, category, dias });
    });

    // 3. Collect all real draft picks
    const allPicks: WhatIfDraftPick[] = [];
    const draftedByCyclist = new Map<string, WhatIfDraftPick>();
    let pickCounter = 1;

    files?.elecciones?.data?.forEach((row) => {
      const ciclista = String(getVal(row, "Ciclista") || "").trim();
      const jugador = String(getVal(row, "Jugador") || getVal(row, "Nombre_TG") || "").trim();
      const round = String(getVal(row, "Ronda") || "").trim() || "1";
      const roundNum = parseInt(round.replace(/\D/g, ""), 10) || 99;
      const pickNumStr = getVal(row, "Elección#") || getVal(row, "Elección") || getVal(row, "Pick");
      let pickNum = parseInt(String(pickNumStr ?? ""), 10);
      if (isNaN(pickNum)) pickNum = pickCounter;

      if (isIgnoredCyclistName(ciclista)) return;

      if (ciclista && jugador && !isNonDraftTeam(jugador)) {
        const meta = cyclistMetadata[ciclista];
        const teamName = playerTeamMap[jugador] || jugador;
        const pickObj: WhatIfDraftPick = {
          pickNumber: pickNum,
          round,
          roundNum,
          jugador,
          teamName,
          ciclista,
          points: meta?.puntosTotales || 0,
          pais: meta?.pais || "",
          equipoBreve: meta?.equipoBreve || "",
          age: ageByCyclist.get(ciclista) ?? null,
        };
        allPicks.push(pickObj);
        if (!draftedByCyclist.has(ciclista)) {
          draftedByCyclist.set(ciclista, pickObj);
        }
        pickCounter++;
      } else if (ciclista) {
        pickCounter++;
      }
    });

    allPicks.sort((a, b) => a.pickNumber - b.pickNumber);

    // 4. Build real teams list from leaderboard (canonical total points) + picks
    const picksByJugador = new Map<string, WhatIfDraftPick[]>();
    allPicks.forEach((p) => {
      const list = picksByJugador.get(p.jugador) || [];
      list.push(p);
      picksByJugador.set(p.jugador, list);
    });

    const realLeaderboardTeams = (leaderboard || []).filter(
      (p) => !isNonDraftTeam(p.jugador) && !isNonDraftTeam(p.nombreEquipo)
    );

    const teamsMap = new Map<string, WhatIfTeamInfo>();

    realLeaderboardTeams.forEach((p) => {
      const picks = picksByJugador.get(p.jugador) || [];
      teamsMap.set(p.jugador, {
        jugador: p.jugador,
        nombreEquipo: p.nombreEquipo || playerTeamMap[p.jugador] || p.jugador,
        order: p.orden || playerOrderMap[p.jugador] || "?",
        realPoints: p.puntos || 0,
        realRank: 0,
        picks,
      });
    });

    // Include any team that drafted but hasn't scored yet
    picksByJugador.forEach((picks, jugador) => {
      if (!teamsMap.has(jugador)) {
        const pts = picks.reduce((sum, p) => sum + p.points, 0);
        teamsMap.set(jugador, {
          jugador,
          nombreEquipo: playerTeamMap[jugador] || jugador,
          order: playerOrderMap[jugador] || "?",
          realPoints: pts,
          realRank: 0,
          picks,
        });
      }
    });

    const teams: WhatIfTeamInfo[] = Array.from(teamsMap.values())
      .sort((a, b) => b.realPoints - a.realPoints || a.nombreEquipo.localeCompare(b.nombreEquipo))
      .map((t, idx) => ({ ...t, realRank: idx + 1 }));

    // 5. Build Free Agents ("No draft") rich dataset
    const noDraftEntry = (leaderboard || []).find(
      (p) => isNonDraftTeam(p.jugador) || isNonDraftTeam(p.nombreEquipo)
    );

    const freeAgentAcc = new Map<
      string,
      {
        totalPoints: number;
        victorias: number;
        carrerasSet: Set<string>;
        racePointsMap: Map<string, number>;
        raceDaysCounted: Set<string>;
        dias: number;
        pointsByMonth: Record<number, number>;
        pointsBySpecialty: Record<RadarSpecialtyKey, number>;
        details: FreeAgentDetailItem[];
      }
    >();

    const VALID_WIN_TYPES = new Set([
      "Etapa",
      "Etapa (Crono equipos)",
      "Clasificación final",
      "Clasificación final (Crono equipos)",
      "Clásica",
    ]);

    const ensureFreeAgent = (name: string) => {
      let acc = freeAgentAcc.get(name);
      if (!acc) {
        acc = {
          totalPoints: 0,
          victorias: 0,
          carrerasSet: new Set<string>(),
          racePointsMap: new Map<string, number>(),
          raceDaysCounted: new Set<string>(),
          dias: 0,
          pointsByMonth: {},
          pointsBySpecialty: {
            grandesVueltas: 0,
            monumentos: 0,
            clasicas: 0,
            vueltas: 0,
          },
          details: [],
        };
        freeAgentAcc.set(name, acc);
      }
      return acc;
    };

    if (noDraftEntry?.detalles) {
      noDraftEntry.detalles.forEach((d) => {
        const name = (d.ciclista || "").trim();
        if (!name || isIgnoredCyclistName(name) || draftedByCyclist.has(name)) return;
        const acc = ensureFreeAgent(name);
        const raceName = (d.carrera || "").trim();
        const rInfo = raceInfoMap.get(raceName);
        const category = rInfo?.category || raceCategoryByName[raceName] || "";
        const month = rInfo?.month ?? (() => {
          if (!d.fecha) return null;
          const parsedStr = parseSafeDateStr(d.fecha);
          const parts = parsedStr.split(/[-/]/);
          if (parts.length >= 2) {
            const m = parseInt(parts[1], 10) - 1;
            return m >= 0 && m <= 11 ? m : null;
          }
          return null;
        })();
        const specialty = classifySpecialty(raceName, category, d.tipoResultado);
        const pts = Number(d.puntosObtenidos) || 0;
        const posStr = String(d.posicion ?? "").trim();
        const isWin =
          (posStr === "1" || posStr === "01") &&
          VALID_WIN_TYPES.has(d.tipoResultado || "");
        const diasRace = rInfo?.dias || 1;

        acc.totalPoints += pts;
        if (isWin) acc.victorias += 1;
        if (raceName) {
          acc.carrerasSet.add(raceName);
          acc.racePointsMap.set(raceName, (acc.racePointsMap.get(raceName) || 0) + pts);
          if (!acc.raceDaysCounted.has(raceName)) {
            acc.raceDaysCounted.add(raceName);
            acc.dias += diasRace;
          }
        }
        if (month !== null) {
          acc.pointsByMonth[month] = (acc.pointsByMonth[month] || 0) + pts;
        }
        acc.pointsBySpecialty[specialty] += pts;
        acc.details.push({
          carrera: raceName,
          month,
          category,
          specialty,
          puntos: pts,
          isWin,
          dias: diasRace,
        });
      });
    }

    // Fallback: include any free agent in cyclistMetadata with puntosTotales > 0 not in noDraftEntry
    Object.entries(cyclistMetadata || {}).forEach(([name, meta]) => {
      if (isIgnoredCyclistName(name) || draftedByCyclist.has(name)) return;
      const pts = meta?.puntosTotales || 0;
      if (pts <= 0 || freeAgentAcc.has(name)) return;
      const acc = ensureFreeAgent(name);
      acc.totalPoints = pts;
      acc.victorias = meta?.victorias || 0;
      acc.dias = meta?.diasCompeticion || 0;
      if (meta?.puntosPorCarrera) {
        Object.entries(meta.puntosPorCarrera).forEach(([raceName, rPts]) => {
          const rInfo = raceInfoMap.get(raceName);
          const category = rInfo?.category || raceCategoryByName[raceName] || "";
          const specialty = classifySpecialty(raceName, category);
          const pVal = Number(rPts) || 0;
          acc.carrerasSet.add(raceName);
          acc.racePointsMap.set(raceName, pVal);
          if (rInfo?.month !== null && rInfo?.month !== undefined) {
            acc.pointsByMonth[rInfo.month] = (acc.pointsByMonth[rInfo.month] || 0) + pVal;
          }
          acc.pointsBySpecialty[specialty] += pVal;
          acc.details.push({
            carrera: raceName,
            month: rInfo?.month ?? null,
            category,
            specialty,
            puntos: pVal,
            isWin: false,
            dias: rInfo?.dias || 1,
          });
        });
      }
    });

    const freeAgents: FreeAgentRow[] = Array.from(freeAgentAcc.entries())
      .map(([name, acc]) => {
        const meta = cyclistMetadata[name];
        const age = ageByCyclist.get(name) ?? null;
        const carrerasCount = Math.max(acc.carrerasSet.size, meta?.carrerasDisputadas || 0);
        const dias = Math.max(acc.dias, meta?.diasCompeticion || 0);
        let topRaceName = "";
        let topRacePoints = 0;
        acc.racePointsMap.forEach((pts, rName) => {
          if (pts > topRacePoints) {
            topRacePoints = pts;
            topRaceName = rName;
          }
        });

        return {
          name,
          pais: meta?.pais || "",
          equipoBreve: meta?.equipoBreve || "",
          age,
          isU23: age !== null && age <= 23,
          isU25: age !== null && age <= 25,
          totalPoints: acc.totalPoints,
          victorias: acc.victorias,
          carrerasCount,
          dias,
          ppc: carrerasCount > 0 ? acc.totalPoints / carrerasCount : 0,
          ppd: dias > 0 ? acc.totalPoints / dias : 0,
          topRaceName,
          topRacePoints,
          pointsByMonth: acc.pointsByMonth,
          pointsBySpecialty: acc.pointsBySpecialty,
          details: acc.details,
        };
      })
      .filter((r) => r.totalPoints > 0)
      .sort((a, b) => b.totalPoints - a.totalPoints || b.victorias - a.victorias);

    // 6. Monthly Free Agent Leaders
    const monthlyMap = new Map<
      number,
      { total: number; scoring: number; best: { name: string; pts: number; age: number | null; team: string } | null }
    >();

    freeAgents.forEach((fa) => {
      Object.entries(fa.pointsByMonth).forEach(([mKey, pts]) => {
        const m = Number(mKey);
        if (!pts || pts <= 0) return;
        const entry = monthlyMap.get(m) || { total: 0, scoring: 0, best: null };
        entry.total += pts;
        entry.scoring += 1;
        if (!entry.best || pts > entry.best.pts) {
          entry.best = { name: fa.name, pts, age: fa.age, team: fa.equipoBreve };
        }
        monthlyMap.set(m, entry);
      });
    });

    const monthlyLeaders: MonthlyFreeAgentLeader[] = Array.from(monthlyMap.entries())
      .sort((a, b) => a[0] - b[0])
      .filter(([, v]) => v.best !== null)
      .map(([month, v]) => ({
        month,
        monthLabel: SPANISH_MONTHS[month] || `Mes ${month + 1}`,
        leaderName: v.best!.name,
        leaderPoints: v.best!.pts,
        leaderAge: v.best!.age,
        leaderTeam: v.best!.team,
        totalMonthPoints: v.total,
        scoringCount: v.scoring,
      }));

    // 7. Specialty Free Agent Leaders
    const specialtyKeys: RadarSpecialtyKey[] = [
      "grandesVueltas",
      "monumentos",
      "clasicas",
      "vueltas",
    ];
    const specialtySummaries: SpecialtyFreeAgentSummary[] = specialtyKeys.map((spec) => {
      const scored = freeAgents
        .filter((fa) => (fa.pointsBySpecialty[spec] || 0) > 0)
        .map((fa) => ({
          name: fa.name,
          points: fa.pointsBySpecialty[spec] || 0,
          age: fa.age,
          equipoBreve: fa.equipoBreve,
        }))
        .sort((a, b) => b.points - a.points);
      return {
        specialty: spec,
        label: RADAR_SPECIALTY_LABELS[spec],
        totalPoints: scored.reduce((s, r) => s + r.points, 0),
        topCyclists: scored.slice(0, 3),
      };
    });

    // 8. Virtual No-Draft Team summary
    const avgRosterSize =
      teams.length > 0
        ? Math.max(
            1,
            Math.round(
              teams.reduce((sum, t) => sum + t.picks.length, 0) / teams.length
            )
          )
        : 15;
    const topVirtualRiders = freeAgents.slice(0, avgRosterSize).map((fa) => ({
      name: fa.name,
      points: fa.totalPoints,
      age: fa.age,
    }));
    const virtualPoints = topVirtualRiders.reduce((sum, r) => sum + r.points, 0);
    const teamsAhead = teams.filter((t) => t.realPoints > virtualPoints).length;
    const leaderRealPts = teams[0]?.realPoints || 0;

    const virtualTeam: VirtualNoDraftTeamSummary = {
      rosterSize: topVirtualRiders.length,
      virtualPoints,
      virtualRank: teamsAhead + 1,
      totalTeams: teams.length + 1,
      gapToLeader: virtualPoints - leaderRealPts,
      topRiders: topVirtualRiders.slice(0, 5),
    };

    // 9. Build unified candidates pool for What-If Simulator (drafted + free agents)
    const candidateMap = new Map<string, WhatIfCandidate>();

    allPicks.forEach((p) => {
      candidateMap.set(p.ciclista, {
        name: p.ciclista,
        points: p.points,
        isFreeAgent: false,
        draftedByJugador: p.jugador,
        draftedByTeam: p.teamName,
        draftedAtPick: p.pickNumber,
        draftedAtRound: p.round,
        pais: p.pais,
        equipoBreve: p.equipoBreve,
        age: p.age,
      });
    });

    freeAgents.forEach((fa) => {
      if (!candidateMap.has(fa.name)) {
        candidateMap.set(fa.name, {
          name: fa.name,
          points: fa.totalPoints,
          isFreeAgent: true,
          draftedByJugador: null,
          draftedByTeam: null,
          draftedAtPick: null,
          draftedAtRound: null,
          pais: fa.pais,
          equipoBreve: fa.equipoBreve,
          age: fa.age,
        });
      }
    });

    // Also include 0-point free agents from cyclistMetadata in case someone wants to search them
    Object.entries(cyclistMetadata || {}).forEach(([name, meta]) => {
      if (!isIgnoredCyclistName(name) && !candidateMap.has(name)) {
        candidateMap.set(name, {
          name,
          points: meta?.puntosTotales || 0,
          isFreeAgent: true,
          draftedByJugador: null,
          draftedByTeam: null,
          draftedAtPick: null,
          draftedAtRound: null,
          pais: meta?.pais || "",
          equipoBreve: meta?.equipoBreve || "",
          age: ageByCyclist.get(name) ?? null,
        });
      }
    });

    const allCandidates = Array.from(candidateMap.values()).sort(
      (a, b) => b.points - a.points || a.name.localeCompare(b.name)
    );

    const totalFreeAgentPoints = freeAgents.reduce((s, r) => s + r.totalPoints, 0);
    const availableMonths = monthlyLeaders.map((m) => m.month);
    const availableCategories = Array.from(
      new Set(
        freeAgents
          .flatMap((fa) => fa.details.map((d) => d.category))
          .filter((c) => c.trim() !== "")
      )
    ).sort();

    return {
      seasonYear,
      freeAgents,
      totalFreeAgentPoints,
      monthlyLeaders,
      specialtySummaries,
      virtualTeam,
      availableMonths,
      availableCategories,
      teams,
      allPicks,
      allCandidates,
    };
  }, [
    files?.carreras?.data,
    files?.elecciones?.data,
    files?.resultados?.data,
    leaderboard,
    cyclistMetadata,
    playerTeamMap,
    playerOrderMap,
    raceCategoryByName,
    selectedSeason,
  ]);
}
