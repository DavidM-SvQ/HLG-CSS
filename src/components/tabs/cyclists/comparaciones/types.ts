import { AppState, CyclistMetadata, PlayerScore } from "../../../../lib/types";
import { getMonthIndexFromDate } from "../../../../lib/data-processing";

export interface CyclistComparisonInfo {
  name: string;
  puntos: number;
  victorias: number;
  carreras: number;
  dias: number;
  proTeam: string;
  fantasyTeam: string;
  jugador: string;
  flag: string;
  ronda: string;
  nacido: string;
  foto: string;
}

export interface CyclistRadarMetric {
  metric: string;
  rawA: number;
  rawB: number;
  valA: number;
  valB: number;
  unit: string;
}

export interface CyclistMonthlyData {
  monthIndex: number;
  month: string;
  monthFull: string;
  ptsA: number;
  ptsB: number;
  diffMonth: number;
  cumA: number;
  cumB: number;
  diffCum: number;
  winner: "A" | "B" | "TIE";
}

export interface CyclistCategoryData {
  cat: string;
  ptsA: number;
  ptsB: number;
  racesCountA: number;
  racesCountB: number;
}

export interface CyclistRaceBreakdownItem {
  carrera: string;
  categoria: string;
  fecha: string;
  ptsA: number;
  ptsB: number;
  bestPosA: string;
  bestPosB: string;
  ranA: boolean;
  ranB: boolean;
  diff: number;
  cumulativeDiff: number;
  ranTogether: boolean;
  winner: "A" | "B" | "TIE";
}

export interface CyclistDuelosStats {
  totalJuntos: number;
  racesTogether: CyclistRaceBreakdownItem[];
  neitherScoredCount: number;
  scoredCount: number;
  winsA: number;
  winsB: number;
  tiesWithPoints: number;
  onlyRanA: number;
  onlyRanB: number;
}

export interface CyclistComparacionesProps {
  files: AppState;
  cyclistMetadata?: Record<string, CyclistMetadata>;
  playerByCyclist?: Record<string, string>;
  playerTeamMap?: Record<string, string>;
  cyclistRoundMap?: Record<string, string>;
  leaderboard?: PlayerScore[];
}

export const monthsFullNames = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

export const monthsShortNames = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"
];

export const getMonthIndexFromDateStr = (dateStr?: string, raceName?: string): number => {
  const m = getMonthIndexFromDate(dateStr);
  if (m >= 0) return m;
  if (raceName) {
    const lower = raceName.toLowerCase();
    if (lower.includes("tour de france")) return 6; // Julio
    if (lower.includes("giro")) return 4; // Mayo
    if (lower.includes("vuelta")) return 7; // Agosto
  }
  return -1;
};

// Normalize category names and aliases (consistent with team comparison)
export const normalizeCategoryName = (rawCat?: string): string => {
  if (!rawCat) return "Otras / Sin Categoría";
  const s = rawCat.trim();
  const lower = s.toLowerCase();

  if (lower === "mon" || lower === "monumento" || lower === "monumentos") return "Monumentos";
  if (lower.includes("tour de france") || lower === "tour") return "Tour de France";
  if (lower.includes("giro d'italia") || lower === "giro") return "Giro d'Italia";
  if (lower.includes("vuelta a españa") || lower === "vuelta") return "Vuelta a España";
  if (lower.includes("mundial") || lower.includes("world champ")) return "Mundiales";
  if (lower.includes("europeo") || lower.includes("european champ")) return "Europeos";
  if (lower === "uwt" || lower.includes("worldtour") || lower.includes("wt")) return "WorldTour (UWT)";
  if (lower === "pro" || lower.includes("proseries") || lower.includes(".pro") || lower.includes("1.pro") || lower.includes("2.pro")) return "ProSeries (.Pro)";
  if (lower === ".1" || lower.includes("1.1") || lower.includes("2.1")) return "Categoría .1";
  if (lower === ".2" || lower.includes("1.2") || lower.includes("2.2")) return "Categoría .2";

  return s;
};

// Strict ordering required:
// 0: Tour, 1: Giro, 2: Vuelta, 3: Mundiales, 4: Monumentos, 5: Europeos, 6: UWT, 7: Pro, 8: .1, 9: .2
export const getCategoryOrderRank = (catName: string): number => {
  const norm = catName.toLowerCase().trim();
  if (norm.includes("tour") && !norm.includes("worldtour") && !norm.includes("uwt")) return 0;
  if (norm.includes("giro")) return 1;
  if (norm.includes("vuelta")) return 2;
  if (norm.includes("mundial") || norm.includes("world champ")) return 3;
  if (norm.includes("monumento") || norm.includes("monument") || norm === "mon") return 4;
  if (norm.includes("europeo") || norm.includes("european champ")) return 5;
  if (norm.includes("uwt") || norm.includes("worldtour") || norm.includes("wt")) return 6;
  if (norm.includes("pro") || norm.includes("proseries") || norm.includes(".pro")) return 7;
  if (norm.includes(".1")) return 8;
  if (norm.includes(".2")) return 9;
  return 99;
};
