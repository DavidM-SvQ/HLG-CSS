import { useCallback, useEffect, useMemo, useState } from "react";
import localforage from "localforage";
import { supabase } from "../../../../supabase";
import { useAuth } from "../../../../lib/auth/AuthContext";
import { useDataStore, isLegacyOwnerSeason } from "../../../../lib/stores/useDataStore";
import { useComputedStore } from "../../../../lib/stores/useComputedStore";
import { loadGlobalFileData } from "../../../../lib/supabaseStorage";
import { computeSeasonData } from "../../../../lib/computations/computeSeasonData";
import {
  getGrandTourKey,
  isIgnoredCyclistName,
  isMonument,
  normalizeRaceName,
} from "../../../../lib/cyclingDomain";
import { getVal, normalizeStr, parseSafeDateStr } from "../../../../lib/data-processing";
import { isNonDraftTeam } from "../../../../lib/hooks/useHallOfFame";
import type {
  AppState,
  CarreraRow,
  CiclistaRow,
  CyclistMetadata,
  EleccionRow,
  EquipoRow,
  PlayerScore,
  PuntoRow,
  ResultadoRow,
  SeasonOption,
} from "../../../../lib/types";
import { useShallow } from "zustand/react/shallow";

export type MultiSeasonCategoryFilter =
  | "all"
  | "gt"
  | "monuments"
  | "classics"
  | "stage";

export const MULTI_SEASON_CATEGORY_OPTIONS: {
  id: MultiSeasonCategoryFilter;
  label: string;
  shortLabel: string;
}[] = [
  { id: "all", label: "Todas las categorías", shortLabel: "Todas" },
  { id: "gt", label: "Grandes Vueltas", shortLabel: "Grandes Vueltas" },
  { id: "monuments", label: "Monumentos", shortLabel: "Monumentos" },
  { id: "classics", label: "Clásicas (1.x)", shortLabel: "Clásicas" },
  { id: "stage", label: "Vueltas por Etapas (2.x)", shortLabel: "Vueltas 1 Sem." },
];

export const SEASON_CHART_COLORS = [
  "#f59e0b", // Amber (Primary / most recent)
  "#0ea5e9", // Sky
  "#10b981", // Emerald
  "#f43f5e", // Rose
  "#8b5cf6", // Violet
  "#ec4899", // Pink
];

// Universal leap-year calendar helpers (1..366)
export const MONTH_LABELS_SHORT = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

export const MONTH_LABELS_FULL = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

// Leap-year cumulative days before each month (1-indexed dayOfYear: Jan 1 = 1, Dec 31 = 366)
export const MONTH_START_DOY = [1, 32, 61, 92, 122, 153, 183, 214, 245, 275, 306, 336];
const MONTH_LENGTHS_LEAP = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function monthDayToDoy(month1Based: number, day1Based: number): number {
  const m = Math.max(1, Math.min(12, Math.floor(month1Based)));
  const maxD = MONTH_LENGTHS_LEAP[m - 1];
  const d = Math.max(1, Math.min(maxD, Math.floor(day1Based)));
  return MONTH_START_DOY[m - 1] + (d - 1);
}

export function doyToMonthDay(doy: number): { month: number; day: number } {
  const clamped = Math.max(1, Math.min(366, Math.round(doy)));
  for (let m = 11; m >= 0; m--) {
    if (clamped >= MONTH_START_DOY[m]) {
      return { month: m + 1, day: clamped - MONTH_START_DOY[m] + 1 };
    }
  }
  return { month: 1, day: 1 };
}

export function formatDoySpanish(doy: number): string {
  const { month, day } = doyToMonthDay(doy);
  return `${day} ${MONTH_LABELS_SHORT[month - 1]}`;
}

