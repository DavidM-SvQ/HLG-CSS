import { useMemo } from "react";
import { useComputedStore } from "../../../../lib/stores/useComputedStore";
import { useShallow } from "zustand/react/shallow";
import { formatTeamWithOrder } from "../../../../lib/formatters";

export interface UseRaceAnalysisDataProps {
  raceDataObj: any;
  selectedRace: string;
  leaderboard?: any[];
}

export function useRaceAnalysisData({
  raceDataObj,
  selectedRace,
  leaderboard: propLeaderboard,
}: UseRaceAnalysisDataProps) {
  const { raceWinners, leaderboard: storeLeaderboard } = useComputedStore(useShallow((s) => ({
    raceWinners: s.raceWinners,
    leaderboard: s.leaderboard,
  })));
  const leaderboard = propLeaderboard || storeLeaderboard;

  const isFinished = useMemo(() => {
    return Object.keys(raceWinners || {}).includes(selectedRace || "");
  }, [raceWinners, selectedRace]);

  const {
    rankedTeams = [],
    finalColumns = [],
    teamStagePoints = [],
    retiredCyclists = [],
    raceCyclists = [],
  } = raceDataObj || {};

  // Standardized helper for team formatting
  const getTeamLabel = (t: any) => {
    if (!t) return "N/A";
    const name = t.jugador || t.nombreEquipo || "N/A";
    const order = t.orden;
    return formatTeamWithOrder(name, order);
  };

  // Helper to format cyclist ALWAYS as Ciclista <Ronda> (Equipo)
  const getCyclistLabel = (c: any) => {
    if (!c) return "N/A";
    const name = c.nombre || c.ciclista || "N/A";
    const rondaStr = c.ronda || "Libre";
    const teamName = c.equipo || c.jugador || c.manager || "Libre";

    const p = leaderboard?.find((pl: any) => pl.nombreEquipo === teamName || pl.jugador === teamName);
    const orderStr = p?.orden || c.orden;
    const teamFormatted = formatTeamWithOrder(teamName, orderStr);

    return `${name} <${rondaStr}> (${teamFormatted})`;
  };

  const totalTeams = rankedTeams.length;
  const winnerTeam = rankedTeams[0];
  const runnerUpTeam = rankedTeams[1];
  const thirdPlaceTeam = rankedTeams[2];

  const leadMargin = winnerTeam && runnerUpTeam ? (winnerTeam.totalPoints || 0) - (runnerUpTeam.totalPoints || 0) : 0;
  const totalPointsAwarded = rankedTeams.reduce((sum: number, t: any) => sum + (t.totalPoints || 0), 0);
  const avgPointsPerTeam = totalTeams > 0 ? Math.round(totalPointsAwarded / totalTeams) : 0;

  // Find team with most retired riders
  const retiredCountsByTeam = useMemo(() => {
    return (retiredCyclists || []).reduce((acc: Record<string, number>, c: any) => {
      if (c.equipo && c.equipo !== "Libre") {
        acc[c.equipo] = (acc[c.equipo] || 0) + 1;
      }
      return acc;
    }, {});
  }, [retiredCyclists]);

  // Sorted list of managers with retired riders
  const sortedRetiredTeams = useMemo(() => {
    return Object.entries(retiredCountsByTeam)
      .map(([equipo, count]) => {
        const p = leaderboard?.find((pl: any) => pl.nombreEquipo === equipo || pl.jugador === equipo);
        const label = p ? formatTeamWithOrder(p.jugador, p.orden) : `${equipo} [#?]`;
        return {
          team: label,
          count: count as number,
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [retiredCountsByTeam, leaderboard]);

  let mostRetiredTeam = "Ninguno";
  let mostRetiredCount = 0;
  if (sortedRetiredTeams.length > 0) {
    mostRetiredTeam = sortedRetiredTeams[0].team;
    mostRetiredCount = sortedRetiredTeams[0].count;
  }

  // Top scoring cyclists in this race
  const topCyclists = useMemo(() => {
    return [...(raceCyclists || [])]
      .sort((a: any, b: any) => (b.puntos || 0) - (a.puntos || 0))
      .slice(0, 5);
  }, [raceCyclists]);

  // Identify dominant concepts/stages
  const stageWinnerSummary = useMemo(() => {
    return (finalColumns || []).map((col: any) => {
      let maxPoints = 0;
      let winningTeamName = "Nadie";
      let winnerTeamObj: any = null;
      let topCyclistName = "";
      let topCyclistPoints = 0;

      (teamStagePoints || []).forEach((teamPoints: any) => {
        const pts = teamPoints.pointsByCol?.[col.formatted] || 0;
        if (pts > maxPoints) {
          maxPoints = pts;
          winningTeamName = getTeamLabel(teamPoints);
          winnerTeamObj = teamPoints;

          const details = teamPoints.pointsDetailByCol?.[col.formatted];
          if (details && details.length > 0) {
            const cName = details[0].ciclista || "";
            const cyclistObj = (raceCyclists || []).find((rc: any) => {
              const rcName = (rc.nombre || rc.ciclista || "").trim().toLowerCase();
              const detailsName = cName.trim().toLowerCase();
              return rcName === detailsName || rcName.includes(detailsName) || detailsName.includes(rcName);
            });
            const rondaStr = cyclistObj?.ronda || "Libre";
            topCyclistName = `${cName} <${rondaStr}>`;
            topCyclistPoints = details[0].puntos;
          } else {
            topCyclistName = "";
            topCyclistPoints = 0;
          }
        }
      });

      return {
        colName: col.formatted,
        colKey: col.formatted,
        maxPoints,
        winnerTeam: winningTeamName,
        winnerTeamObj,
        topCyclistName,
        topCyclistPoints,
      };
    }).filter((s) => s.maxPoints > 0);
  }, [finalColumns, teamStagePoints, raceCyclists]);

  // Stage columns for streaks and drought calculations
  const stageCols = useMemo(() => {
    return (finalColumns || []).filter((col: any) => /^\d+[a-zA-Z]?(\s*\(CRE\))?$/.test(col.formatted));
  }, [finalColumns]);

  // Teams that scored in all stages
  const teamsScoredAllStages = useMemo(() => {
    return (teamStagePoints || []).filter((team: any) => {
      if (stageCols.length === 0) return false;
      return stageCols.every((col: any) => (team.pointsByCol?.[col.formatted] || 0) > 0);
    });
  }, [teamStagePoints, stageCols]);

  // Longest scoring streak
  const { teamsWithMaxStreak, maxStreakVal } = useMemo(() => {
    const teamsStreak = (teamStagePoints || []).map((team: any) => {
      let maxStreak = 0;
      let currentStreak = 0;
      stageCols.forEach((col: any) => {
        const pts = team.pointsByCol?.[col.formatted] || 0;
        if (pts > 0) {
          currentStreak++;
          if (currentStreak > maxStreak) maxStreak = currentStreak;
        } else {
          currentStreak = 0;
        }
      });
      return { team, maxStreak };
    });
    const maxVal = stageCols.length > 0 ? Math.max(...teamsStreak.map((t) => t.maxStreak), 0) : 0;
    const teams = maxVal > 0 ? teamsStreak.filter((t) => t.maxStreak === maxVal).map((t) => t.team) : [];
    return { teamsWithMaxStreak: teams, maxStreakVal: maxVal };
  }, [teamStagePoints, stageCols]);

  // Longest active scoring streak
  const { teamsWithMaxActiveStreak, maxActiveStreakVal } = useMemo(() => {
    const teamsActiveStreak = (teamStagePoints || []).map((team: any) => {
      let activeStreak = 0;
      for (let i = stageCols.length - 1; i >= 0; i--) {
        const col = stageCols[i];
        const pts = team.pointsByCol?.[col.formatted] || 0;
        if (pts > 0) {
          activeStreak++;
        } else {
          break;
        }
      }
      return { team, activeStreak };
    });
    const maxVal = stageCols.length > 0 ? Math.max(...teamsActiveStreak.map((t) => t.activeStreak), 0) : 0;
    const teams = maxVal > 0 ? teamsActiveStreak.filter((t) => t.activeStreak === maxVal).map((t) => t.team) : [];
    return { teamsWithMaxActiveStreak: teams, maxActiveStreakVal: maxVal };
  }, [teamStagePoints, stageCols]);

  // Teams that never scored in any stage
  const teamsNeverScored = useMemo(() => {
    return (teamStagePoints || []).filter((team: any) => {
      if (stageCols.length === 0) return false;
      return stageCols.every((col: any) => (team.pointsByCol?.[col.formatted] || 0) === 0);
    });
  }, [teamStagePoints, stageCols]);

  // Longest active scoring drought
  const { teamsWithMaxDrought, maxDroughtVal } = useMemo(() => {
    const teamsDrought = (teamStagePoints || []).map((team: any) => {
      let drought = 0;
      for (let i = stageCols.length - 1; i >= 0; i--) {
        const col = stageCols[i];
        const pts = team.pointsByCol?.[col.formatted] || 0;
        if (pts === 0) {
          drought++;
        } else {
          break;
        }
      }
      return { team, drought };
    });
    const droughtFiltered = teamsDrought.filter((item) => {
      return !teamsNeverScored.some((ns) => (ns.jugador || ns.nombreEquipo) === (item.team.jugador || item.team.nombreEquipo));
    });
    const maxVal = stageCols.length > 0 && droughtFiltered.length > 0 ? Math.max(...droughtFiltered.map((t) => t.drought), 0) : 0;
    const teams = maxVal > 0 ? droughtFiltered.filter((t) => t.drought === maxVal).map((t) => t.team) : [];
    return { teamsWithMaxDrought: teams, maxDroughtVal: maxVal };
  }, [teamStagePoints, stageCols, teamsNeverScored]);

  // Helper for round number (returns 0 for undrafted/Libre riders)
  const getRondaNum = (r: string) => {
    if (!r) return 0;
    const norm = String(r).trim().toLowerCase();
    if (norm.includes("no draft") || norm === "libre" || norm === "-") return 0;
    const clean = norm.replace(/[^0-9]/g, "");
    const parsed = parseInt(clean, 10);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed >= 99) return 0;
    return parsed;
  };

  // Early draft low scores (Fiascos / Desilusiones de la carrera)
  const earlyDraftLowScores = useMemo(() => {
    return [...(raceCyclists || [])]
      .filter((c: any) => {
        const roundNum = getRondaNum(c.ronda);
        return roundNum >= 1 && roundNum <= 3;
      })
      .sort((a: any, b: any) => (a.puntos || 0) - (b.puntos || 0));
  }, [raceCyclists]);

  // Late draft high scores (Chollos / Robos de la carrera - drafted riders only)
  const lateDraftHighScores = useMemo(() => {
    return [...(raceCyclists || [])]
      .filter((c: any) => {
        const teamNorm = String(c.equipo || c.jugador || "").trim().toLowerCase();
        if (!teamNorm || teamNorm.startsWith("no draft") || teamNorm === "libre") return false;
        const roundNum = getRondaNum(c.ronda);
        return roundNum >= 6 && roundNum < 99;
      })
      .sort((a: any, b: any) => (b.puntos || 0) - (a.puntos || 0));
  }, [raceCyclists]);

  return {
    isFinished,
    totalTeams,
    winnerTeam,
    runnerUpTeam,
    thirdPlaceTeam,
    leadMargin,
    totalPointsAwarded,
    avgPointsPerTeam,
    sortedRetiredTeams,
    mostRetiredTeam,
    mostRetiredCount,
    topCyclists,
    stageWinnerSummary,
    rankedTeams,
    finalColumns,
    teamStagePoints,
    retiredCyclists,
    raceCyclists,
    stageCols,
    teamsScoredAllStages,
    teamsWithMaxStreak,
    maxStreakVal,
    teamsWithMaxActiveStreak,
    maxActiveStreakVal,
    teamsNeverScored,
    teamsWithMaxDrought,
    maxDroughtVal,
    earlyDraftLowScores,
    lateDraftHighScores,
    getTeamLabel,
    getCyclistLabel,
  };
}
