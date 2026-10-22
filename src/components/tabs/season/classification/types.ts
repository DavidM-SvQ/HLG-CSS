export type ClassificationViewMode = "leaderboard" | "chart";
export type ClassificationTableDensity = "compact" | "comfortable";

export interface EnrichedTeam {
  nombreEquipo: string;
  jugador?: string;
  orden?: string | number;
  puntos: number;
  currentPos: number;
  draftOrder: number;
  diff: number;
  gapWithLeader: number;
  percentageOfLeader: number;
  victorias: number;
  displayName: string;
  [key: string]: any;
}

export interface ChartTeamItem extends EnrichedTeam {
  chartLabel: string;
}
