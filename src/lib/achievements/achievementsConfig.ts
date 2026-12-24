import type { ConfigItemRow } from "../types";
import { formatPoints } from "../formatters";
import type { AchievementCategory, AchievementRarity } from "./types";

export const ACHIEVEMENTS_CONFIG_KEY = "achievements_criteria_config";

export interface AchievementCriteriaEntry {
  enabled: boolean;
  title?: string;
  shortDesc?: string;
  category?: AchievementCategory;
  rarity?: AchievementRarity;
  xp: number;
  maxRank?: number;
  minWins?: number;
  minPoints?: number;
  allowLeader?: boolean;
  minMonumentWins?: number;
  minPartials?: number;
  minPct?: number;
  minRaces?: number;
  minRound?: number;
  minVor?: number;
  minRiders?: number;
  maxTopSharePct?: number;
  maxAge?: number;
  minPositions?: number;
  minStreak?: number;
  minNearPodiums?: number;
  minPodiums?: number;
  minDnf?: number;
}

export type AchievementsCriteriaMap = Record<string, AchievementCriteriaEntry>;

export const DEFAULT_ACHIEVEMENTS_CRITERIA: AchievementsCriteriaMap = {
  // 1. DOMINIO (5)
  maillot_amarillo: { enabled: true, xp: 100, maxRank: 1 },
  sube_al_cajon: { enabled: true, xp: 60, maxRank: 3 },
  tricampeon: { enabled: true, xp: 100, minWins: 3 },
  bautismo_victoria: { enabled: true, xp: 20, minWins: 1 },
  club_puntos: { enabled: true, xp: 60, minPoints: 2000 },

  // 2. ESPECIALIDAD (5)
  rey_grandes_vueltas: { enabled: true, xp: 100, minPoints: 1500, allowLeader: true },
  conquistador_monumentos: { enabled: true, xp: 60, minMonumentWins: 1, allowLeader: true },
  rey_clasicas: { enabled: true, xp: 35, minPoints: 500, allowLeader: true },
  cazador_etapas: { enabled: true, xp: 35, minPartials: 10 },
  diesel_incansable: { enabled: true, xp: 35, minPct: 80, minRaces: 5 },

  // 3. DRAFT Y ESTRATEGIA (6)
  ojo_de_lince: { enabled: true, xp: 60, minRound: 6, minVor: 150, allowLeader: true },
  bloque_solido: { enabled: true, xp: 35, minRiders: 10, maxTopSharePct: 25 },
  cantera_de_oro: { enabled: true, xp: 35, minPoints: 600, maxAge: 25, allowLeader: true },
  remontada_epica: { enabled: true, xp: 60, minPositions: 4 },
  superestrella_mvp: { enabled: true, xp: 60, minPoints: 600, allowLeader: true },
  acierto_draft: { enabled: true, xp: 20, minPct: 70, allowLeader: true },

  // 4. ÉPICA Y DRAMA (4)
  explosion_atomica: { enabled: true, xp: 60, minPoints: 350, allowLeader: true },
  racha_imbatible: { enabled: true, xp: 35, minStreak: 6 },
  maldicion_poulidor: { enabled: true, xp: 20, minNearPodiums: 3 },
  habitual_podio: { enabled: true, xp: 35, minPodiums: 5 },
};

export interface CriteriaFieldSpec {
  key: keyof AchievementCriteriaEntry;
  label: string;
  unit?: string;
  type: "number" | "boolean";
  min?: number;
  max?: number;
  step?: number;
}

