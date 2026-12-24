export type RecapMode = "season" | "race";

export type RecapAspectFormat = "landscape" | "story";

export type RecapSlideTheme =
  | "yellow"
  | "pink"
  | "emerald"
  | "crimson"
  | "sky"
  | "carbon";

export type RecapSlideKind =
  | "cover"
  | "podium"
  | "mvp"
  | "specialties"
  | "surprises"
  | "spotlight"
  | "race-stages";

export interface RecapMetricItem {
  label: string;
  value: string;
  sublabel?: string;
  accent?: "amber" | "sky" | "emerald" | "rose" | "pink" | "neutral";
}

export interface RecapRankedItem {
  rank: number;
  name: string;
  subtitle: string;
  value: string;
  delta?: string;
  ratio?: number; // 0..100 for bar visualization
  isHighlighted?: boolean;
  meta?: string;
}

export interface RecapSpecialtyItem {
  id: string;
  title: string;
  leader: string;
  value: string;
  detail: string;
  icon: "jersey-yellow" | "jersey-pink" | "jersey-red" | "jersey-green" | "mountain" | "flag" | "trophy-gold";
}

export interface RecapSurpriseItem {
  id: string;
  kicker: string;
  title: string;
  value: string;
  detail: string;
  icon: "star" | "lightning" | "lantern" | "crown" | "flag";
  tone: "amber" | "emerald" | "sky" | "rose";
}

export interface RecapSpotlightData {
  subjectName: string;
  subjectSubtitle: string;
  archetype: string;
  archetypeNote: string;
  headlineMetric: {
    label: string;
    value: string;
    context: string;
  };
  stats: RecapMetricItem[];
  highlights: Array<{ label: string; value: string; detail?: string }>;
}

export interface RecapSlide {
  id: string;
  chapter: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  kind: RecapSlideKind;
  theme: RecapSlideTheme;
  footerTag: string;
  cover?: {
    eyebrow: string;
    heroValue: string;
    heroLabel: string;
    leaderName: string;
    leaderValue: string;
    progressPct?: number;
    progressText?: string;
    metrics: RecapMetricItem[];
  };
  podium?: {
    topThree: RecapRankedItem[];
    rest: RecapRankedItem[];
    footnote?: string;
  };
  mvp?: {
    featured: RecapRankedItem;
    runnersUp: RecapRankedItem[];
    footnote?: string;
  };
  specialties?: {
    items: RecapSpecialtyItem[];
    footnote?: string;
  };
  surprises?: {
    items: RecapSurpriseItem[];
  };
  raceStages?: {
    modeLabel: string;
    items: Array<{
      stage: string;
      winner: string;
      points: string;
      topCyclist?: string;
    }>;
    dominantTeam?: {
      name: string;
      wins: number;
      detail: string;
    };
  };
  spotlight?: RecapSpotlightData;
}

export interface RecapDeckPayload {
  mode: RecapMode;
  title: string;
  contextLabel: string;
  fileSlug: string;
  slides: RecapSlide[];
  whatsappText: string;
  availableManagers?: string[];
  activeManager?: string | null;
}
