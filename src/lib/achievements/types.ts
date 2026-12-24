export type AchievementRarity = "legendary" | "epic" | "rare" | "common";

export type AchievementCategory =
  | "dominio"
  | "especialidad"
  | "estrategia"
  | "epica";

export type AchievementIconKey =
  | "jersey-yellow"
  | "trophy-gold"
  | "crown"
  | "flag"
  | "jersey-rainbow"
  | "jersey-pink"
  | "mountain"
  | "lightning"
  | "gauge"
  | "bike"
  | "target"
  | "jersey-green"
  | "jersey-white"
  | "cyclist"
  | "star"
  | "fire"
  | "swords"
  | "lantern"
  | "trophy-bronze"
  | "jersey-polka"
  | "draft-grid";

export interface AchievementDefinition {
  id: string;
  title: string;
  shortDesc: string;
  requirement: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  xp: number;
  icon: AchievementIconKey;
}

export interface ManagerAchievementStatus extends AchievementDefinition {
  unlocked: boolean;
  progressPct: number; // 0..100
  currentLabel: string;
  proofText: string;
  holdersCount: number;
  totalManagers: number;
}

export interface ManagerAchievementsProfile {
  managerKey: string;
  teamName: string;
  managerName: string;
  order: string;
  rank: number;
  points: number;
  unlockedCount: number;
  totalCount: number;
  completionPct: number;
  totalXp: number;
  maxXp: number;
  rarityCounts: Record<AchievementRarity, number>;
  collectorTitle: string;
  achievements: ManagerAchievementStatus[];
}

export interface AchievementLeagueStats {
  holdersCount: number;
  totalManagers: number;
  holdersPct: number;
  summaryText: string;
}

export interface LeagueAchievementsReport {
  season: string;
  totalAchievements: number;
  maxPossibleXp: number;
  definitions: AchievementDefinition[];
  profiles: ManagerAchievementsProfile[];
  holdersByAchievement: Record<string, string[]>;
  leagueStatsByAchievement: Record<string, AchievementLeagueStats>;
}
