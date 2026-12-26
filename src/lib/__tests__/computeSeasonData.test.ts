import { describe, expect, it } from "vitest";
import { computeSeasonData, type ComputeSeasonInput } from "../computations/computeSeasonData";

function createSampleSeasonInput(): ComputeSeasonInput {
  return {
    equipos: [
      { "EQUIPO COMPLETO": "UAE Team Emirates", "EQUIPO BREVE": "UAD" },
      { "EQUIPO COMPLETO": "Team Visma", "EQUIPO BREVE": "TVL" },
      { "EQUIPO COMPLETO": "Soudal Quick-Step", "EQUIPO BREVE": "SOQ" },
    ],
    carreras: [
      { Carrera: "Tour de France", Categoría: "WT.A", Fecha: "05/07/2026" },
      { Carrera: "Milano-Sanremo", Categoría: "WT.B", Fecha: "21/03/2026" },
    ],
    ciclistas: [
      {
        Ciclista: "Tadej Pogacar",
        Pais: "SLO",
        Equipo: "UAE Team Emirates",
        URL: "https://firstcycling.com/rider.php?r=44097",
      },
      {
        Ciclista: "Jonas Vingegaard",
        Pais: "DEN",
        Equipo: "Team Visma",
        URL: "https://firstcycling.com/rider.php?r=39148",
      },
      {
        Ciclista: "Remco Evenepoel",
        Pais: "BEL",
        Equipo: "Soudal Quick-Step",
      },
      {
        Ciclista: "Rider Libre",
        Pais: "ESP",
        Equipo: "UAE Team Emirates",
      },
    ],
    elecciones: [
      {
        Ciclista: "Tadej Pogacar",
        Nombre_TG: "Manager A",
        Nombre_Equipo: "Equipo Alfa",
        Edad: "27",
        Ronda: "1",
        País: "SLO",
      },
      {
        Ciclista: "Jonas Vingegaard",
        Nombre_TG: "Manager B",
        Nombre_Equipo: "Equipo Beta",
        Edad: "29",
        Ronda: "1",
        País: "DEN",
      },
      {
        Ciclista: "Remco Evenepoel",
        Nombre_TG: "Manager B",
        Nombre_Equipo: "Equipo Beta",
        Edad: "26",
        Ronda: "2",
        País: "BEL",
      },
    ],
    puntos: [
      { Categoría: "WT.A", Tipo: "Etapa", Posición: "1", Puntos: "50" },
      { Categoría: "WT.A", Tipo: "Etapa", Posición: "2", Puntos: "30" },
      { Categoría: "WT.A", Tipo: "CG", Posición: "1", Puntos: "200" },
      { Categoría: "WT.A", Tipo: "CG", Posición: "2", Puntos: "140" },
      { Categoría: "WT.B", Tipo: "Clasificación Final", Posición: "1", Puntos: "100" },
      { Categoría: "WT.B", Tipo: "Clasificación Final", Posición: "2", Puntos: "70" },
    ],
    resultados: [
      // Milano-Sanremo (One-day classic with Final classification)
      {
        Fecha: "21/03/2026",
        Carrera: "Milano-Sanremo",
        Tipo: "Clasificación Final",
        Etapa: "1",
        Posición: "1",
        Nacido: "1998",
        Ciclista: "Tadej Pogacar",
        Equipo: "UAE Team Emirates",
        País: "SLO",
      },
      {
        Fecha: "21/03/2026",
        Carrera: "Milano-Sanremo",
        Tipo: "Clasificación Final",
        Etapa: "1",
        Posición: "2",
        Nacido: "2000",
        Ciclista: "Remco Evenepoel",
        Equipo: "Soudal Quick-Step",
        País: "BEL",
      },
      // Tour de France Stage 1
      {
        Fecha: "05/07/2026",
        Carrera: "Tour de France",
        Tipo: "Etapa",
        Etapa: "1",
        Posición: "1",
        Nacido: "1996",
        Ciclista: "Jonas Vingegaard",
        Equipo: "Team Visma",
        País: "DEN",
      },
      {
        Fecha: "05/07/2026",
        Carrera: "Tour de France",
        Tipo: "Etapa",
        Etapa: "1",
        Posición: "2",
        Nacido: "1998",
        Ciclista: "Tadej Pogacar",
        Equipo: "UAE Team Emirates",
        País: "SLO",
      },
      // Tour de France Final GC
      {
        Fecha: "26/07/2026",
        Carrera: "Tour de France",
        Tipo: "CG",
        Etapa: "CG",
        Posición: "1",
        Nacido: "1996",
        Ciclista: "Jonas Vingegaard",
        Equipo: "Team Visma",
        País: "DEN",
      },
      {
        Fecha: "26/07/2026",
        Carrera: "Tour de France",
        Tipo: "CG",
        Etapa: "CG",
        Posición: "2",
        Nacido: "1998",
        Ciclista: "Tadej Pogacar",
        Equipo: "UAE Team Emirates",
        País: "SLO",
      },
      // Retired rider should not score points
      {
        Fecha: "26/07/2026",
        Carrera: "Tour de France",
        Tipo: "CG",
        Etapa: "CG",
        Posición: "DNF",
        Nacido: "2000",
        Ciclista: "Remco Evenepoel",
        Equipo: "Soudal Quick-Step",
        País: "BEL",
      },
      // Undrafted rider finishing 1st in stage 2 should be routed to No Draft
      {
        Fecha: "06/07/2026",
        Carrera: "Tour de France",
        Tipo: "Etapa",
        Etapa: "2",
        Posición: "1",
        Nacido: "1999",
        Ciclista: "Rider Libre",
        Equipo: "UAE Team Emirates",
        País: "ESP",
      },
    ],
  };
}