export const ACHIEVEMENT_FIELD_SPECS: Record<string, CriteriaFieldSpec[]> = {
  maillot_amarillo: [
    { key: "maxRank", label: "Puesto máximo general", unit: "º", type: "number", min: 1, max: 999, step: 1 },
  ],
  sube_al_cajon: [
    { key: "maxRank", label: "Top en la general", unit: "º", type: "number", min: 1, max: 999, step: 1 },
  ],
  tricampeon: [
    { key: "minWins", label: "Mín. carreras ganadas", unit: "vict.", type: "number", min: 1, max: 9999, step: 1 },
  ],
  bautismo_victoria: [
    { key: "minWins", label: "Mín. carreras ganadas", unit: "vict.", type: "number", min: 1, max: 9999, step: 1 },
  ],
  club_puntos: [
    { key: "minPoints", label: "Mín. puntos totales", unit: "pts", type: "number", min: 1, max: 999999, step: 100 },
  ],
  rey_grandes_vueltas: [
    { key: "minPoints", label: "Mín. puntos en GV", unit: "pts", type: "number", min: 1, max: 999999, step: 50 },
    { key: "allowLeader", label: "También si es #1 de la liga en GV", type: "boolean" },
  ],
  conquistador_monumentos: [
    { key: "minMonumentWins", label: "Mín. Monumentos ganados", unit: "vict.", type: "number", min: 1, max: 999, step: 1 },
    { key: "allowLeader", label: "También si lidera el acumulado de Monumentos", type: "boolean" },
  ],
  rey_clasicas: [
    { key: "minPoints", label: "Mín. puntos en Clásicas", unit: "pts", type: "number", min: 1, max: 999999, step: 25 },
    { key: "allowLeader", label: "También si lidera el acumulado de Clásicas", type: "boolean" },
  ],
  cazador_etapas: [
    { key: "minPartials", label: "Mín. triunfos parciales", unit: "parc.", type: "number", min: 1, max: 9999, step: 1 },
  ],
  diesel_incansable: [
    { key: "minPct", label: "% carreras puntuando", unit: "%", type: "number", min: 1, max: 100, step: 5 },
    { key: "minRaces", label: "Mín. carreras disputadas", unit: "carr.", type: "number", min: 1, max: 999, step: 1 },
  ],
  ojo_de_lince: [
    { key: "minRound", label: "A partir de Ronda", unit: "R+", type: "number", min: 1, max: 999, step: 1 },
    { key: "minVor", label: "Mín. VOR sobre mediana", unit: "pts", type: "number", min: 1, max: 999999, step: 10 },
    { key: "allowLeader", label: "También si tiene el mejor VOR de la liga", type: "boolean" },
  ],
  bloque_solido: [
    { key: "minRiders", label: "Mín. ciclistas puntuando", unit: "cicl.", type: "number", min: 1, max: 999, step: 1 },
    { key: "maxTopSharePct", label: "Máx. dependencia del Top 1", unit: "%", type: "number", min: 1, max: 100, step: 1 },
  ],
  cantera_de_oro: [
    { key: "minPoints", label: "Mín. puntos jóvenes", unit: "pts", type: "number", min: 1, max: 999999, step: 25 },
    { key: "maxAge", label: "Edad máxima", unit: "años", type: "number", min: 16, max: 99, step: 1 },
    { key: "allowLeader", label: "También si lidera la clasificación joven", type: "boolean" },
  ],
  remontada_epica: [
    { key: "minPositions", label: "Mín. puestos remontados", unit: "pos.", type: "number", min: 1, max: 999, step: 1 },
  ],
  superestrella_mvp: [
    { key: "minPoints", label: "Mín. puntos de un ciclista", unit: "pts", type: "number", min: 1, max: 999999, step: 25 },
    { key: "allowLeader", label: "También si tiene al ciclista #1 (MVP) de la liga", type: "boolean" },
  ],
  acierto_draft: [
    { key: "minPct", label: "% plantilla Draft puntuando", unit: "%", type: "number", min: 1, max: 100, step: 5 },
    { key: "allowLeader", label: "También si tiene el mejor % de acierto del Draft", type: "boolean" },
  ],
  explosion_atomica: [
    { key: "minPoints", label: "Mín. puntos en una carrera", unit: "pts", type: "number", min: 1, max: 999999, step: 10 },
    { key: "allowLeader", label: "También si tiene el récord de carrera de la liga", type: "boolean" },
  ],
  racha_imbatible: [
    { key: "minStreak", label: "Carreras seguidas puntuando", unit: "carr.", type: "number", min: 1, max: 999, step: 1 },
  ],
  maldicion_poulidor: [
    { key: "minNearPodiums", label: "Mín. puestos 2º o 3º", unit: "pod.", type: "number", min: 1, max: 9999, step: 1 },
  ],
  habitual_podio: [
    { key: "minPodiums", label: "Mín. podios en carreras (Top 3)", unit: "pod.", type: "number", min: 1, max: 9999, step: 1 },
  ],
};

