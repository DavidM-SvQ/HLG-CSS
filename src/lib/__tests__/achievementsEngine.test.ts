import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENT_DEFINITIONS,
  computeLeagueAchievements,
} from "../achievements/achievementsEngine";
import {
  cloneDefaultAchievementsCriteria,
  getRarityFromXp,
  RARITY_XP_BANDS,
  suggestPrestigeFromHolders,
} from "../achievements/achievementsConfig";
import { computeSeasonData } from "../computations/computeSeasonData";

describe("achievementsConfig helpers", () => {
  it("keeps 20 achievement definitions across all 4 categories", () => {
    expect(ACHIEVEMENT_DEFINITIONS).toHaveLength(20);
    const ids = new Set(ACHIEVEMENT_DEFINITIONS.map((d) => d.id));
    expect(ids.size).toBe(20);
    expect(ids.has("acierto_draft")).toBe(true);
    expect(ids.has("superviviente_asfalto")).toBe(false);
  });

  it("maps XP values consistently to rarity bands", () => {
    expect(getRarityFromXp(RARITY_XP_BANDS.legendary.defaultXp)).toBe("legendary");
    expect(getRarityFromXp(85)).toBe("legendary");
    expect(getRarityFromXp(84)).toBe("epic");
    expect(getRarityFromXp(50)).toBe("epic");
    expect(getRarityFromXp(49)).toBe("rare");
    expect(getRarityFromXp(30)).toBe("rare");
    expect(getRarityFromXp(29)).toBe("common");
    expect(getRarityFromXp(0)).toBe("common");
  });

  it("suggests realistic prestige tiers based on percentage of holders", () => {
    expect(suggestPrestigeFromHolders(0, 16)?.rarity).toBe("legendary");
    expect(suggestPrestigeFromHolders(1, 16)?.rarity).toBe("legendary");
    expect(suggestPrestigeFromHolders(4, 16)?.rarity).toBe("epic"); // 25%
    expect(suggestPrestigeFromHolders(8, 16)?.rarity).toBe("rare"); // 50%
    expect(suggestPrestigeFromHolders(13, 16)?.rarity).toBe("common"); // 81%
    expect(suggestPrestigeFromHolders(2, 0)).toBeNull();
  });
});

