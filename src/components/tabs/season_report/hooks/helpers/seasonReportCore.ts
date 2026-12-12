import { DRAFT_RANK_MAP } from "../../../../../lib/constants";

export const norm = (s: string) =>
  s
    ? s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "")
    : "";

export const getVal = (row: any, key: string) => {
  if (!row) return "";
  if (row[key] !== undefined) return row[key];
  const normalizedSearch = norm(key);
  const matchedKey = Object.keys(row).find((k) => norm(k) === normalizedSearch);
  return matchedKey ? row[matchedKey] : "";
};

export const VALID_WIN_RESULT_TYPES = new Set([
  "Etapa",
  "Etapa (Crono equipos)",
  "Clasificación final",
  "Clasificación final (Crono equipos)",
  "Clásica",
]);

export function buildRaceMonthsMap(carrerasData: any[] | undefined): Record<string, number> {
  const map: Record<string, number> = {};
  if (!carrerasData) return map;
  carrerasData.forEach((r: any) => {
    const carreraName = getVal(r, "Carrera")?.toString().trim();
    const fechaFin = getVal(r, "Fecha")?.toString().trim();
    if (carreraName && fechaFin) {
      const parts = fechaFin.split(/[-/]/);
      if (parts.length >= 2) {
        map[carreraName] = parseInt(parts[1], 10) - 1;
      }
    }
  });
  return map;
}

export interface BaseSeasonAggregates {
  allCyclistPoints: Record<string, number>;
  cyclistTeamMap: Record<string, string>;
  cyclistRondaMap: Record<string, string>;
  draftCyclistPoints: Record<string, number>;
  noDraftCyclistPoints: Record<string, number>;
  teamPoints: Record<string, number>;
  roundTeamPoints: Record<string, Record<string, number>>;
  teamCyclistsPoints: Record<string, Record<string, number>>;
  teamWins: Record<string, number>;
  teamUniqueRaces: Record<string, Set<string>>;
  roundCyclistsPoints: Record<string, Record<string, number>>;
  panenkitaTeamPoints: Record<string, number>;
  panenkitaCyclistsPoints: Record<string, number>;
  raceTeamScores: Record<string, Record<string, number>>;
  teamMonthlyPoints: Record<string, Record<number, number>>;
}