export function parseDateToDoy(rawDate?: string | null): number | null {
  if (!rawDate) return null;
  const safe = parseSafeDateStr(rawDate);
  if (!safe) return null;
  const m = safe.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return null;
  const month = parseInt(m[2], 10);
  const day = parseInt(m[3], 10);
  if (!Number.isFinite(month) || !Number.isFinite(day) || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  return monthDayToDoy(month, day);
}

function classifyCategoryGroup(
  raceName: string,
  rawCategory?: string
): Exclude<MultiSeasonCategoryFilter, "all"> | "other" {
  const gt = getGrandTourKey(raceName);
  if (gt) return "gt";
  const catLower = String(rawCategory || "").toLowerCase();
  if (isMonument(raceName) || catLower.includes("monumento")) return "monuments";
  if (catLower.startsWith("1.") || catLower.includes("clásica") || catLower.includes("clasica")) {
    return "classics";
  }
  if (catLower.startsWith("2.") || catLower.includes("vuelta") || catLower.includes("etapa")) {
    return "stage";
  }
  if (catLower.includes("wt") || catLower.includes("pro")) {
    // WorldTour/Pro non-GT non-monument: distinguish 1-day vs stage by name heuristic
    const nameLower = raceName.toLowerCase();
    if (
      nameLower.includes("tour") ||
      nameLower.includes("vuelta") ||
      nameLower.includes("paris-nice") ||
      nameLower.includes("parís-niza") ||
      nameLower.includes("tirreno") ||
      nameLower.includes("dauphin") ||
      nameLower.includes("romand") ||
      nameLower.includes("suisse") ||
      nameLower.includes("suiza") ||
      nameLower.includes("catalunya") ||
      nameLower.includes("itzulia") ||
      nameLower.includes("pais vasco") ||
      nameLower.includes("país vasco") ||
      nameLower.includes("pologne") ||
      nameLower.includes("polonia") ||
      nameLower.includes("renewi")
    ) {
      return "stage";
    }
    return "classics";
  }
  return "other";
}

export interface ScoringEvent {
  dayOfYear: number;
  monthIdx: number; // 0..11
  carrera: string;
  canonRace: string;
  categoryGroup: Exclude<MultiSeasonCategoryFilter, "all"> | "other";
  points: number;
  isWin: boolean;
  cyclist: string;
}

export interface SeasonTeamEntry {
  teamName: string;
  managerName: string;
  normTeam: string;
  normManager: string;
  orderDraft: string;
  totalPoints: number;
  events: ScoringEvent[];
}

export interface SeasonCyclistEntry {
  cyclistName: string;
  normName: string;
  teamName: string;
  round: string;
  pais: string;
  foto: string;
  totalPoints: number;
  events: ScoringEvent[];
}

export interface SeasonRaceDateEntry {
  canonRace: string;
  raceName: string;
  dayOfYear: number;
  categoryGroup: Exclude<MultiSeasonCategoryFilter, "all"> | "other";
}

export interface SeasonTimelineBundle {
  seasonId: string;
  label: string;
  hasData: boolean;
  raceCount: number;
  maxDayOfYear: number;
  maxDateLabel: string;
  maxRaceName: string | null;
  raceDays: SeasonRaceDateEntry[];
  teams: SeasonTeamEntry[];
  cyclists: SeasonCyclistEntry[];
}

export interface EntityOption {
  key: string;
  label: string;
  secondaryLabel?: string;
  seasonsPresent: string[];
  totalPointsAllSeasons: number;
  aliases: string[];
}

export interface SeasonEntityMetrics {
  seasonId: string;
  label: string;
  color: string;
  found: boolean;
  ptsAtCutoff: number;
  ptsFullSeason: number;
  rankAtCutoff: number | null;
  totalEntitiesInSeason: number;
  winsAtCutoff: number;
  racesScoredAtCutoff: number;
  seasonRacesAtCutoff: number;
  ppcAtCutoff: number;
  bestRaceName: string | null;
  bestRacePts: number;
  mvpOrOwnerLabel: string | null;
  draftRoundLabel: string | null;
  maxDayOfYear: number;
  maxDateLabel: string;
  maxRaceName: string | null;
  deltaPtsVsBase: number | null;
  deltaPctVsBase: number | null;
  rankDiffVsBase: number | null;
}

export interface InterSeasonComparisonRow {
  entityKey: string;
  label: string;
  secondaryLabel?: string;
  primaryPts: number;
  basePts: number | null;
  deltaPts: number | null;
  deltaPct: number | null;
  primaryRank: number | null;
  baseRank: number | null;
  rankDiff: number | null;
  primaryWins: number;
  baseWins: number | null;
  primaryTeamOrManager?: string;
  aliases: string[];
}

function buildBundleFromComputed(params: {
  seasonId: string;
  label: string;
  leaderboard: PlayerScore[];
  carreras: CarreraRow[];
  cyclistMetadata: Record<string, CyclistMetadata>;
  raceCategoryByName: Record<string, string>;
  uniqueRaces: string[];
}): SeasonTimelineBundle {
  const {
    seasonId,
    label,
    leaderboard,
    carreras,
    cyclistMetadata,
    raceCategoryByName,
    uniqueRaces,
  } = params;

  const raceDoyByCanon = new Map<string, number>();
  const raceCatByCanon = new Map<string, string>();

  (carreras || []).forEach((row) => {
    const name = String(getVal(row, "Carrera") || getVal(row, "Prueba") || "").trim();
    if (!name) return;
    const canon = normalizeRaceName(name);
    const rawDate = String(getVal(row, "Fecha") || "").trim();
    const doy = parseDateToDoy(rawDate);
    if (doy !== null && !raceDoyByCanon.has(canon)) {
      raceDoyByCanon.set(canon, doy);
    }
    const cat = String(getVal(row, "Categoría") || getVal(row, "Categoria") || "").trim();
    if (cat && !raceCatByCanon.has(canon)) {
      raceCatByCanon.set(canon, cat);
    }
  });

  Object.entries(raceCategoryByName || {}).forEach(([raceName, cat]) => {
    const canon = normalizeRaceName(raceName);
    if (canon && cat && !raceCatByCanon.has(canon)) {
      raceCatByCanon.set(canon, cat);
    }
  });

  const normMetaMap = new Map<string, CyclistMetadata>();
  Object.entries(cyclistMetadata || {}).forEach(([k, v]) => {
    normMetaMap.set(normalizeStr(k), v);
  });

  const teams: SeasonTeamEntry[] = [];
  const cyclistsMap = new Map<string, SeasonCyclistEntry>();
  const raceDaysMap = new Map<string, SeasonRaceDateEntry>();
  let maxScoringDoy = 0;
  let maxScoringRaceName: string | null = null;
  let maxAnyDoy = 0;
  let maxAnyRaceName: string | null = null;

  (leaderboard || []).forEach((player) => {
    const teamName = String(player.nombreEquipo || player.jugador || "").trim();
    const managerName = String(player.jugador || teamName).trim();
    const isDraftedTeam = !isNonDraftTeam(teamName) && !isNonDraftTeam(managerName);

    const teamEvents: ScoringEvent[] = [];
    let teamTotal = 0;

    (player.detalles || []).forEach((det) => {
      const cyclistName = String(det.ciclista || "").trim();
      if (!cyclistName || isIgnoredCyclistName(cyclistName)) return;

      const pts = Number(det.puntosObtenidos) || 0;
      const carrera = String(det.carrera || "").trim();
      const canonRace = normalizeRaceName(carrera);

      const doyFromDet = parseDateToDoy(det.fecha);
      const doyFromRace = raceDoyByCanon.get(canonRace) ?? null;
      const doy = doyFromDet ?? doyFromRace;
      if (doy === null) return;

      const { month } = doyToMonthDay(doy);
      const rawCat =
        raceCategoryByName?.[carrera] || raceCatByCanon.get(canonRace) || "";
      const categoryGroup = classifyCategoryGroup(carrera, rawCat);

      if (doy > maxAnyDoy) {
        maxAnyDoy = doy;
        maxAnyRaceName = carrera || null;
      }
      if (pts > 0 && doy >= maxScoringDoy) {
        if (doy > maxScoringDoy || !maxScoringRaceName) {
          maxScoringDoy = doy;
          maxScoringRaceName = carrera || null;
        }
      }

      if (canonRace) {
        const existingRace = raceDaysMap.get(canonRace);
        if (!existingRace || doy > existingRace.dayOfYear) {
          raceDaysMap.set(canonRace, {
            canonRace,
            raceName: carrera,
            dayOfYear: doy,
            categoryGroup,
          });
        }
      }

      const tipoLower = String(det.tipoResultado || "").toLowerCase();
      const isSecondary =
        tipoLower.includes("montaña") ||
        tipoLower.includes("montana") ||
        tipoLower.includes("regularidad") ||
        tipoLower.includes("joven") ||
        tipoLower.includes("puntos");
      const isWin = String(det.posicion).trim() === "1" && !isSecondary;

      const ev: ScoringEvent = {
        dayOfYear: doy,
        monthIdx: month - 1,
        carrera,
        canonRace,
        categoryGroup,
        points: pts,
        isWin,
        cyclist: cyclistName,
      };

      if (isDraftedTeam) {
        teamEvents.push(ev);
        teamTotal += pts;
      }

      const normC = normalizeStr(cyclistName);
      if (!normC) return;
      let cEntry = cyclistsMap.get(normC);
      if (!cEntry) {
        const meta = cyclistMetadata?.[cyclistName] || normMetaMap.get(normC);
        cEntry = {
          cyclistName,
          normName: normC,
          teamName: isDraftedTeam ? teamName : "No draft",
          round: String(det.ronda || meta?.ronda || (isDraftedTeam ? "" : "Libre")),
          pais: meta?.pais || "",
          foto: meta?.foto || "",
          totalPoints: 0,
          events: [],
        };
        cyclistsMap.set(normC, cEntry);
      }
      cEntry.events.push(ev);
      cEntry.totalPoints += pts;
    });

    if (isDraftedTeam) {
      teamEvents.sort((a, b) => a.dayOfYear - b.dayOfYear);
      teams.push({
        teamName,
        managerName,
        normTeam: normalizeStr(teamName),
        normManager: normalizeStr(managerName),
        orderDraft: String(player.orden || ""),
        totalPoints: teamTotal,
        events: teamEvents,
      });
    }
  });

  const cyclists = Array.from(cyclistsMap.values())
    .map((c) => {
      c.events.sort((a, b) => a.dayOfYear - b.dayOfYear);
      return c;
    })
    .sort((a, b) => b.totalPoints - a.totalPoints);

  teams.sort((a, b) => b.totalPoints - a.totalPoints);

  const hasData =
    teams.some((t) => t.events.length > 0) || cyclists.some((c) => c.events.length > 0);
  const maxDayOfYear = maxScoringDoy > 0 ? maxScoringDoy : maxAnyDoy;
  const maxRaceName = maxScoringDoy > 0 ? maxScoringRaceName : maxAnyRaceName;
  const raceDays = Array.from(raceDaysMap.values()).sort(
    (a, b) => a.dayOfYear - b.dayOfYear
  );

  return {
    seasonId,
    label,
    hasData,
    raceCount: (uniqueRaces || []).length,
    maxDayOfYear: maxDayOfYear || 0,
    maxDateLabel: maxDayOfYear > 0 ? formatDoySpanish(maxDayOfYear) : "Sin datos",
    maxRaceName,
    raceDays,
    teams,
    cyclists,
  };
}

// Module-level cache for background-loaded historical/other seasons so switching tabs is instant
const seasonBundleCache = new Map<string, SeasonTimelineBundle>();

const SEASON_REQUIRED_KEYS: (keyof AppState)[] = [
  "carreras",
  "ciclistas",
  "elecciones",
  "equipos",
  "puntos",
  "resultados",
];

function getSeasonCandidateIds(
  fileKey: keyof AppState,
  seasonId: string,
  seasonOptions: SeasonOption[],
  activeSeason: string
): string[] {
  const candidates: string[] = [];
  const raw = String(seasonId || "2026");
  const trimmed = raw.trim();
  candidates.push(`${raw}_${fileKey}`);
  if (trimmed && trimmed !== raw) {
    candidates.push(`${trimmed}_${fileKey}`);
  }
  if (isLegacyOwnerSeason(raw, seasonOptions, activeSeason)) {
    const canon2026 = `2026_${fileKey}`;
    if (!candidates.includes(canon2026)) candidates.push(canon2026);
    candidates.push(String(fileKey));
  }
  return candidates;
}

async function loadSingleSeasonFile(
  fileKey: keyof AppState,
  seasonId: string,
  seasonOptions: SeasonOption[],
  activeSeason: string,
  isSupabaseConfigured: boolean,
  forceRemote: boolean
): Promise<any[]> {
  const candidates = getSeasonCandidateIds(
    fileKey,
    seasonId,
    seasonOptions,
    activeSeason
  );
  const seasonScopedId = candidates[0];

  if (!forceRemote) {
    let fallbackEmpty: any[] | null = null;
    for (const cid of candidates) {
      try {
        const cached: any = await localforage.getItem(`global_file_${cid}`);
        if (cached && Array.isArray(cached.data)) {
          if (cached.data.length > 0) return cached.data;
          if (!fallbackEmpty) fallbackEmpty = cached.data;
        }
      } catch {
        // ignore cache read issues
      }
    }
    if (fallbackEmpty && (!isSupabaseConfigured || !navigator.onLine)) {
      return fallbackEmpty;
    }
  }

  if (!isSupabaseConfigured || !navigator.onLine) {
    return [];
  }

  try {
    let orderedIds = candidates;
    if (candidates.length > 1) {
      const { data: metaRows, error: metaErr } = await supabase
        .from("global_files")
        .select("id")
        .in("id", candidates);

      if (metaErr || !Array.isArray(metaRows) || metaRows.length === 0) {
        return [];
      }
      const existingSet = new Set(metaRows.map((r: any) => r.id));
      orderedIds = candidates.filter((cid) => existingSet.has(cid));
    }

    let fallbackEmpty: any[] = [];
    for (const cid of orderedIds) {
      const { data: rec, error } = await supabase
        .from("global_files")
        .select("*")
        .eq("id", cid)
        .maybeSingle();

      if (error || !rec) continue;

      const loaded = await loadGlobalFileData(supabase, rec);
      if (loaded?.data && Array.isArray(loaded.data)) {
        if (loaded.data.length > 0) {
          try {
            await localforage.setItem(`global_file_${seasonScopedId}`, {
              data: loaded.data,
              updated_at: loaded.updated_at,
            });
          } catch {
            // ignore quota errors
          }
          return loaded.data;
        }
        fallbackEmpty = loaded.data;
      }
    }
    return fallbackEmpty;
  } catch {
    return [];
  }
}

async function loadExternalSeasonBundle(
  opt: SeasonOption,
  seasonOptions: SeasonOption[],
  activeSeason: string,
  isSupabaseConfigured: boolean,
  forceRemote: boolean
): Promise<SeasonTimelineBundle> {
  if (!forceRemote && seasonBundleCache.has(opt.id)) {
    return seasonBundleCache.get(opt.id)!;
  }

  const [carreras, ciclistas, elecciones, equipos, puntos, resultados] =
    await Promise.all(
      SEASON_REQUIRED_KEYS.map((k) =>
        loadSingleSeasonFile(
          k,
          opt.id,
          seasonOptions,
          activeSeason,
          isSupabaseConfigured,
          forceRemote
        )
      )
    );

  if (!resultados.length && !elecciones.length) {
    const emptyBundle: SeasonTimelineBundle = {
      seasonId: opt.id,
      label: opt.label || opt.id,
      hasData: false,
      raceCount: 0,
      maxDayOfYear: 0,
      maxDateLabel: "Sin resultados",
      maxRaceName: null,
      raceDays: [],
      teams: [],
      cyclists: [],
    };
    seasonBundleCache.set(opt.id, emptyBundle);
    return emptyBundle;
  }

  const computed = computeSeasonData({
    carreras: carreras as CarreraRow[],
    ciclistas: ciclistas as CiclistaRow[],
    elecciones: elecciones as EleccionRow[],
    equipos: equipos as EquipoRow[],
    puntos: puntos as PuntoRow[],
    resultados: resultados as ResultadoRow[],
  });

  const bundle = buildBundleFromComputed({
    seasonId: opt.id,
    label: opt.label || opt.id,
    leaderboard: computed.leaderboard,
    carreras: carreras as CarreraRow[],
    cyclistMetadata: computed.cyclistMetadata,
    raceCategoryByName: computed.raceCategoryByName,
    uniqueRaces: computed.uniqueRaces,
  });

  seasonBundleCache.set(opt.id, bundle);
  return bundle;
}

export function useMultiSeasonBundles() {
  const { isSupabaseConfigured } = useAuth();
  const { selectedSeason, activeSeason, seasonOptions, availableSeasons, carrerasData } =
    useDataStore(
      useShallow((s) => ({
        selectedSeason: s.selectedSeason,
        activeSeason: s.activeSeason,
        seasonOptions: s.seasonOptions,
        availableSeasons: s.availableSeasons,
        carrerasData: s.files.carreras?.data,
      }))
    );

  const { leaderboard, cyclistMetadata, raceCategoryByName, uniqueRaces } =
    useComputedStore(
      useShallow((s) => ({
        leaderboard: s.leaderboard,
        cyclistMetadata: s.cyclistMetadata,
        raceCategoryByName: s.raceCategoryByName,
        uniqueRaces: s.uniqueRaces,
      }))
    );

  const allSeasonOptions = useMemo<SeasonOption[]>(() => {
    if (seasonOptions && seasonOptions.length > 0) {
      return seasonOptions.filter((o) => o.id);
    }
    return (availableSeasons || ["2026"]).map((id) => ({
      id,
      label: id === activeSeason ? `${id} (En curso)` : `${id} (Histórico)`,
      visible: true,
    }));
  }, [seasonOptions, availableSeasons, activeSeason]);

  // Build current season bundle synchronously from already-computed store
  const currentSeasonBundle = useMemo<SeasonTimelineBundle>(() => {
    const matched = allSeasonOptions.find((o) => o.id === selectedSeason);
    return buildBundleFromComputed({
      seasonId: selectedSeason,
      label: matched?.label || selectedSeason,
      leaderboard: leaderboard || [],
      carreras: (carrerasData || []) as CarreraRow[],
      cyclistMetadata: cyclistMetadata || {},
      raceCategoryByName: raceCategoryByName || {},
      uniqueRaces: uniqueRaces || [],
    });
  }, [
    allSeasonOptions,
    selectedSeason,
    leaderboard,
    carrerasData,
    cyclistMetadata,
    raceCategoryByName,
    uniqueRaces,
  ]);

  const [externalBundles, setExternalBundles] = useState<
    Record<string, SeasonTimelineBundle>
  >({});
  const [loadingOthers, setLoadingOthers] = useState(false);

  const loadOthers = useCallback(
    async (forceRemote = false) => {
      const others = allSeasonOptions.filter((o) => o.id !== selectedSeason);
      if (others.length === 0) {
        setExternalBundles({});
        return;
      }

      if (forceRemote) {
        others.forEach((o) => seasonBundleCache.delete(o.id));
      }

      setLoadingOthers(true);
      try {
        const results = await Promise.all(
          others.map((opt) =>
            loadExternalSeasonBundle(
              opt,
              allSeasonOptions,
              activeSeason,
              isSupabaseConfigured,
              forceRemote
            )
          )
        );
        const next: Record<string, SeasonTimelineBundle> = {};
        results.forEach((b) => {
          next[b.seasonId] = b;
        });
        setExternalBundles(next);
      } finally {
        setLoadingOthers(false);
      }
    },
    [allSeasonOptions, selectedSeason, activeSeason, isSupabaseConfigured]
  );

  useEffect(() => {
    loadOthers(false);
  }, [loadOthers]);

  const bundles = useMemo<SeasonTimelineBundle[]>(() => {
    const list: SeasonTimelineBundle[] = [];
    allSeasonOptions.forEach((opt) => {
      if (opt.id === selectedSeason) {
        list.push(currentSeasonBundle);
      } else if (externalBundles[opt.id]) {
        list.push(externalBundles[opt.id]);
      } else {
        list.push({
          seasonId: opt.id,
          label: opt.label || opt.id,
          hasData: false,
          raceCount: 0,
          maxDayOfYear: 0,
          maxDateLabel: loadingOthers ? "Cargando..." : "Sin resultados",
          maxRaceName: null,
          raceDays: [],
          teams: [],
          cyclists: [],
        });
      }
    });
    // Sort most recent season first (e.g. 2027, 2026, 2025)
    return list.sort((a, b) =>
      String(b.seasonId).localeCompare(String(a.seasonId), undefined, {
        numeric: true,
      })
    );
  }, [allSeasonOptions, selectedSeason, currentSeasonBundle, externalBundles, loadingOthers]);

  return {
    bundles,
    loadingOthers,
    refreshSeasons: () => loadOthers(true),
  };
}

function filterEvents(
  events: ScoringEvent[],
  category: MultiSeasonCategoryFilter,
  maxDoy?: number
): ScoringEvent[] {
  return events.filter((ev) => {
    if (maxDoy !== undefined && ev.dayOfYear > maxDoy) return false;
    if (category !== "all" && ev.categoryGroup !== category) return false;
    return true;
  });
}

function findTeamInSeason(
  bundle: SeasonTimelineBundle,
  entityKey: string,
  aliases: string[]
): SeasonTeamEntry | null {
  const normSet = new Set([entityKey, ...aliases].map((s) => normalizeStr(s)).filter(Boolean));
  return (
    bundle.teams.find(
      (t) => normSet.has(t.normTeam) || normSet.has(t.normManager)
    ) || null
  );
}

function findCyclistInSeason(
  bundle: SeasonTimelineBundle,
  entityKey: string
): SeasonCyclistEntry | null {
  const target = normalizeStr(entityKey);
  return bundle.cyclists.find((c) => c.normName === target) || null;
}

export function buildEntityCatalog(
  bundles: SeasonTimelineBundle[],
  entityMode: "team" | "cyclist"
): EntityOption[] {
  const dataBundles = bundles.filter((b) => b.hasData);

  if (entityMode === "team") {
    // Link across seasons by normManager first (so team renames preserve manager history), then normTeam
    const groups: Array<{
      key: string;
      label: string;
      secondaryLabel?: string;
      seasonsPresent: Set<string>;
      totalPoints: number;
      normSet: Set<string>;
      aliases: Set<string>;
    }> = [];

    dataBundles.forEach((b) => {
      b.teams.forEach((t) => {
        const existing = groups.find(
          (g) =>
            (t.normManager && g.normSet.has(t.normManager)) ||
            (t.normTeam && g.normSet.has(t.normTeam))
        );
        if (existing) {
          existing.seasonsPresent.add(b.seasonId);
          existing.totalPoints += t.totalPoints;
          if (t.normTeam) existing.normSet.add(t.normTeam);
          if (t.normManager) existing.normSet.add(t.normManager);
          if (t.teamName) existing.aliases.add(t.teamName);
          if (t.managerName) existing.aliases.add(t.managerName);
        } else {
          const normSet = new Set<string>();
          if (t.normTeam) normSet.add(t.normTeam);
          if (t.normManager) normSet.add(t.normManager);
          const aliases = new Set<string>();
          if (t.teamName) aliases.add(t.teamName);
          if (t.managerName) aliases.add(t.managerName);
          groups.push({
            key: t.normManager || t.normTeam,
            label: t.teamName,
            secondaryLabel:
              t.managerName && t.managerName !== t.teamName
                ? t.managerName
                : undefined,
            seasonsPresent: new Set([b.seasonId]),
            totalPoints: t.totalPoints,
            normSet,
            aliases,
          });
        }
      });
    });

    return groups
      .map((g) => ({
        key: g.key,
        label: g.label,
        secondaryLabel: g.secondaryLabel,
        seasonsPresent: Array.from(g.seasonsPresent),
        totalPointsAllSeasons: g.totalPoints,
        aliases: Array.from(g.aliases),
      }))
      .sort((a, b) => b.totalPointsAllSeasons - a.totalPointsAllSeasons);
  }

  // Cyclist mode
  const map = new Map<
    string,
    {
      key: string;
      label: string;
      secondaryLabel?: string;
      seasonsPresent: Set<string>;
      totalPoints: number;
    }
  >();

  dataBundles.forEach((b) => {
    b.cyclists.forEach((c) => {
      const existing = map.get(c.normName);
      if (existing) {
        existing.seasonsPresent.add(b.seasonId);
        existing.totalPoints += c.totalPoints;
      } else {
        map.set(c.normName, {
          key: c.normName,
          label: c.cyclistName,
          secondaryLabel:
            c.teamName && c.teamName !== "No draft"
              ? `${c.teamName}${c.round ? ` · R${c.round}` : ""}`
              : "Agente libre",
          seasonsPresent: new Set([b.seasonId]),
          totalPoints: c.totalPoints,
        });
      }
    });
  });

  return Array.from(map.values())
    .map((v) => ({
      key: v.key,
      label: v.label,
      secondaryLabel: v.secondaryLabel,
      seasonsPresent: Array.from(v.seasonsPresent),
      totalPointsAllSeasons: v.totalPoints,
      aliases: [v.label],
    }))
    .sort((a, b) => b.totalPointsAllSeasons - a.totalPointsAllSeasons);
}

export interface ComparisonAnalysisResult {
  curveData: Array<Record<string, number | string | null>>;
  monthlyData: Array<Record<string, number | string>>;
  seasonMetrics: SeasonEntityMetrics[];
  interSeasonRows: InterSeasonComparisonRow[];
  leagueAvgAtCutoff: number | null;
  primarySeasonId: string | null;
  baseSeasonId: string | null;
}

export function computeMultiSeasonAnalysis(params: {
  bundles: SeasonTimelineBundle[];
  selectedSeasonIds: string[];
  entityMode: "team" | "cyclist";
  entityOption: EntityOption | null;
  cutoffDoy: number;
  categoryFilter: MultiSeasonCategoryFilter;
  clipChartToCutoff: boolean;
  showLeagueAverage: boolean;
}): ComparisonAnalysisResult {
  const {
    bundles,
    selectedSeasonIds,
    entityMode,
    entityOption,
    cutoffDoy,
    categoryFilter,
    clipChartToCutoff,
    showLeagueAverage,
  } = params;

  const activeBundles = bundles.filter(
    (b) => b.hasData && selectedSeasonIds.includes(b.seasonId)
  );

  if (activeBundles.length === 0) {
    return {
      curveData: [],
      monthlyData: [],
      seasonMetrics: [],
      interSeasonRows: [],
      leagueAvgAtCutoff: null,
      primarySeasonId: null,
      baseSeasonId: null,
    };
  }

  const primaryBundle = activeBundles[0];
  const baseBundle = activeBundles.length >= 2 ? activeBundles[1] : null;

  const colorBySeason: Record<string, string> = {};
  activeBundles.forEach((b, idx) => {
    colorBySeason[b.seasonId] =
      SEASON_CHART_COLORS[idx % SEASON_CHART_COLORS.length];
  });

  // 1. Collect all X-axis calendar sample days (regular 5-day grid + month starts + cutoff + event days)
  const chartMaxDoy = clipChartToCutoff ? cutoffDoy : 366;
  const doySet = new Set<number>();
  for (let d = 1; d <= chartMaxDoy; d += 5) doySet.add(d);
  MONTH_START_DOY.forEach((d) => {
    if (d <= chartMaxDoy) doySet.add(d);
  });
  doySet.add(Math.min(cutoffDoy, chartMaxDoy));

  // Extract entity events per active season
  const entityEventsBySeason = new Map<string, ScoringEvent[]>();
  const entityMetaBySeason = new Map<
    string,
    {
      found: boolean;
      ownerLabel: string | null;
      roundLabel: string | null;
    }
  >();

  activeBundles.forEach((b) => {
    if (!entityOption) {
      entityEventsBySeason.set(b.seasonId, []);
      entityMetaBySeason.set(b.seasonId, {
        found: false,
        ownerLabel: null,
        roundLabel: null,
      });
      return;
    }

    if (entityMode === "team") {
      const team = findTeamInSeason(b, entityOption.key, entityOption.aliases);
      const evs = team ? filterEvents(team.events, categoryFilter) : [];
      entityEventsBySeason.set(b.seasonId, evs);
      entityMetaBySeason.set(b.seasonId, {
        found: !!team,
        ownerLabel: team?.teamName || null,
        roundLabel: team?.orderDraft ? `#${team.orderDraft}` : null,
      });
      evs.forEach((ev) => {
        if (ev.dayOfYear <= chartMaxDoy) doySet.add(ev.dayOfYear);
      });
    } else {
      const cyc = findCyclistInSeason(b, entityOption.key);
      const evs = cyc ? filterEvents(cyc.events, categoryFilter) : [];
      entityEventsBySeason.set(b.seasonId, evs);
      entityMetaBySeason.set(b.seasonId, {
        found: !!cyc,
        ownerLabel: cyc?.teamName || null,
        roundLabel: cyc?.round || null,
      });
      evs.forEach((ev) => {
        if (ev.dayOfYear <= chartMaxDoy) doySet.add(ev.dayOfYear);
      });
    }

    if (b.maxDayOfYear > 0 && b.maxDayOfYear <= chartMaxDoy) {
      doySet.add(b.maxDayOfYear);
    }
  });

  const sortedDays = Array.from(doySet).sort((a, b) => a - b);

  // League average cumulative curve for primary season (only meaningful in team mode)
  const primaryTeamDailySums = new Map<number, number>();
  let leagueAvgAtCutoff: number | null = null;
  if (entityMode === "team" && primaryBundle.teams.length > 0) {
    let cutoffSum = 0;
    primaryBundle.teams.forEach((t) => {
      const evs = filterEvents(t.events, categoryFilter);
      evs.forEach((ev) => {
        primaryTeamDailySums.set(
          ev.dayOfYear,
          (primaryTeamDailySums.get(ev.dayOfYear) || 0) + ev.points
        );
        if (ev.dayOfYear <= cutoffDoy) {
          cutoffSum += ev.points;
        }
      });
    });
    leagueAvgAtCutoff = Math.round(cutoffSum / primaryBundle.teams.length);
  }

  const leagueAvgEventsSorted = Array.from(primaryTeamDailySums.entries()).sort(
    (a, b) => a[0] - b[0]
  );

  // Build cumulative curve points
  const seasonPointers = new Map<string, { idx: number; acc: number }>();
  activeBundles.forEach((b) => {
    seasonPointers.set(b.seasonId, { idx: 0, acc: 0 });
  });
  let avgIdx = 0;
  let avgAcc = 0;

  const curveData: Array<Record<string, number | string | null>> = sortedDays.map(
    (day) => {
      const row: Record<string, number | string | null> = {
        doy: day,
        dateLabel: formatDoySpanish(day),
      };

      activeBundles.forEach((b) => {
        const evs = entityEventsBySeason.get(b.seasonId) || [];
        const ptr = seasonPointers.get(b.seasonId)!;
        while (ptr.idx < evs.length && evs[ptr.idx].dayOfYear <= day) {
          ptr.acc += evs[ptr.idx].points;
          ptr.idx += 1;
        }
        // Stop drawing curve after the season's last recorded race date
        if (b.maxDayOfYear > 0 && day > b.maxDayOfYear) {
          row[`s_${b.seasonId}`] = null;
        } else {
          row[`s_${b.seasonId}`] = Math.round(ptr.acc);
        }
      });

      if (showLeagueAverage && entityMode === "team" && primaryBundle.teams.length > 0) {
        while (
          avgIdx < leagueAvgEventsSorted.length &&
          leagueAvgEventsSorted[avgIdx][0] <= day
        ) {
          avgAcc += leagueAvgEventsSorted[avgIdx][1];
          avgIdx += 1;
        }
        if (primaryBundle.maxDayOfYear > 0 && day > primaryBundle.maxDayOfYear) {
          row.leagueAvg = null;
        } else {
          row.leagueAvg = Math.round(avgAcc / primaryBundle.teams.length);
        }
      }

      return row;
    }
  );

  // 2. Build Monthly Breakdown (Jan..Dec)
  const monthlyData: Array<Record<string, number | string>> = MONTH_LABELS_SHORT.map(
    (mLabel, mIdx) => {
      const row: Record<string, number | string> = {
        month: mLabel,
        monthFull: MONTH_LABELS_FULL[mIdx],
      };
      activeBundles.forEach((b) => {
        const evs = entityEventsBySeason.get(b.seasonId) || [];
        let sum = 0;
        evs.forEach((ev) => {
          if (ev.monthIdx === mIdx && (!clipChartToCutoff || ev.dayOfYear <= cutoffDoy)) {
            sum += ev.points;
          }
        });
        row[`s_${b.seasonId}`] = Math.round(sum);
      });
      return row;
    }
  );

  // 3. Compute exact rank at cutoff per season & per-season summary metrics
  const computeRankMapAtCutoff = (
    bundle: SeasonTimelineBundle
  ): Map<string, { rank: number; pts: number; wins: number }> => {
    const scores: Array<{ key: string; pts: number; wins: number }> = [];
    if (entityMode === "team") {
      bundle.teams.forEach((t) => {
        const evs = filterEvents(t.events, categoryFilter, cutoffDoy);
        let pts = 0;
        let wins = 0;
        evs.forEach((e) => {
          pts += e.points;
          if (e.isWin) wins += 1;
        });
        scores.push({ key: t.normManager || t.normTeam, pts, wins });
      });
    } else {
      bundle.cyclists.forEach((c) => {
        const evs = filterEvents(c.events, categoryFilter, cutoffDoy);
        let pts = 0;
        let wins = 0;
        evs.forEach((e) => {
          pts += e.points;
          if (e.isWin) wins += 1;
        });
        if (pts > 0 || wins > 0) {
          scores.push({ key: c.normName, pts, wins });
        }
      });
    }
    scores.sort((a, b) => b.pts - a.pts || b.wins - a.wins);
    const map = new Map<string, { rank: number; pts: number; wins: number }>();
    scores.forEach((s, idx) => {
      map.set(s.key, { rank: idx + 1, pts: Math.round(s.pts), wins: s.wins });
    });
    return map;
  };

  const rankMaps = new Map<
    string,
    Map<string, { rank: number; pts: number; wins: number }>
  >();
  activeBundles.forEach((b) => {
    rankMaps.set(b.seasonId, computeRankMapAtCutoff(b));
  });

  const rawSeasonMetrics: SeasonEntityMetrics[] = activeBundles.map((b) => {
    const meta = entityMetaBySeason.get(b.seasonId)!;
    const allEvs = entityEventsBySeason.get(b.seasonId) || [];
    const cutoffEvs = allEvs.filter((e) => e.dayOfYear <= cutoffDoy);

    let ptsAtCutoff = 0;
    let winsAtCutoff = 0;
    const racesSet = new Set<string>();
    const racePts = new Map<string, number>();
    const riderPts = new Map<string, number>();

    cutoffEvs.forEach((ev) => {
      ptsAtCutoff += ev.points;
      if (ev.isWin) winsAtCutoff += 1;
      if (ev.points > 0) racesSet.add(ev.canonRace);
      racePts.set(ev.carrera, (racePts.get(ev.carrera) || 0) + ev.points);
      riderPts.set(ev.cyclist, (riderPts.get(ev.cyclist) || 0) + ev.points);
    });

    const ptsFullSeason = allEvs.reduce((acc, e) => acc + e.points, 0);

    let bestRaceName: string | null = null;
    let bestRacePts = 0;
    racePts.forEach((pts, rName) => {
      if (pts > bestRacePts) {
        bestRacePts = pts;
        bestRaceName = rName;
      }
    });

    let mvpOrOwnerLabel: string | null = null;
    if (entityMode === "team") {
      let bestRider: string | null = null;
      let bestRiderPts = 0;
      riderPts.forEach((pts, r) => {
        if (pts > bestRiderPts) {
          bestRiderPts = pts;
          bestRider = r;
        }
      });
      mvpOrOwnerLabel = bestRider
        ? `${bestRider} (${Math.round(bestRiderPts)} pts)`
        : null;
    } else {
      mvpOrOwnerLabel = meta.ownerLabel;
    }

    let rankAtCutoff: number | null = null;
    const rMap = rankMaps.get(b.seasonId)!;
    if (entityOption) {
      if (entityMode === "team") {
        const team = findTeamInSeason(b, entityOption.key, entityOption.aliases);
        if (team) {
          rankAtCutoff = rMap.get(team.normManager || team.normTeam)?.rank ?? null;
        }
      } else {
        rankAtCutoff = rMap.get(normalizeStr(entityOption.key))?.rank ?? null;
      }
    }

    const totalEntitiesInSeason =
      entityMode === "team" ? b.teams.length : rMap.size;

    const seasonRacesAtCutoff = b.raceDays.filter(
      (r) =>
        r.dayOfYear <= cutoffDoy &&
        (categoryFilter === "all" || r.categoryGroup === categoryFilter)
    ).length;

    return {
      seasonId: b.seasonId,
      label: b.label,
      color: colorBySeason[b.seasonId],
      found: meta.found,
      ptsAtCutoff: Math.round(ptsAtCutoff),
      ptsFullSeason: Math.round(ptsFullSeason),
      rankAtCutoff,
      totalEntitiesInSeason,
      winsAtCutoff,
      racesScoredAtCutoff: racesSet.size,
      seasonRacesAtCutoff,
      ppcAtCutoff: racesSet.size > 0 ? ptsAtCutoff / racesSet.size : 0,
      bestRaceName,
      bestRacePts: Math.round(bestRacePts),
      mvpOrOwnerLabel,
      draftRoundLabel: meta.roundLabel,
      maxDayOfYear: b.maxDayOfYear,
      maxDateLabel: b.maxDateLabel,
      maxRaceName: b.maxRaceName,
      deltaPtsVsBase: null,
      deltaPctVsBase: null,
      rankDiffVsBase: null,
    };
  });

  // Compute deltas against the base season (2nd selected season, if any)
  const baseMetric =
    rawSeasonMetrics.length >= 2 ? rawSeasonMetrics[1] : null;
  const seasonMetrics = rawSeasonMetrics.map((m) => {
    if (!baseMetric || m.seasonId === baseMetric.seasonId) return m;
    const deltaPts = m.ptsAtCutoff - baseMetric.ptsAtCutoff;
    const deltaPct =
      baseMetric.ptsAtCutoff > 0
        ? (deltaPts / baseMetric.ptsAtCutoff) * 100
        : null;
    const rankDiff =
      m.rankAtCutoff !== null && baseMetric.rankAtCutoff !== null
        ? baseMetric.rankAtCutoff - m.rankAtCutoff
        : null;
    return {
      ...m,
      deltaPtsVsBase: deltaPts,
      deltaPctVsBase: deltaPct,
      rankDiffVsBase: rankDiff,
    };
  });

  // 4. League-wide Inter-Season Table (Primary vs Base at cutoffDoy)
  const catalogForActive = buildEntityCatalog(
    baseBundle ? [primaryBundle, baseBundle] : [primaryBundle],
    entityMode
  );
  const primaryRankMap = rankMaps.get(primaryBundle.seasonId)!;
  const baseRankMap = baseBundle ? rankMaps.get(baseBundle.seasonId)! : null;

  const interSeasonRows: InterSeasonComparisonRow[] = catalogForActive
    .slice(0, entityMode === "team" ? 60 : 40)
    .map((opt) => {
      let primaryInfo: { rank: number; pts: number; wins: number } | undefined;
      let baseInfo: { rank: number; pts: number; wins: number } | undefined;
      let primaryTeamOrManager: string | undefined = opt.secondaryLabel;

      if (entityMode === "team") {
        const pTeam = findTeamInSeason(primaryBundle, opt.key, opt.aliases);
        if (pTeam) {
          primaryInfo = primaryRankMap.get(pTeam.normManager || pTeam.normTeam);
          primaryTeamOrManager = pTeam.managerName;
        }
        if (baseBundle && baseRankMap) {
          const bTeam = findTeamInSeason(baseBundle, opt.key, opt.aliases);
          if (bTeam) {
            baseInfo = baseRankMap.get(bTeam.normManager || bTeam.normTeam);
          }
        }
      } else {
        primaryInfo = primaryRankMap.get(normalizeStr(opt.key));
        if (baseRankMap) {
          baseInfo = baseRankMap.get(normalizeStr(opt.key));
        }
      }

      const primaryPts = primaryInfo?.pts ?? 0;
      const basePts = baseBundle ? baseInfo?.pts ?? 0 : null;
      const deltaPts = basePts !== null ? primaryPts - basePts : null;
      const deltaPct =
        basePts !== null && basePts > 0 && deltaPts !== null
          ? (deltaPts / basePts) * 100
          : null;
      const primaryRank = primaryInfo?.rank ?? null;
      const baseRank = baseInfo?.rank ?? null;
      const rankDiff =
        primaryRank !== null && baseRank !== null ? baseRank - primaryRank : null;

      return {
        entityKey: opt.key,
        label: opt.label,
        secondaryLabel: opt.secondaryLabel,
        primaryPts,
        basePts,
        deltaPts,
        deltaPct,
        primaryRank,
        baseRank,
        rankDiff,
        primaryWins: primaryInfo?.wins ?? 0,
        baseWins: baseBundle ? baseInfo?.wins ?? 0 : null,
        primaryTeamOrManager,
        aliases: opt.aliases,
      };
    });

  return {
    curveData,
    monthlyData,
    seasonMetrics,
    interSeasonRows,
    leagueAvgAtCutoff,
    primarySeasonId: primaryBundle.seasonId,
    baseSeasonId: baseBundle?.seasonId ?? null,
  };
}
