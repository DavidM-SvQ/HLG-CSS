import { DRAFT_RANK_MAP } from "../../../../../lib/constants";
import { BaseSeasonAggregates } from "./seasonReportCore";
import { DraftSelectionRow } from "./seasonReportCyclists";

export function buildMinMaxAndBestPicks(
  leaderboard: any[] | undefined,
  agg: BaseSeasonAggregates,
  monthlyCyclistTeamMap: Record<string, string>,
  eleccionesList: DraftSelectionRow[]
) {
  const minMaxTeam = Object.entries(agg.teamCyclistsPoints)
    .filter(([team]) => team !== "No draft" && team !== "No draft [99]")
    .map(([team, cMap]) => {
      const sorted = Object.entries(cMap).sort((a, b) => b[1] - a[1]);
      const draftRank = DRAFT_RANK_MAP[team] || "-";
      const teamNameWithDraftRank = `${team} [#${draftRank}]`;
      const totalTeamPts = agg.teamPoints[team] || 0;

      let zeroPointsCount = 0;
      const zeroPointsCyclists: { ciclista: string; round: string; team: string }[] = [];
      eleccionesList.forEach((el) => {
        if (el.team === team) {
          const rNum = parseInt(el.round, 10);
          if (rNum <= 25) {
            const pts = agg.allCyclistPoints[el.ciclista] || 0;
            if (pts === 0) {
              zeroPointsCount++;
              zeroPointsCyclists.push({
                ciclista: el.ciclista,
                round: el.round,
                team: el.team,
              });
            }
          }
        }
      });

      zeroPointsCyclists.sort((a, b) => parseInt(a.round, 10) - parseInt(b.round, 10));

      return {
        team: teamNameWithDraftRank,
        draftRank: draftRank !== "-" ? parseInt(draftRank, 10) : 999,
        pts: totalTeamPts,
        zeroPoints: zeroPointsCount,
        zeroPointsCyclists,
        best:
          sorted.length > 0
            ? [`${sorted[0][0]} <${agg.cyclistRondaMap[sorted[0][0]] || "-"}>`, sorted[0][1]]
            : null,
        worst:
          sorted.length > 0
            ? [
                `${sorted[sorted.length - 1][0]} <${agg.cyclistRondaMap[sorted[sorted.length - 1][0]] || "-"}>`,
                sorted[sorted.length - 1][1],
              ]
            : null,
      };
    })
    .sort((a, b) => a.draftRank - b.draftRank);

  const minMaxRound = Object.entries(agg.roundCyclistsPoints)
    .filter(([round]) => parseInt(round, 10) <= 25)
    .map(([round, cMap]) => {
      const sorted = Object.entries(cMap).sort((a, b) => b[1] - a[1]);

      let zeroPointsCount = 0;
      const zeroPointsCyclists: { ciclista: string; round: string; team: string }[] = [];
      eleccionesList.forEach((el) => {
        if (parseInt(el.round, 10) === parseInt(round, 10)) {
          const pts = agg.allCyclistPoints[el.ciclista] || 0;
          if (pts === 0) {
            zeroPointsCount++;
            zeroPointsCyclists.push({
              ciclista: el.ciclista,
              round: el.round,
              team: el.team,
            });
          }
        }
      });

      zeroPointsCyclists.sort((a, b) => a.ciclista.localeCompare(b.ciclista));

      return {
        round,
        zeroPoints: zeroPointsCount,
        zeroPointsCyclists,
        best:
          sorted.length > 0
            ? [`${sorted[0][0]} (${monthlyCyclistTeamMap[sorted[0][0]] || ""})`, sorted[0][1]]
            : null,
        worst:
          sorted.length > 0
            ? [
                `${sorted[sorted.length - 1][0]} (${monthlyCyclistTeamMap[sorted[sorted.length - 1][0]] || ""})`,
                sorted[sorted.length - 1][1],
              ]
            : null,
      };
    })
    .sort((a, b) => parseInt(a.round, 10) - parseInt(b.round, 10));

  const bestPicksCount: Record<string, number> = {};
  const bestPicksDetails: Record<string, { cyclist: string; round: string; pts: number }[]> = {};
  leaderboard?.forEach((player) => {
    const team = player.nombreEquipo;
    const isDraft = team !== "No draft" && team !== "No draft [99]";
    if (isDraft) {
      const draftRank = DRAFT_RANK_MAP[team] || "-";
      const teamNameWithDraftRank = `${team} [#${draftRank}]`;
      bestPicksCount[teamNameWithDraftRank] = 0;
      bestPicksDetails[teamNameWithDraftRank] = [];
    }
  });

  minMaxRound.forEach((r) => {
    if (r.best) {
      const bestCyclist = (r.best[0] as string).split(" (")[0].trim();
      let bestTeam = monthlyCyclistTeamMap[bestCyclist] || agg.cyclistTeamMap[bestCyclist];
      if (!bestTeam) {
        const foundEl = eleccionesList.find((el) => el.ciclista === bestCyclist);
        if (foundEl) {
          const draftRank = DRAFT_RANK_MAP[foundEl.team] || "-";
          bestTeam = `${foundEl.team} [#${draftRank}]`;
        }
      }
      if (bestTeam && bestTeam.trim() !== "") {
        if (bestPicksCount[bestTeam] === undefined) {
          bestPicksCount[bestTeam] = 0;
          bestPicksDetails[bestTeam] = [];
        }
        bestPicksCount[bestTeam] = (bestPicksCount[bestTeam] || 0) + 1;
        const rStr = r.round.toString().padStart(2, "0");
        bestPicksDetails[bestTeam].push({
          cyclist: bestCyclist,
          round: rStr,
          pts: Number(r.best[1]) || 0,
        });
      }
    }
  });

  const bestPicks = Object.entries(bestPicksCount)
    .map(([team, count]) => ({
      team,
      count,
      picks: (bestPicksDetails[team] || []).sort(
        (a, b) => parseInt(a.round, 10) - parseInt(b.round, 10)
      ),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.team.localeCompare(b.team);
    });

  return { minMaxTeam, minMaxRound, bestPicks };
}

export function buildRoundGridAndDetails(
  leaderboard: any[] | undefined,
  visibleRaces: Set<string>,
  agg: BaseSeasonAggregates,
  cyclistStats: Record<string, any>,
  topTeams: Array<{ team: string }>
) {
  const allRounds = Array.from(new Set(Object.keys(agg.roundTeamPoints)))
    .filter((r) => parseInt(r, 10) <= 25)
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

  const roundStats: Record<string, { max: number; min: number }> = {};
  allRounds.forEach((r) => {
    let max = -Infinity;
    let min = Infinity;
    Object.values(agg.roundTeamPoints[r] || {}).forEach((pts) => {
      if (pts > 0 && pts > max) max = pts;
      if (pts > 0 && pts < min) min = pts;
    });
    roundStats[r] = { max, min };
  });

  const allTeams = topTeams.map((t) => {
    const draftRank = DRAFT_RANK_MAP[t.team] || "-";
    return `${t.team} [#${draftRank}]`;
  });

  const draftCyclistsSet = new Set<string>();
  leaderboard?.forEach((player) => {
    const team = player.nombreEquipo;
    if (team !== "No draft" && team !== "No draft [99]") {
      player.detalles?.forEach((d: any) => {
        if (d.ciclista) draftCyclistsSet.add(d.ciclista);
      });
    }
  });

  const draftCyclistsArray = Array.from(draftCyclistsSet)
    .map((c) => ({
      ciclista: c,
      puntosTotales: agg.allCyclistPoints[c] || 0,
      victorias: cyclistStats[c]?.victorias || 0,
    }))
    .sort((a, b) => b.puntosTotales - a.puntosTotales);

  const globalRankMap = new Map<string, string>();
  draftCyclistsArray.forEach((item, idx) => {
    globalRankMap.set(item.ciclista, `${idx + 1} de ${draftCyclistsArray.length}`);
  });

  const roundCyclistRankMap = new Map<string, string>();
  const cyclistsByRound: Record<string, string[]> = {};
  leaderboard?.forEach((player) => {
    const team = player.nombreEquipo;
    if (team !== "No draft" && team !== "No draft [99]") {
      player.detalles?.forEach((d: any) => {
        if (d.ciclista && d.ronda) {
          const rNum = parseInt(d.ronda, 10);
          if (!isNaN(rNum)) {
            const rStr = String(rNum).padStart(2, "0");
            if (!cyclistsByRound[rStr]) cyclistsByRound[rStr] = [];
            if (!cyclistsByRound[rStr].includes(d.ciclista)) {
              cyclistsByRound[rStr].push(d.ciclista);
            }
          }
        }
      });
    }
  });

  Object.entries(cyclistsByRound).forEach(([round, cyclists]) => {
    const sorted = [...cyclists].sort((a, b) => {
      const ptsA = agg.allCyclistPoints[a] || 0;
      const ptsB = agg.allCyclistPoints[b] || 0;
      return ptsB - ptsA;
    });
    sorted.forEach((c, idx) => {
      roundCyclistRankMap.set(`${round}_${c}`, `${idx + 1} de ${sorted.length}`);
    });
  });

  const roundTeamCyclistDetails: Record<
    string,
    Record<
      string,
      Array<{
        ciclista: string;
        ronda: string;
        team: string;
        puntosTotales: number;
        victorias: number;
        roundRank: string;
        globalRank: string;
      }>
    >
  > = {};

  leaderboard?.forEach((player) => {
    const team = player.nombreEquipo;
    if (team !== "No draft" && team !== "No draft [99]") {
      const draftRank = DRAFT_RANK_MAP[team] || "-";
      const teamNameWithDraftRank = `${team} [#${draftRank}]`;

      player.detalles?.forEach((d: any) => {
        if (!d.ciclista) return;
        if (!visibleRaces.has(d.carrera)) return;
        const rNum = parseInt(d.ronda || "0", 10);
        if (isNaN(rNum) || rNum <= 0) return;
        const rStr = String(rNum).padStart(2, "0");

        if (!roundTeamCyclistDetails[rStr]) roundTeamCyclistDetails[rStr] = {};
        if (!roundTeamCyclistDetails[rStr][teamNameWithDraftRank]) {
          roundTeamCyclistDetails[rStr][teamNameWithDraftRank] = [];
        }

        const list = roundTeamCyclistDetails[rStr][teamNameWithDraftRank];
        if (!list.some((item) => item.ciclista === d.ciclista)) {
          list.push({
            ciclista: d.ciclista,
            ronda: rStr,
            team: teamNameWithDraftRank,
            puntosTotales: agg.allCyclistPoints[d.ciclista] || 0,
            victorias: cyclistStats[d.ciclista]?.victorias || 0,
            roundRank: roundCyclistRankMap.get(`${rStr}_${d.ciclista}`) || "-",
            globalRank: globalRankMap.get(d.ciclista) || "-",
          });
        }
      });
    }
  });

  const formattedRoundTeamPoints = Object.fromEntries(
    Object.entries(agg.roundTeamPoints).map(([round, ptsMap]) => [
      round,
      Object.fromEntries(
        Object.entries(ptsMap).map(([team, pts]) => {
          const draftRank = DRAFT_RANK_MAP[team] || "-";
          return [`${team} [#${draftRank}]`, pts];
        })
      ),
    ])
  );

  return {
    allRounds,
    roundStats,
    allTeams,
    roundTeamCyclistDetails,
    roundTeamPoints: formattedRoundTeamPoints,
  };
}