export function aggregateBaseSeasonStats(
  leaderboard: any[] | undefined,
  visibleRaces: Set<string>,
  raceMonths: Record<string, number>
): BaseSeasonAggregates {
  const allCyclistPoints: Record<string, number> = {};
  const cyclistTeamMap: Record<string, string> = {};
  const cyclistRondaMap: Record<string, string> = {};

  leaderboard?.forEach((player) => {
    const draftRank = DRAFT_RANK_MAP[player.nombreEquipo] || "-";
    const teamNameWithDraftRank = `${player.nombreEquipo} [#${draftRank}]`;
    player?.detalles?.forEach((d: any) => {
      if (d.ciclista) {
        cyclistRondaMap[d.ciclista] = d.ronda || "-";
        cyclistTeamMap[d.ciclista] = teamNameWithDraftRank;
      }
    });
  });

  const draftCyclistPoints: Record<string, number> = {};
  const noDraftCyclistPoints: Record<string, number> = {};
  const teamPoints: Record<string, number> = {};
  const roundTeamPoints: Record<string, Record<string, number>> = {};
  const teamCyclistsPoints: Record<string, Record<string, number>> = {};
  const teamWins: Record<string, number> = {};
  const teamUniqueRaces: Record<string, Set<string>> = {};
  const roundCyclistsPoints: Record<string, Record<string, number>> = {};
  const panenkitaTeamPoints: Record<string, number> = {};
  const panenkitaCyclistsPoints: Record<string, number> = {};

  Object.entries(cyclistRondaMap).forEach(([cyclist, roundStr]) => {
    const roundNum = parseInt(roundStr, 10);
    if (roundNum >= 20 && roundNum <= 25) {
      panenkitaCyclistsPoints[cyclist] = 0;
    }
  });

  const raceTeamScores: Record<string, Record<string, number>> = {};
  const teamMonthlyPoints: Record<string, Record<number, number>> = {};

  leaderboard?.forEach((player) => {
    const team = player.nombreEquipo;
    const isDraft = team !== "No draft" && team !== "No draft [99]";

    if (!teamCyclistsPoints[team]) teamCyclistsPoints[team] = {};
    if (isDraft && !teamPoints[team]) teamPoints[team] = 0;
    if (isDraft && !teamMonthlyPoints[team]) teamMonthlyPoints[team] = {};
    if (isDraft && !panenkitaTeamPoints[team]) panenkitaTeamPoints[team] = 0;

    player?.detalles?.forEach((d: any) => {
      if (!visibleRaces.has(d.carrera)) return;

      if (isDraft) {
        if (!teamUniqueRaces[team]) teamUniqueRaces[team] = new Set();
        teamUniqueRaces[team].add(d.carrera);
      }

      const isPos01 = d.posicion === "01" || d.posicion === "1";
      if (isPos01 && VALID_WIN_RESULT_TYPES.has(d.tipoResultado || "") && isDraft && team) {
        teamWins[team] = (teamWins[team] || 0) + 1;
      }

      const pts = d.puntosObtenidos;
      if (pts === 0) return;

      allCyclistPoints[d.ciclista] = (allCyclistPoints[d.ciclista] || 0) + pts;
      if (isDraft) {
        cyclistTeamMap[d.ciclista] = team;
      }

      const roundStr = d.ronda || "";
      const roundNum = parseInt(roundStr, 10);

      if (!raceTeamScores[d.carrera]) raceTeamScores[d.carrera] = {};
      if (isDraft) {
        raceTeamScores[d.carrera][team] = (raceTeamScores[d.carrera][team] || 0) + pts;

        const mIdx = raceMonths[d.carrera];
        if (mIdx !== undefined) {
          teamMonthlyPoints[team][mIdx] = (teamMonthlyPoints[team][mIdx] || 0) + pts;
        }
      }

      if (isDraft) {
        draftCyclistPoints[d.ciclista] = (draftCyclistPoints[d.ciclista] || 0) + pts;
        teamPoints[team] += pts;
        teamCyclistsPoints[team][d.ciclista] = (teamCyclistsPoints[team][d.ciclista] || 0) + pts;

        if (roundStr) {
          if (!roundTeamPoints[roundStr]) roundTeamPoints[roundStr] = {};
          roundTeamPoints[roundStr][team] = (roundTeamPoints[roundStr][team] || 0) + pts;

          if (!roundCyclistsPoints[roundStr]) roundCyclistsPoints[roundStr] = {};
          roundCyclistsPoints[roundStr][d.ciclista] =
            (roundCyclistsPoints[roundStr][d.ciclista] || 0) + pts;

          if (roundNum >= 20 && roundNum <= 25) {
            panenkitaTeamPoints[team] += pts;
            panenkitaCyclistsPoints[d.ciclista] =
              (panenkitaCyclistsPoints[d.ciclista] || 0) + pts;
          }
        }
      } else {
        noDraftCyclistPoints[d.ciclista] = (noDraftCyclistPoints[d.ciclista] || 0) + pts;
      }
    });
  });

  return {
    allCyclistPoints,
    cyclistTeamMap,
    cyclistRondaMap,
    draftCyclistPoints,
    noDraftCyclistPoints,
    teamPoints,
    roundTeamPoints,
    teamCyclistsPoints,
    teamWins,
    teamUniqueRaces,
    roundCyclistsPoints,
    panenkitaTeamPoints,
    panenkitaCyclistsPoints,
    raceTeamScores,
    teamMonthlyPoints,
  };
}