const VALID_CATEGORIES: AchievementCategory[] = [
  "dominio",
  "especialidad",
  "estrategia",
  "epica",
];

const VALID_RARITIES: AchievementRarity[] = [
  "legendary",
  "epic",
  "rare",
  "common",
];

export const RARITY_XP_BANDS: Record<
  AchievementRarity,
  { minXp: number; defaultXp: number; rangeLabel: string }
> = {
  legendary: { minXp: 85, defaultXp: 100, rangeLabel: "85+ XP" },
  epic: { minXp: 50, defaultXp: 60, rangeLabel: "50–84 XP" },
  rare: { minXp: 30, defaultXp: 35, rangeLabel: "30–49 XP" },
  common: { minXp: 0, defaultXp: 20, rangeLabel: "0–29 XP" },
};

export function getRarityFromXp(xp: number): AchievementRarity {
  if (xp >= RARITY_XP_BANDS.legendary.minXp) return "legendary";
  if (xp >= RARITY_XP_BANDS.epic.minXp) return "epic";
  if (xp >= RARITY_XP_BANDS.rare.minXp) return "rare";
  return "common";
}

export interface PrestigeSuggestion {
  xp: number;
  rarity: AchievementRarity;
  reason: string;
}

export function suggestPrestigeFromHolders(
  holdersCount: number,
  totalManagers: number
): PrestigeSuggestion | null {
  if (totalManagers <= 0) return null;
  const pct = (holdersCount / totalManagers) * 100;
  const roundedPct = Math.round(pct);

  if (holdersCount === 0) {
    return {
      xp: RARITY_XP_BANDS.legendary.defaultXp,
      rarity: "legendary",
      reason: "0 equipos aún · baremo muy exigente",
    };
  }
  if (holdersCount <= 1 || pct <= 15) {
    return {
      xp: RARITY_XP_BANDS.legendary.defaultXp,
      rarity: "legendary",
      reason: `${holdersCount}/${totalManagers} (${roundedPct}%) · muy exclusivo`,
    };
  }
  if (pct <= 35) {
    return {
      xp: RARITY_XP_BANDS.epic.defaultXp,
      rarity: "epic",
      reason: `${holdersCount}/${totalManagers} (${roundedPct}%) · exclusivo`,
    };
  }
  if (pct <= 65) {
    return {
      xp: RARITY_XP_BANDS.rare.defaultXp,
      rarity: "rare",
      reason: `${holdersCount}/${totalManagers} (${roundedPct}%) · equilibrado`,
    };
  }
  return {
    xp: RARITY_XP_BANDS.common.defaultXp,
    rarity: "common",
    reason: `${holdersCount}/${totalManagers} (${roundedPct}%) · frecuente`,
  };
}

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function cloneDefaultAchievementsCriteria(): AchievementsCriteriaMap {
  const out: AchievementsCriteriaMap = {};
  Object.entries(DEFAULT_ACHIEVEMENTS_CRITERIA).forEach(([id, def]) => {
    out[id] = { ...def };
  });
  return out;
}

