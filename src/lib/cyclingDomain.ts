/**
 * Canonical cycling domain utilities:
 * - Race name normalization & comparison
 * - Grand Tour detection (Giro, Tour, Vuelta)
 * - Monument detection (Sanremo, Flandes, Roubaix, Lieja, Lombardia)
 * - Retired position classification (DNF, DNS, OTL, DSQ, OOT)
 */

export type GrandTourKey = "giro" | "tour" | "vuelta";
export type MonumentKey = "sanremo" | "flandes" | "roubaix" | "lieja" | "lombardia";

export interface GrandTourInfo {
  key: GrandTourKey;
  canonicalName: string;
}

export interface MonumentInfo {
  key: MonumentKey;
  canonicalName: string;
}

export const RETIRED_POSITIONS = new Set(["DNF", "DNS", "OTL", "DSQ", "OOT"]);

export function isRetiredPosition(pos: string | number | undefined | null): boolean {
  if (pos === undefined || pos === null) return false;
  return RETIRED_POSITIONS.has(String(pos).trim().toUpperCase());
}

const stripDiacriticsLower = (value: string): string =>
  (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export const IGNORED_CYCLIST_NAMES = new Set([
  "anulado",
  "anulada",
  "cancelado",
  "cancelada",
  "carrera anulada",
  "carrera cancelada",
  "suspendido",
  "suspendida",
]);

export function isIgnoredCyclistName(name: string | undefined | null): boolean {
  if (!name) return false;
  const cleaned = stripDiacriticsLower(String(name)).replace(/\s+/g, " ");
  return IGNORED_CYCLIST_NAMES.has(cleaned);
}

const basicAlphaNumNorm = (value: string): string =>
  stripDiacriticsLower(value).replace(/[^a-z0-9.]/g, "");

const raceNameNormCache: Record<string, string> = {};

export const normalizeRaceName = (race: string): string => {
  if (!race) return "";
  if (raceNameNormCache[race] !== undefined) return raceNameNormCache[race];

  let clean = stripDiacriticsLower(race).replace(/[^a-z0-9]/g, "");

  // Strip leading articles
  if (clean.startsWith("la")) clean = clean.substring(2);
  else if (clean.startsWith("el")) clean = clean.substring(2);
  else if (clean.startsWith("le")) clean = clean.substring(2);
  else if (clean.startsWith("il")) clean = clean.substring(2);
  else if (clean.startsWith("the")) clean = clean.substring(3);

  let result = clean;

  // Canonical Grand Tours & Major WorldTour Races
  if (
    clean.includes("vueltaespana") ||
    clean.includes("vueltacliclistaaespana") ||
    clean.includes("vueltaciclistaaespana") ||
    clean.includes("vueltaspain") ||
    clean.includes("vueltaaespana") ||
    (clean.includes("vuelta") && (clean.includes("espana") || clean.includes("spain"))) ||
    clean === "vuelta"
  ) {
    result = "vuelta a espana";
  } else if (
    clean.includes("tourdefrance") ||
    clean.includes("tourdefrancia") ||
    clean.includes("letourdefrance") ||
    clean === "tour" ||
    clean === "letour" ||
    clean.includes("tourfrance")
  ) {
    result = "tour de france";
  } else if (
    clean.includes("giroditalia") ||
    clean.includes("girodeitalia") ||
    clean.includes("girodiitalia") ||
    clean === "giro" ||
    clean === "ilgiro" ||
    clean.includes("giroitalia")
  ) {
    result = "giro d italia";
  } else if (clean.includes("parisnice") || clean.includes("parisniza")) {
    result = "paris niza";
  } else if (clean.includes("tirrenoadriatico")) {
    result = "tirreno adriatico";
  } else if (clean.includes("itzulia") || clean.includes("paisvasco")) {
    result = "itzulia";
  } else if (clean.includes("catalunya") || clean.includes("cataluna")) {
    result = "volta a catalunya";
  } else if (clean.includes("romandie") || clean.includes("romandia")) {
    result = "tour de romandie";
  } else if (clean.includes("dauphine") || clean.includes("delfinado")) {
    result = "criterium du dauphine";
  } else if (clean.includes("suisse") || clean.includes("suiza")) {
    result = "tour de suisse";
  } else if (clean.includes("pologne") || clean.includes("polonia")) {
    result = "tour de pologne";
  } else if (clean.includes("milanosanremo") || clean.includes("milansanremo")) {
    result = "milano sanremo";
  } else if (clean.includes("flandes") || clean.includes("flandres") || clean.includes("vlaanderen")) {
    result = "tour de flandes";
  } else if (clean.includes("roubaix")) {
    result = "paris roubaix";
  } else if (clean.includes("lieja") || clean.includes("liege")) {
    result = "lieja bastona lieja";
  } else if (clean.includes("lombardia")) {
    result = "il lombardia";
  } else if (clean.includes("amstel")) {
    result = "amstel gold race";
  } else if (clean.includes("flechavalona") || clean.includes("flechewallonne")) {
    result = "flecha valona";
  } else if (clean.includes("sansebastian") || clean.includes("klasikoa")) {
    result = "clasica san sebastian";
  }

  raceNameNormCache[race] = result;
  return result;
};

const sameRaceCache: Record<string, boolean> = {};

export const isSameRace = (raceA: string, raceB: string): boolean => {
  if (!raceA || !raceB) return false;
  if (raceA === raceB) return true;

  const key1 = `${raceA}###${raceB}`;
  if (sameRaceCache[key1] !== undefined) return sameRaceCache[key1];

  if (raceA.trim().toLowerCase() === raceB.trim().toLowerCase()) {
    sameRaceCache[key1] = true;
    return true;
  }

  const normA = normalizeRaceName(raceA);
  const normB = normalizeRaceName(raceB);
  if (normA === normB) {
    sameRaceCache[key1] = true;
    return true;
  }

  const rawA = basicAlphaNumNorm(raceA);
  const rawB = basicAlphaNumNorm(raceB);
  if (rawA === rawB) {
    sameRaceCache[key1] = true;
    return true;
  }

  // Substring fallback if both long enough
  if (rawA.length > 5 && rawB.length > 5) {
    if (rawA.includes(rawB) || rawB.includes(rawA)) {
      sameRaceCache[key1] = true;
      return true;
    }
    if (normA.length > 5 && normB.length > 5) {
      if (normA.includes(normB) || normB.includes(normA)) {
        sameRaceCache[key1] = true;
        return true;
      }
    }
  }

  sameRaceCache[key1] = false;
  return false;
};

export const getGrandTourInfo = (raceName: string): GrandTourInfo | null => {
  const clean = stripDiacriticsLower(raceName);
  if (!clean) return null;

  // Giro d'Italia strictly (exclude Sardegna, Trentino, Sicilia, Next Gen, etc.)
  const isGiro =
    (clean.includes("giro d'italia") ||
      clean.includes("giro de italia") ||
      clean.includes("giro d italia") ||
      clean.includes("giro ditalia") ||
      clean === "giro") &&
    !clean.includes("sardegna") &&
    !clean.includes("emilia") &&
    !clean.includes("trentino") &&
    !clean.includes("sicilia") &&
    !clean.includes("toscana") &&
    !clean.includes("appennino") &&
    !clean.includes("veneto") &&
    !clean.includes("friuli") &&
    !clean.includes("valle") &&
    !clean.includes("baby") &&
    !clean.includes("next gen");

  if (isGiro) {
    return { key: "giro", canonicalName: "Giro d'Italia" };
  }

  // Tour de France strictly (exclude Tour de Suisse, Romandie, Pologne, etc.)
  const isTour =
    (clean.includes("tour de france") ||
      clean.includes("tour de francia") ||
      clean === "tour") &&
    !clean.includes("suisse") &&
    !clean.includes("suiza") &&
    !clean.includes("romandie") &&
    !clean.includes("romandia") &&
    !clean.includes("pologne") &&
    !clean.includes("polonia") &&
    !clean.includes("down under") &&
    !clean.includes("benelux") &&
    !clean.includes("alps") &&
    !clean.includes("alpes") &&
    !clean.includes("britain") &&
    !clean.includes("oman") &&
    !clean.includes("flanders") &&
    !clean.includes("flandes") &&
    !clean.includes("l'avenir") &&
    !clean.includes("avenir") &&
    !clean.includes("vallee");

  if (isTour) {
    return { key: "tour", canonicalName: "Tour de France" };
  }

  // Vuelta a España strictly (exclude regional Vueltas & Femenina)
  const isVuelta =
    (clean.includes("vuelta a espana") ||
      clean.includes("vuelta ciclista a espana") ||
      clean.includes("la vuelta a espana") ||
      clean === "la vuelta" ||
      clean === "vuelta" ||
      clean === "vuelta espana") &&
    !clean.includes("murcia") &&
    !clean.includes("burgos") &&
    !clean.includes("andaluc") &&
    !clean.includes("pais vasco") &&
    !clean.includes("valenciana") &&
    !clean.includes("asturias") &&
    !clean.includes("leon") &&
    !clean.includes("castilla") &&
    !clean.includes("rioja") &&
    !clean.includes("madrid") &&
    !clean.includes("mallorca") &&
    !clean.includes("aragon") &&
    !clean.includes("catalun") &&
    !clean.includes("san juan") &&
    !clean.includes("algarve") &&
    !clean.includes("portugal") &&
    !clean.includes("colombia") &&
    !clean.includes("tachira") &&
    !clean.includes("venezuela") &&
    !clean.includes("femenina") &&
    !clean.includes("espana f") &&
    !clean.includes("comunidad");

  if (isVuelta) {
    return { key: "vuelta", canonicalName: "Vuelta a España" };
  }

  return null;
};

export const getGrandTourKey = (raceName: string): GrandTourKey | null =>
  getGrandTourInfo(raceName)?.key || null;

export const isGrandTour = (raceName: string): boolean =>
  getGrandTourInfo(raceName) !== null;

export const getMonumentInfo = (
  raceName: string,
  _category: string = ""
): MonumentInfo | null => {
  const clean = stripDiacriticsLower(raceName);
  if (!clean) return null;

  if (clean.includes("a traves") || clean.includes("dwars")) return null;
  if (
    clean.includes("milano-sanremo") ||
    clean.includes("milano - sanremo") ||
    clean.includes("san remo") ||
    clean.includes("sanremo")
  ) {
    return { key: "sanremo", canonicalName: "Milano-Sanremo" };
  }
  if (
    clean.includes("ronde van vlaanderen") ||
    clean.includes("flandes") ||
    clean.includes("vlaanderen") ||
    clean.includes("flanders")
  ) {
    return { key: "flandes", canonicalName: "Tour de Flandes" };
  }
  if (
    clean.includes("paris-roubaix") ||
    clean.includes("paris - roubaix") ||
    clean.includes("roubaix")
  ) {
    return { key: "roubaix", canonicalName: "Paris-Roubaix" };
  }
  if (
    clean.includes("liege-bastogne-liege") ||
    clean.includes("lieja-bastona-lieja") ||
    clean.includes("lieja") ||
    clean.includes("liege")
  ) {
    return { key: "lieja", canonicalName: "Liège-Bastogne-Liège" };
  }
  if (clean.includes("lombardia") || clean.includes("lombard")) {
    return { key: "lombardia", canonicalName: "Il Lombardia" };
  }
  return null;
};

export const getMonumentKey = (
  raceName: string,
  category: string = ""
): MonumentKey | null => getMonumentInfo(raceName, category)?.key || null;

export const isMonument = (raceName: string, category: string = ""): boolean =>
  getMonumentInfo(raceName, category) !== null;