describe("computeSeasonData", () => {
  it("computes accurate team totals, leaderboard ordering, and race winners", () => {
    const result = computeSeasonData(createSampleSeasonInput());

    // Manager A (Equipo Alfa): Pogacar -> 100 (MSR) + 30 (TDF st1) + 140 (TDF GC) = 270
    // Manager B (Equipo Beta): Remco 70 (MSR) + Jonas 50 (TDF st1) + 200 (TDF GC) = 320
    const alfa = result.leaderboard.find((p) => p.nombreEquipo === "Equipo Alfa");
    const beta = result.leaderboard.find((p) => p.nombreEquipo === "Equipo Beta");

    expect(beta).toBeDefined();
    expect(alfa).toBeDefined();
    expect(beta!.puntos).toBe(320);
    expect(alfa!.puntos).toBe(270);

    // Undrafted rider ("Rider Libre") scores 50 pts in cyclistMetadata & assignedPointsLog without creating a fake team
    expect(result.cyclistMetadata["Rider Libre"]?.puntosTotales).toBe(50);
    expect(result.playerByCyclist["Rider Libre"]).toBeUndefined();

    // Equipo Beta leads over Equipo Alfa
    expect(result.leaderboard[0].nombreEquipo).toBe("Equipo Beta");
    expect(result.leaderboard[1].nombreEquipo).toBe("Equipo Alfa");

    // Race winners: Milano-Sanremo -> Equipo Alfa (100 vs 70); Tour de France -> Equipo Beta (250 vs 170)
    expect(result.raceWinners["Milano-Sanremo"]).toBe("Equipo Alfa");
    expect(result.raceWinners["Tour de France"]).toBe("Equipo Beta");
    expect(result.globalTeamWinsCount["Equipo Alfa"]).toBe(1);
    expect(result.globalTeamWinsCount["Equipo Beta"]).toBe(1);
  });

  it("populates cyclistMetadata with FirstCycling portraits, draft rounds, team codes, and victories", () => {
    const result = computeSeasonData(createSampleSeasonInput());

    const pogacar = result.cyclistMetadata["Tadej Pogacar"];
    expect(pogacar).toBeDefined();
    expect(pogacar.equipoBreve).toBe("UAD");
    expect(pogacar.ronda).toBe("01");
    expect(pogacar.eleccion).toBe(1);
    expect(pogacar.fcId).toBe("44097");
    expect(pogacar.victorias).toBe(1); // 1st in Milano-Sanremo
    expect(pogacar.carrerasDisputadas).toBe(2);

    const jonas = result.cyclistMetadata["Jonas Vingegaard"];
    expect(jonas.victorias).toBe(2); // Stage 1 + Final GC
    expect(jonas.equipoBreve).toBe("TVL");
    expect(result.playerByCyclist["Jonas Vingegaard"]).toBe("Manager B");
    expect(result.teamToPlayerMap["Equipo Beta"]).toBe("Manager B");
  });

  it("awards 0 points for retired positions (DNF) without logging them as unassigned rules", () => {
    const result = computeSeasonData(createSampleSeasonInput());
    const remcoDetails = result.leaderboard
      .find((p) => p.nombreEquipo === "Equipo Beta")!
      .detalles.filter((d) => d.ciclista === "Remco Evenepoel");

    const scoringDetails = remcoDetails.filter((d) => d.puntosObtenidos > 0);
    const dnfDetail = remcoDetails.find((d) => d.posicion === "DNF");

    expect(scoringDetails).toHaveLength(1);
    expect(scoringDetails[0].carrera).toBe("Milano-Sanremo");
    expect(scoringDetails[0].puntosObtenidos).toBe(70);
    expect(dnfDetail?.puntosObtenidos).toBe(0);
    expect(
      result.unassignedPointsLog.some((u) => u.ciclista === "Remco Evenepoel" && u.posicion === "DNF")
    ).toBe(false);
  });
});
