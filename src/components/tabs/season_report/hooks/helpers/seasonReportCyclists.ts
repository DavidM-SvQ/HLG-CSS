import { DRAFT_RANK_MAP } from "../../../../../lib/constants";
import { BaseSeasonAggregates, VALID_WIN_RESULT_TYPES, getVal } from "./seasonReportCore";

export interface DraftSelectionRow {
  ciclista: string;
  team: string;
  round: string;
}

export function buildCyclistStatsAndNoDraft(
  files: any,
  leaderboard: any[] | undefined,
  visibleRaces: Set<string>,
  agg: BaseSeasonAggregates
) {
  const cyclistMetadata: Record<string, { pais: string }> = {};
  if (files?.ciclistas?.data) {
    files.ciclistas.data.forEach((c: any) => {
      const name = getVal(c, "Ciclista")?.trim();
      const pais = getVal(c, "País")?.trim();
      if (name && pais) {
        cyclistMetadata[name] = { pais };
      }
    });
  }

  const monthlyCyclistTeamMap: Record<string, string> = {};
  const cyclistStats: Record<string, any> = {};

  leaderboard?.forEach((player) => {
    const team = player.nombreEquipo;
    const isDraft = team !== "No draft" && team !== "No draft [99]";
    const draftRank = DRAFT_RANK_MAP[team] || "-";
    const teamNameWithDraftRank = isDraft ? `${team} [#${draftRank}]` : team;

    player?.detalles?.forEach((d: any) => {
      if (!visibleRaces.has(d.carrera)) return;

      monthlyCyclistTeamMap[d.ciclista] = teamNameWithDraftRank;

      if (isDraft) {
        if (!cyclistStats[d.ciclista]) {
          cyclistStats[d.ciclista] = {
            puntos: 0,
            equipo: teamNameWithDraftRank,
            ronda: d.ronda,
            pais: cyclistMetadata[d.ciclista]?.pais || "",
            victorias: 0,
            carreras: new Set<string>(),
            dias: 0,
          };
        }

        const stats = cyclistStats[d.ciclista];
        stats.puntos += d.puntosObtenidos;
        stats.carreras.add(d.carrera);

        const isPos01 = d.posicion === "01" || d.posicion === "1";
        if (isPos01 && VALID_WIN_RESULT_TYPES.has(d.tipoResultado || "")) {
          stats.victorias += 1;
        }
      }
    });
  });

  Object.values(cyclistStats).forEach((stats) => {
    stats.dias = 0;
  });

  if (Array.isArray(files?.resultados?.data)) {
    files.resultados.data.forEach((r: any) => {
      const ciclista = getVal(r, "Ciclista")?.trim();
      const tipo = getVal(r, "Tipo")?.trim();
      const carrera = getVal(r, "Carrera")?.trim();
      if (ciclista && carrera && visibleRaces.has(carrera) && cyclistStats[ciclista]) {
        if (tipo === "Etapa" || tipo === "Etapa (Crono equipos)" || tipo === "Clásica") {
          cyclistStats[ciclista].dias += 1;
        }
      }
    });
  }

  const topCyclists = Object.entries(cyclistStats)
    .sort((a, b) => b[1].puntos - a[1].puntos)
    .map(([name, data], idx) => {
      const numCarreras = data.carreras.size;
      const ppc = numCarreras > 0 ? parseFloat((data.puntos / numCarreras).toFixed(1)) : 0;
      const ppd = data.dias > 0 ? parseFloat((data.puntos / data.dias).toFixed(1)) : 0;
      return {
        originalPos: idx + 1,
        name,
        data,
        numCarreras,
        ppc,
        ppd,
      };
    })
    .slice(0, 50);

  const eleccionesList: DraftSelectionRow[] = [];
  if (files?.elecciones?.data) {
    const uniquePlayersSet = new Set<string>();
    files.elecciones.data.forEach((row: any) => {
      const jugador = String(
        getVal(row, "Nombre_TG") || getVal(row, "Jugador") || getVal(row, "Manager") || ""
      ).trim();
      if (jugador) uniquePlayersSet.add(jugador);
    });
    const numPlayers = uniquePlayersSet.size;

    files.elecciones.data.forEach((row: any, idx: number) => {
      const ciclista = String(getVal(row, "Ciclista") || "").trim();
      if (!ciclista) return;

      const eqRaw = String(getVal(row, "Nombre_Equipo") || getVal(row, "Equipo") || "").trim();
      let rondaStr = String(getVal(row, "Ronda") || "").trim();
      if (!rondaStr && numPlayers > 0) {
        rondaStr = (Math.floor(idx / numPlayers) + 1).toString().padStart(2, "0");
      } else if (rondaStr) {
        rondaStr = rondaStr.padStart(2, "0");
      }

      eleccionesList.push({
        ciclista,
        team: eqRaw,
        round: rondaStr,
      });
    });
  }

  const topNoDraftCyclists = Object.entries(agg.noDraftCyclistPoints)
    .filter(([_, pts]) => pts > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .map(([cyclist, pts], idx) => {
      let eq = "-";
      let pais = "-";
      if (files?.ciclistas?.data) {
        const match = files.ciclistas.data.find((c: any) => getVal(c, "Ciclista")?.trim() === cyclist);
        if (match) {
          const teamFromCiclistas = getVal(match, "Equipo")?.trim();
          if (teamFromCiclistas && files?.equipos?.data) {
            const teamMatch = files.equipos.data.find(
              (e: any) => getVal(e, "EQUIPO COMPLETO")?.trim() === teamFromCiclistas
            );
            if (teamMatch) {
              eq = getVal(teamMatch, "EQUIPO BREVE") || "-";
            }
          }
          pais = getVal(match, "País") || "-";
        }
      }
      return {
        originalPos: idx + 1,
        cyclist,
        pts,
        eq,
        pais,
      };
    });

  return {
    cyclistStats,
    monthlyCyclistTeamMap,
    topCyclists,
    eleccionesList,
    topNoDraftCyclists,
  };
}

export function buildPanenkitaSection(
  leaderboard: any[] | undefined,
  visibleRaces: Set<string>,
  agg: BaseSeasonAggregates
) {
  const panenkitaTopTeams = Object.keys(agg.teamPoints)
    .filter((team) => team !== "No draft" && team !== "No draft [99]")
    .map((team) => {
      const pts = agg.panenkitaTeamPoints[team] || 0;
      const draftRank = DRAFT_RANK_MAP[team] || "-";
      return {
        team: `${team} [#${draftRank}]`,
        teamClean: team,
        pts,
        draftRankNum: draftRank !== "-" ? parseInt(draftRank, 10) : 999,
      };
    })
    .sort((a, b) => b.pts - a.pts || a.draftRankNum - b.draftRankNum);

  const panenkitaTopCyclists = Object.entries(agg.panenkitaCyclistsPoints)
    .sort((a, b) => {
      const ptsDiff = b[1] - a[1];
      if (ptsDiff !== 0) return ptsDiff;
      const roundA = parseInt(agg.cyclistRondaMap[a[0]] || "99", 10);
      const roundB = parseInt(agg.cyclistRondaMap[b[0]] || "99", 10);
      const roundDiff = roundA - roundB;
      if (roundDiff !== 0) return roundDiff;
      return a[0].localeCompare(b[0]);
    })
    .slice(0, 50)
    .map(([cyclist, pts]) => ({
      cyclist,
      pts,
      round: agg.cyclistRondaMap[cyclist] || "-",
      teamInfo: agg.cyclistTeamMap[cyclist] || "",
    }));

  const highestPanenkitaPts = panenkitaTopTeams.length > 0 ? panenkitaTopTeams[0].pts : 0;
  const winningTeamObjs =
    highestPanenkitaPts > 0
      ? panenkitaTopTeams.filter((t) => t.pts === highestPanenkitaPts)
      : [];

  const bestPanenkitaTeams = winningTeamObjs.map((winningTeamObj) => {
    let picks: { cyclist: string; pts: number }[] = [];
    const player = leaderboard?.find((x) => x.nombreEquipo === winningTeamObj.teamClean);
    if (player) {
      const teamCyclistsRounds = new Map<string, string>();
      const teamPointsMap = new Map<string, number>();

      player?.detalles?.forEach((d: any) => {
        const rNum = parseInt(d.ronda || "0", 10);
        if (rNum >= 20 && rNum <= 25) {
          teamCyclistsRounds.set(d.ciclista, d.ronda || "");
          if (visibleRaces.has(d.carrera)) {
            teamPointsMap.set(d.ciclista, (teamPointsMap.get(d.ciclista) || 0) + d.puntosObtenidos);
          }
        }
      });

      picks = Array.from(teamCyclistsRounds.entries())
        .map(([name, round]) => ({
          cyclist: `${name} <${round}>`,
          pts: teamPointsMap.get(name) || 0,
          roundNum: parseInt(round, 10),
        }))
        .sort((a, b) => a.roundNum - b.roundNum);
    }
    return { team: winningTeamObj.team, picks };
  });

  return {
    panenkitaTopTeams,
    panenkitaTopCyclists,
    bestPanenkitaTeams,
  };
}