export function buildRaceWinnersAndTopTeams(
  files: any,
  leaderboard: any[] | undefined,
  visibleRaces: Set<string>,
  agg: BaseSeasonAggregates
) {
  const carrerasData: any[] | undefined = files?.carreras?.data;
  const resultadosData: any[] | undefined = files?.resultados?.data;

  const raceWinners = Object.entries(agg.raceTeamScores)
    .filter(([race]) => {
      return resultadosData?.some(
        (r: any) =>
          getVal(r, "Carrera") === race &&
          getVal(r, "Tipo")?.match(/Clasificación final/i)
      );
    })
    .map(([race, ptsMap]) => {
      const sorted = Object.entries(ptsMap).sort((a, b) => b[1] - a[1]);
      const winner = sorted.length > 0 ? sorted[0] : null;
      const raceData = carrerasData?.find((r: any) => getVal(r, "Carrera")?.trim() === race);
      const winnerTeamName = winner ? winner[0] : "-";
      const draftRankStr = winnerTeamName !== "-" ? DRAFT_RANK_MAP[winnerTeamName] || "-" : "-";
      return {
        race,
        winnerTeam: winnerTeamName,
        winnerPts: winner ? winner[1] : 0,
        fecha: raceData ? getVal(raceData, "Fecha") : "",
        categoria: raceData ? getVal(raceData, "Categoría") : "",
        draftRank: draftRankStr,
      };
    })
    .sort((a, b) => {
      if (!a.fecha) return 1;
      if (!b.fecha) return -1;
      const pa = a.fecha.toString().split(/[-/]/);
      const pb = b.fecha.toString().split(/[-/]/);
      let numA = 0;
      let numB = 0;
      if (pa.length === 3) {
        numA = parseInt(
          (pa[0].length === 4 ? pa[0] : pa[2]) +
            pa[1].padStart(2, "0") +
            (pa[0].length === 4 ? pa[2].padStart(2, "0") : pa[0].padStart(2, "0")),
          10
        );
      }
      if (pb.length === 3) {
        numB = parseInt(
          (pb[0].length === 4 ? pb[0] : pb[2]) +
            pb[1].padStart(2, "0") +
            (pb[0].length === 4 ? pb[2].padStart(2, "0") : pb[0].padStart(2, "0")),
          10
        );
      }
      return numB - numA;
    });

  const teamTotalCompDays: Record<string, number> = {};
  if (carrerasData && leaderboard) {
    const raceDaysRaw: Record<string, number> = {};
    carrerasData.forEach((r: any) => {
      const name = getVal(r, "Carrera")?.toString();
      if (name) {
        raceDaysRaw[norm(name)] = parseInt(getVal(r, "Días"), 10) || 1;
      }
    });
    leaderboard.forEach((player: any) => {
      const team = player.nombreEquipo;
      const isDraft = team !== "No draft" && team !== "No draft [99]";
      if (isDraft) {
        const cyclistSetRaces: Record<string, Set<string>> = {};
        player.detalles?.forEach((d: any) => {
          if (visibleRaces.has(d.carrera)) {
            if (!cyclistSetRaces[d.ciclista]) cyclistSetRaces[d.ciclista] = new Set();
            cyclistSetRaces[d.ciclista].add(d.carrera);
          }
        });
        let tDays = 0;
        Object.values(cyclistSetRaces).forEach((races) => {
          races.forEach((c) => {
            tDays += raceDaysRaw[norm(c)] || 1;
          });
        });
        teamTotalCompDays[team] = tDays;
      }
    });
  }

  const topTeams = Object.entries(agg.teamPoints)
    .sort((a, b) => b[1] - a[1])
    .map(([teamName, pts], currentPos) => {
      const draftRankNum = DRAFT_RANK_MAP[teamName] || "-";
      const dif = (draftRankNum !== "-" ? parseInt(draftRankNum, 10) : 999) - (currentPos + 1);
      const wins = raceWinners.filter((rw) => rw.winnerTeam === teamName).length;
      const stageWins = agg.teamWins[teamName] || 0;
      const numCarreras = (agg.teamUniqueRaces[teamName] || new Set()).size;
      const totalDays = teamTotalCompDays[teamName] || 1;
      const ppc = numCarreras > 0 ? parseFloat((pts / numCarreras).toFixed(1)) : 0;
      const ppd = totalDays > 0 ? parseFloat((pts / totalDays).toFixed(1)) : 0;

      return {
        team: teamName,
        nombreEquipo: teamName,
        draftRank: draftRankNum,
        pts,
        puntos: pts,
        originalPos: draftRankNum !== "-" ? parseInt(draftRankNum, 10) : 999,
        currentPos: currentPos + 1,
        dif,
        diff: dif,
        wins,
        stageWins,
        partialWins: stageWins,
        numCarreras,
        totalDays,
        ppc,
        ppd,
        monthlyPoints: agg.teamMonthlyPoints[teamName] || {},
      };
    });

  return { raceWinners, topTeams };
}
