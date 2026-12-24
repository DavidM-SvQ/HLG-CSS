import { useMemo } from "react";
import { getVal, isIgnoredCyclistName } from "../data-processing";

export interface GhostMissedOpportunity {
  name: string;
  points: number;
  pickedBy: string;
  pickedByJugador?: string;
  pickedAtPick: number | string;
  pickedAtRound: string;
  isFreeAgent: boolean;
}

export function useGhostDraft(
  eleccionesData: any[] | undefined,
  cyclistMetadata: Record<string, { puntosTotales?: number; eleccion?: number; [key: string]: any }>,
  playerTeamMap: Record<string, string>,
  playerOrderMap: Record<string, string>,
  mode: "puntos" | "rondas" = "puntos",
  includeFreeAgents: boolean = true
) {
  return useMemo(() => {
    if (!eleccionesData || !eleccionesData.length) return [];

    let pickCounter = 1;

    // Collect all picks globally
    const allPicks: {
      name: string;
      pickNumber: number;
      actualPoints: number;
      round: string;
      roundNum: number;
      jugador: string;
    }[] = [];

    eleccionesData.forEach((row) => {
      const ciclista = (getVal(row, "Ciclista") || "").toString().trim();
      const jugador = (getVal(row, "Jugador") || getVal(row, "Nombre_TG") || "").toString().trim();
      const round = (getVal(row, "Ronda") || "").toString().trim();
      const roundNum = parseInt(round.replace(/\D/g, ""), 10) || 99;

      const pickNumStr = getVal(row, "Elección#") || getVal(row, "Elección") || getVal(row, "Pick");
      let pickNum = parseInt(pickNumStr, 10);
      if (isNaN(pickNum)) pickNum = pickCounter;

      if (isIgnoredCyclistName(ciclista)) return;

      if (ciclista && jugador && jugador !== "No draft" && jugador !== "Libre") {
        allPicks.push({
          name: ciclista,
          pickNumber: pickNum,
          actualPoints: cyclistMetadata[ciclista]?.puntosTotales || 0,
          round: round || "1",
          roundNum,
          jugador,
        });
        pickCounter++;
      } else if (ciclista) {
        pickCounter++;
      }
    });

    // Sort all picks by pick number ascending
    allPicks.sort((a, b) => a.pickNumber - b.pickNumber);

    const pickByName = new Map<string, (typeof allPicks)[number]>();
    allPicks.forEach((p) => {
      if (!pickByName.has(p.name)) pickByName.set(p.name, p);
    });

    const playerPicks: Record<string, any[]> = {};

    // Collect eligible cyclists pool (either all cyclists including free agents, or only drafted cyclists)
    const eligibleCyclists: { name: string; points: number; isFreeAgent: boolean }[] = [];
    if (includeFreeAgents) {
      Object.entries(cyclistMetadata).forEach(([name, meta]) => {
        if (isIgnoredCyclistName(name)) return;
        eligibleCyclists.push({
          name,
          points: meta.puntosTotales || 0,
          isFreeAgent: !pickByName.has(name),
        });
      });
    } else {
      allPicks.forEach((p) => {
        eligibleCyclists.push({
          name: p.name,
          points: p.actualPoints,
          isFreeAgent: false,
        });
      });
    }
    eligibleCyclists.sort((a, b) => b.points - a.points);

    const buildMissedOpportunities = (
      draftedSoFar: Set<string>,
      actualPoints: number
    ): GhostMissedOpportunity[] => {
      const result: GhostMissedOpportunity[] = [];
      for (let i = 0; i < eligibleCyclists.length && result.length < 6; i++) {
        const candidate = eligibleCyclists[i];
        if (candidate.points <= actualPoints) break;
        if (draftedSoFar.has(candidate.name)) continue;
        const laterPick = pickByName.get(candidate.name);
        result.push({
          name: candidate.name,
          points: candidate.points,
          pickedBy: laterPick
            ? playerTeamMap[laterPick.jugador] || laterPick.jugador
            : "Agente Libre (No draft)",
          pickedByJugador: laterPick?.jugador,
          pickedAtPick: laterPick ? laterPick.pickNumber : "-",
          pickedAtRound: laterPick ? laterPick.round : "Libre",
          isFreeAgent: !laterPick,
        });
      }
      return result;
    };

    if (mode === "rondas") {
      const usedCyclists = new Set<string>();

      // Pre-calculate points and sort globally once
      const roundPool: { name: string; roundNum: number; points: number }[] = allPicks.map((p) => ({
        name: p.name,
        roundNum: p.roundNum,
        points: cyclistMetadata[p.name]?.puntosTotales || 0,
      }));

      if (includeFreeAgents) {
        Object.entries(cyclistMetadata).forEach(([name, meta]) => {
          if (!isIgnoredCyclistName(name) && !pickByName.has(name)) {
            roundPool.push({
              name,
              roundNum: 0, // Free agents were available in every round
              points: meta.puntosTotales || 0,
            });
          }
        });
      }

      roundPool.sort((a, b) => b.points - a.points);

      const draftedCyclistsSet = new Set<string>();

      allPicks.forEach((pick) => {
        draftedCyclistsSet.add(pick.name);

        const missedOpportunities = buildMissedOpportunities(draftedCyclistsSet, pick.actualPoints);

        let ghostCyclist: { name: string; roundNum: number; points: number } | null = null;
        for (let i = 0; i < roundPool.length; i++) {
          const candidate = roundPool[i];
          if (candidate.roundNum <= pick.roundNum && !usedCyclists.has(candidate.name)) {
            ghostCyclist = candidate;
            break;
          }
        }

        if (ghostCyclist) {
          usedCyclists.add(ghostCyclist.name);
        }

        if (!playerPicks[pick.jugador]) {
          playerPicks[pick.jugador] = [];
        }

        playerPicks[pick.jugador].push({
          original: pick.name,
          pickNumber: pick.pickNumber,
          ghost: ghostCyclist ? ghostCyclist.name : "?",
          ghostPoints: ghostCyclist ? ghostCyclist.points : 0,
          ghostIsFreeAgent: ghostCyclist ? !pickByName.has(ghostCyclist.name) : false,
          originalPoints: pick.actualPoints,
          round: pick.round,
          missedOpportunities,
        });
      });
    } else {
      const draftedCyclistsSet = new Set<string>();

      allPicks.forEach((pick, index) => {
        draftedCyclistsSet.add(pick.name);

        const missedOpportunities = buildMissedOpportunities(draftedCyclistsSet, pick.actualPoints);

        const ghostCyclist = eligibleCyclists[index];

        if (!playerPicks[pick.jugador]) {
          playerPicks[pick.jugador] = [];
        }

        playerPicks[pick.jugador].push({
          original: pick.name,
          pickNumber: pick.pickNumber,
          ghost: ghostCyclist ? ghostCyclist.name : "?",
          ghostPoints: ghostCyclist ? ghostCyclist.points : 0,
          ghostIsFreeAgent: ghostCyclist ? ghostCyclist.isFreeAgent : false,
          originalPoints: pick.actualPoints,
          round: pick.round,
          missedOpportunities,
        });
      });
    }

    const results: any[] = [];

    for (const [jugador, picks] of Object.entries(playerPicks)) {
      let ghostPoints = 0;
      let actualTeamPoints = 0;

      for (const pick of picks) {
        actualTeamPoints += pick.originalPoints;
        ghostPoints += pick.ghostPoints;
      }

      const teamName = playerTeamMap[jugador] || jugador;
      const order = playerOrderMap[jugador] || "?";

      picks.sort((a, b) => a.pickNumber - b.pickNumber);

      results.push({
        jugador,
        teamName: `${teamName} [#${order}]`,
        actualTeamPoints,
        ghostPoints,
        diff: ghostPoints - actualTeamPoints,
        ghostRoster: picks,
      });
    }

    return results.sort((a, b) => b.diff - a.diff);
  }, [eleccionesData, cyclistMetadata, playerTeamMap, playerOrderMap, mode, includeFreeAgents]);
}
