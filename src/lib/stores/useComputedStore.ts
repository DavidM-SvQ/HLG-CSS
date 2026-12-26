import { create } from 'zustand';
import {
  AssignedPointLogEntry,
  CyclistMetadata,
  DebugRowSummary,
  PlayerScore,
  UnassignedPointLogEntry,
} from '../types';
import type { LeagueAchievementsReport } from '../achievements/types';

export interface PartialWinsSummary {
  totals: Record<string, number>;
  byRace: Record<string, Record<string, string[]>>;
}

interface ComputedStore {
  isComputing: boolean;
  isComputingAchievements: boolean;
  leaderboard: PlayerScore[];
  raceWinners: Record<string, string>;
  globalTeamWinsCount: Record<string, number>;
  globalTeamPartialWinsCount: PartialWinsSummary;
  uniqueRaces: string[];
  cyclistMetadata: Record<string, CyclistMetadata>;
  playerOrderMap: Record<string, string>;
  playerByCyclist: Record<string, string>;
  playerTeamMap: Record<string, string>;
  teamToPlayerMap: Record<string, string>;
  cyclistRoundMap: Record<string, string>;
  raceCategoryByName: Record<string, string>;
  unassignedPointsLog?: UnassignedPointLogEntry[];
  assignedPointsLog?: AssignedPointLogEntry[];
  debugLastRows?: DebugRowSummary[];
  achievementsReport: LeagueAchievementsReport | null;
  achievementsSignature: string;

  setComputedData: (data: Partial<ComputedStore>) => void;
  setIsComputing: (val: boolean) => void;
  setAchievementsData: (report: LeagueAchievementsReport | null, signature: string) => void;
  setIsComputingAchievements: (val: boolean) => void;
}

export const useComputedStore = create<ComputedStore>((set) => ({
  isComputing: false,
  isComputingAchievements: false,
  leaderboard: [],
  raceWinners: {},
  globalTeamWinsCount: {},
  globalTeamPartialWinsCount: { totals: {}, byRace: {} },
  uniqueRaces: [],
  cyclistMetadata: {},
  playerOrderMap: {},
  playerByCyclist: {},
  playerTeamMap: {},
  teamToPlayerMap: {},
  cyclistRoundMap: {},
  raceCategoryByName: {},
  unassignedPointsLog: [],
  assignedPointsLog: [],
  debugLastRows: [],
  achievementsReport: null,
  achievementsSignature: '',

  setComputedData: (data) => set((state) => ({ ...state, ...data })),
  setIsComputing: (val) => set({ isComputing: val }),
  setAchievementsData: (achievementsReport, achievementsSignature) =>
    set({ achievementsReport, achievementsSignature, isComputingAchievements: false }),
  setIsComputingAchievements: (val) => set({ isComputingAchievements: val }),
}));
