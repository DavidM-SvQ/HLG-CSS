export interface RaceAnalysisProps {
  raceDataObj: any;
  selectedRace: string;
  leaderboard?: any[];
}

export interface SortedRetiredTeamItem {
  team: string;
  count: number;
}

export interface StageWinnerSummaryItem {
  colName: string;
  colKey: string;
  maxPoints: number;
  winnerTeam: string;
  winnerTeamObj: any;
  topCyclistName?: string;
  topCyclistPoints?: number;
}

export interface RaceTopCyclistItem {
  ciclista?: string;
  nombre?: string;
  equipo?: string;
  proTeam?: string;
  puntos?: number;
  posicion?: string | number;
  [key: string]: any;
}

export interface RaceAnalysisData {
  isFinished: boolean;
  totalTeams: number;
  winnerTeam: any;
  runnerUpTeam: any;
  thirdPlaceTeam: any;
  leadMargin: number;
  totalPointsAwarded: number;
  avgPointsPerTeam: number;
  sortedRetiredTeams: SortedRetiredTeamItem[];
  mostRetiredTeam: string;
  mostRetiredCount: number;
  topCyclists: RaceTopCyclistItem[];
  stageWinnerSummary: StageWinnerSummaryItem[];
  rankedTeams: any[];
  finalColumns: any[];
  retiredCyclists: any[];
  raceCyclists: any[];
  getTeamLabel: (t: any) => string;
}