export function mergeAchievementsCriteria(
  partial?: Partial<Record<string, Partial<AchievementCriteriaEntry>>> | null
): AchievementsCriteriaMap {
  const result = cloneDefaultAchievementsCriteria();
  if (!partial || typeof partial !== "object") return result;

  Object.keys(DEFAULT_ACHIEVEMENTS_CRITERIA).forEach((id) => {
    const def = DEFAULT_ACHIEVEMENTS_CRITERIA[id];
    const incoming = partial[id];
    if (!incoming || typeof incoming !== "object") return;

    const merged: AchievementCriteriaEntry = {
      ...def,
      enabled: typeof incoming.enabled === "boolean" ? incoming.enabled : def.enabled,
      xp: clampNum(incoming.xp, def.xp, 0, 99999),
    };

    if (typeof incoming.title === "string" && incoming.title.trim().length > 0) {
      merged.title = incoming.title.slice(0, 80);
    }
    if (typeof incoming.shortDesc === "string" && incoming.shortDesc.trim().length > 0) {
      merged.shortDesc = incoming.shortDesc.slice(0, 180);
    }
    if (
      typeof incoming.category === "string" &&
      VALID_CATEGORIES.includes(incoming.category as AchievementCategory)
    ) {
      merged.category = incoming.category as AchievementCategory;
    }
    if (
      typeof incoming.rarity === "string" &&
      VALID_RARITIES.includes(incoming.rarity as AchievementRarity)
    ) {
      merged.rarity = incoming.rarity as AchievementRarity;
    }

    const specs = ACHIEVEMENT_FIELD_SPECS[id] || [];
    specs.forEach((spec) => {
      const k = spec.key;
      const val = incoming[k];
      if (val === undefined) return;
      if (spec.type === "boolean") {
        if (typeof val === "boolean") {
          (merged as unknown as Record<string, unknown>)[k] = val;
        }
      } else {
        const defVal = (def[k] as number | undefined) ?? spec.min ?? 1;
        (merged as unknown as Record<string, unknown>)[k] = clampNum(
          val,
          defVal,
          spec.min ?? 0,
          spec.max ?? 999999
        );
      }
    });

    result[id] = merged;
  });

  return result;
}

export function parseAchievementsCriteria(
  configData: ConfigItemRow[] | null | undefined
): AchievementsCriteriaMap {
  if (!Array.isArray(configData)) return cloneDefaultAchievementsCriteria();
  const row = configData.find((item) => item?.key === ACHIEVEMENTS_CONFIG_KEY);
  if (!row || row.value === undefined || row.value === null) {
    return cloneDefaultAchievementsCriteria();
  }
  try {
    const raw =
      typeof row.value === "string"
        ? JSON.parse(row.value)
        : (row.value as Record<string, Partial<AchievementCriteriaEntry>>);
    return mergeAchievementsCriteria(raw);
  } catch {
    return cloneDefaultAchievementsCriteria();
  }
}