describe("computeLeagueAchievements", () => {
  const elecciones = [
    { Ciclista: "Rider 1", Nombre_TG: "Ana", Nombre_Equipo: "Team Ana", Edad: "24", Ronda: "1" },
    { Ciclista: "Rider 2", Nombre_TG: "Luis", Nombre_Equipo: "Team Luis", Edad: "30", Ronda: "1" },
    { Ciclista: "Rider 3", Nombre_TG: "Ana", Nombre_Equipo: "Team Ana", Edad: "23", Ronda: "2" },
    { Ciclista: "Rider 4", Nombre_TG: "Luis", Nombre_Equipo: "Team Luis", Edad: "31", Ronda: "2" },
  ];

  const computed = computeSeasonData({
    equipos: [{ "EQUIPO COMPLETO": "UAE", "EQUIPO BREVE": "UAD" }],
    carreras: [
      { Carrera: "Tour de France", Categoría: "WT.A", Fecha: "05/07/2026" },
      { Carrera: "Milano-Sanremo", Categoría: "WT.B", Fecha: "21/03/2026" },
    ],
    ciclistas: [
      { Ciclista: "Rider 1", Pais: "SLO", Equipo: "UAE" },
      { Ciclista: "Rider 2", Pais: "BEL", Equipo: "UAE" },
      { Ciclista: "Rider 3", Pais: "ESP", Equipo: "UAE" },
      { Ciclista: "Rider 4", Pais: "FRA", Equipo: "UAE" },
    ],
    elecciones,
    puntos: [
      { Categoría: "WT.A", Tipo: "CG", Posición: "1", Puntos: "300" },
      { Categoría: "WT.A", Tipo: "CG", Posición: "2", Puntos: "150" },
      { Categoría: "WT.B", Tipo: "Clásica", Posición: "1", Puntos: "200" },
      { Categoría: "WT.B", Tipo: "Clásica", Posición: "2", Puntos: "100" },
    ],
    resultados: [
      { Fecha: "21/03/2026", Carrera: "Milano-Sanremo", Tipo: "Clásica", Posición: "1", Ciclista: "Rider 1" },
      { Fecha: "21/03/2026", Carrera: "Milano-Sanremo", Tipo: "Clásica", Posición: "2", Ciclista: "Rider 2" },
      { Fecha: "26/07/2026", Carrera: "Tour de France", Tipo: "CG", Posición: "1", Ciclista: "Rider 3" },
      { Fecha: "26/07/2026", Carrera: "Tour de France", Tipo: "CG", Posición: "2", Ciclista: "Rider 2" },
    ],
  });

  it("awards Maillot Amarillo, Monument winner, and Draft accuracy correctly", () => {
    const report = computeLeagueAchievements({
      season: "2026",
      elecciones,
      leaderboard: computed.leaderboard,
      uniqueRaces: computed.uniqueRaces,
      raceWinners: computed.raceWinners,
      cyclistMetadata: computed.cyclistMetadata,
      playerByCyclist: computed.playerByCyclist,
      cyclistRoundMap: computed.cyclistRoundMap,
      raceCategoryByName: computed.raceCategoryByName,
      globalTeamWinsCount: computed.globalTeamWinsCount,
      globalTeamPartialWinsCount: computed.globalTeamPartialWinsCount,
    });

    expect(report.profiles).toHaveLength(2);
    const anaProfile = report.profiles.find((p) => p.teamName === "Team Ana")!;
    const luisProfile = report.profiles.find((p) => p.teamName === "Team Luis")!;

    const anaUnlocked = new Set(
      anaProfile.achievements.filter((a) => a.unlocked).map((a) => a.id)
    );
    const luisUnlocked = new Set(
      luisProfile.achievements.filter((a) => a.unlocked).map((a) => a.id)
    );

    // Ana has 500 pts (#1), won both Milano-Sanremo and Tour de France, 2/2 (100%) drafted riders scored
    expect(anaUnlocked.has("maillot_amarillo")).toBe(true);
    expect(anaUnlocked.has("conquistador_monumentos")).toBe(true);
    expect(anaUnlocked.has("acierto_draft")).toBe(true);

    // Luis is #2 (250 pts), 1/2 (50%) drafted riders scored
    expect(luisUnlocked.has("maillot_amarillo")).toBe(false);
    expect(luisUnlocked.has("sube_al_cajon")).toBe(true);
    expect(luisUnlocked.has("acierto_draft")).toBe(false);
  });

  it("respects custom threshold overrides and disabled achievements", () => {
    const custom = cloneDefaultAchievementsCriteria();
    custom.club_puntos = { ...custom.club_puntos, minPoints: 400 };
    custom.maillot_amarillo = { ...custom.maillot_amarillo, enabled: false };

    const report = computeLeagueAchievements({
      season: "2026",
      elecciones,
      leaderboard: computed.leaderboard,
      uniqueRaces: computed.uniqueRaces,
      raceWinners: computed.raceWinners,
      cyclistMetadata: computed.cyclistMetadata,
      playerByCyclist: computed.playerByCyclist,
      cyclistRoundMap: computed.cyclistRoundMap,
      raceCategoryByName: computed.raceCategoryByName,
      globalTeamWinsCount: computed.globalTeamWinsCount,
      globalTeamPartialWinsCount: computed.globalTeamPartialWinsCount,
      criteria: custom,
      includeDisabled: false,
    });

    expect(report.definitions.some((d) => d.id === "maillot_amarillo")).toBe(false);
    const anaClub = report.profiles
      .find((p) => p.teamName === "Team Ana")!
      .achievements.find((a) => a.id === "club_puntos");
    expect(anaClub?.unlocked).toBe(true);
  });
});