export function formatAchievementRequirement(
  id: string,
  c: AchievementCriteriaEntry
): string {
  switch (id) {
    case "maillot_amarillo": {
      const maxRank = c.maxRank ?? 1;
      return maxRank <= 1
        ? "Ocupar el 1º puesto en la general de la temporada."
        : `Situarse en el Top ${maxRank} de la clasificación general.`;
    }
    case "sube_al_cajon": {
      const maxRank = c.maxRank ?? 3;
      return `Situarse en el Top ${maxRank} de la clasificación general.`;
    }
    case "tricampeon": {
      const minWins = c.minWins ?? 3;
      return `Ganar ${minWins} o más carreras completas en la temporada.`;
    }
    case "bautismo_victoria": {
      const minWins = c.minWins ?? 1;
      return minWins === 1
        ? "Ganar al menos 1 carrera completa en la temporada."
        : `Ganar al menos ${minWins} carreras completas en la temporada.`;
    }
    case "club_puntos": {
      const pts = formatPoints(c.minPoints ?? 2000, true);
      return `Alcanzar o superar ${pts} totales en la clasificación general.`;
    }
    case "rey_grandes_vueltas": {
      const pts = formatPoints(c.minPoints ?? 1500, true);
      return c.allowLeader
        ? `Ser el #1 de la liga en Grandes Vueltas o superar ${pts} en GV.`
        : `Alcanzar o superar ${pts} acumulados en Grandes Vueltas.`;
    }
    case "conquistador_monumentos": {
      const wins = c.minMonumentWins ?? 1;
      const winText =
        wins === 1 ? "Ganar al menos 1 Monumento" : `Ganar ${wins} o más Monumentos`;
      return c.allowLeader
        ? `${winText} o liderar el acumulado de los 5 Monumentos.`
        : `${winText} en la temporada.`;
    }
    case "rey_clasicas": {
      const pts = formatPoints(c.minPoints ?? 500, true);
      return c.allowLeader
        ? `Liderar el acumulado de Clásicas o superar ${pts} en carreras de un día.`
        : `Alcanzar o superar ${pts} en carreras de un día y Clásicas.`;
    }
    case "cazador_etapas": {
      const p = c.minPartials ?? 10;
      return `Sumar ${p} o más triunfos parciales en la temporada.`;
    }
    case "diesel_incansable": {
      const pct = c.minPct ?? 80;
      const minR = c.minRaces ?? 5;
      return `Puntuar en al menos el ${pct}% de las carreras disputadas (mín. ${minR}).`;
    }
    case "ojo_de_lince": {
      const r = c.minRound ?? 6;
      const vor = formatPoints(c.minVor ?? 150);
      return c.allowLeader
        ? `Un ciclista de Ronda ${r}+ con VOR ≥ +${vor} pts o líder VOR de la liga.`
        : `Un ciclista de Ronda ${r}+ con VOR ≥ +${vor} pts sobre la mediana.`;
    }
    case "bloque_solido": {
      const riders = c.minRiders ?? 10;
      const share = c.maxTopSharePct ?? 25;
      return `${riders}+ ciclistas puntuando y ninguno supera el ${share}% de tus puntos.`;
    }
    case "cantera_de_oro": {
      const pts = formatPoints(c.minPoints ?? 600, true);
      const age = c.maxAge ?? 25;
      return c.allowLeader
        ? `Liderar la clasificación Sub-${age} o sumar ${pts} con corredores de ${age} años o menos.`
        : `Sumar ${pts} o más con corredores de ${age} años o menos (Sub-${age}).`;
    }
    case "remontada_epica": {
      const pos = c.minPositions ?? 4;
      return `Mejorar en +${pos} o más posiciones respecto al orden inicial de Draft.`;
    }
    case "superestrella_mvp": {
      const pts = formatPoints(c.minPoints ?? 600, true);
      return c.allowLeader
        ? `Tener al ciclista #1 (MVP) de la liga o un corredor con ${pts} o más.`
        : `Contar con un ciclista que sume ${pts} o más en la temporada.`;
    }
    case "explosion_atomica": {
      const pts = formatPoints(c.minPoints ?? 350, true);
      return c.allowLeader
        ? `Superar ${pts} en una carrera o tener el récord de carrera de la liga.`
        : `Alcanzar o superar ${pts} en una sola carrera.`;
    }
    case "racha_imbatible": {
      const st = c.minStreak ?? 6;
      return `Encadenar ${st} o más carreras seguidas del calendario puntuando.`;
    }
    case "maldicion_poulidor": {
      const np = c.minNearPodiums ?? 3;
      return `Acumular ${np} o más puestos 2º o 3º en carreras de la temporada.`;
    }
    case "habitual_podio": {
      const p = c.minPodiums ?? 5;
      return `Subir al podio (1º, 2º o 3º) en ${p} o más carreras de la temporada.`;
    }
    case "acierto_draft": {
      const pct = c.minPct ?? 70;
      return c.allowLeader
        ? `Lograr que al menos el ${pct}% de tus ciclistas elegidos en el Draft puntúen o liderar el % de acierto.`
        : `Lograr que al menos el ${pct}% de tus ciclistas elegidos en el Draft sumen puntos.`;
    }
    default:
      return "";
  }
}
