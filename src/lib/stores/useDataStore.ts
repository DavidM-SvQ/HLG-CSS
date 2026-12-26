import { create } from 'zustand';
import { supabase } from '../../supabase';
import localforage from 'localforage';
import { loadGlobalFileData } from '../supabaseStorage';

import { AppState, FileState, SeasonOption } from '../types';

const initialFileState: FileState = { file: null, data: null, error: null, loading: true };

const defaultSeasonOptions: SeasonOption[] = [
  { id: "2026", label: "Temporada 2026 (En curso)", visible: true },
  { id: "2027", label: "Temporada 2027 (Histórico)", visible: true }
];

/**
 * Determines whether a given season ID represents the original/legacy 2026 season
 * that may fall back to legacy unprefixed global_files IDs (e.g. "resultados")
 * or "2026_*" records if the user customized the season ID/label.
 * Brand-new seasons (e.g. "2027", "2028") return false so they stay strictly isolated.
 */
export function isLegacyOwnerSeason(
  season: string,
  seasonOptions: SeasonOption[],
  activeSeason: string
): boolean {
  const norm = String(season || "").trim().toLowerCase();
  if (!norm) return true;
  if (norm === "2026" || norm.includes("2026")) return true;

  const matchedOption = seasonOptions.find(
    (o) => String(o.id || "").trim().toLowerCase() === norm
  );
  if (matchedOption?.label && matchedOption.label.toLowerCase().includes("2026")) {
    return true;
  }

  const any2026Exists = seasonOptions.some(
    (o) =>
      String(o.id || "").includes("2026") ||
      String(o.label || "").includes("2026")
  );
  if (!any2026Exists && season === activeSeason) {
    return true;
  }

  return false;
}

/**
 * Returns the ordered candidate IDs in global_files/localforage for a seasonal file.
 */
function getCandidateIds(
  id: keyof AppState,
  season: string,
  seasonOptions: SeasonOption[],
  activeSeason: string
): string[] {
  const candidates: string[] = [];
  const rawSeason = String(season || "2026");
  const trimmedSeason = rawSeason.trim();

  candidates.push(`${rawSeason}_${id}`);
  if (trimmedSeason && trimmedSeason !== rawSeason) {
    candidates.push(`${trimmedSeason}_${id}`);
  }

  if (isLegacyOwnerSeason(rawSeason, seasonOptions, activeSeason)) {
    const canon2026 = `2026_${id}`;
    if (!candidates.includes(canon2026)) {
      candidates.push(canon2026);
    }
    candidates.push(String(id));
  }

  return candidates;
}

const SEASONAL_FILE_KEYS: (keyof AppState)[] = [
  "carreras",
  "ciclistas",
  "elecciones",
  "equipos",
  "puntos",
  "resultados",
  "startlist",
];

/**
 * Maps a raw Supabase `global_files.id` (e.g. "2026_resultados", "resultados", "configuracion")
 * to its logical `AppState` key ONLY if it belongs to the currently selected season (or global config).
 * Returns `null` for chunk rows or updates belonging to a different season.
 */
export function resolveRealtimeFileKey(
  recordId: string,
  selectedSeason: string,
  seasonOptions: SeasonOption[],
  activeSeason: string
): keyof AppState | null {
  if (!recordId || recordId.includes("__chunk_")) return null;
  if (recordId === "configuracion") return "configuracion";

  for (const key of SEASONAL_FILE_KEYS) {
    const candidates = getCandidateIds(key, selectedSeason, seasonOptions, activeSeason);
    if (candidates.includes(recordId)) {
      return key;
    }
  }
  return null;
}

export const parseSeasonConfigFromData = (
  data: any[]
): { activeSeason?: string; availableSeasons?: string[]; seasonOptions?: SeasonOption[] } => {
  if (!Array.isArray(data)) return {};

  const activeSeasonVal = data.find((item: any) => item.key === "active_season")?.value;
  const availableSeasonsVal = data.find((item: any) => item.key === "available_seasons")?.value;
  const seasonOptionsVal = data.find((item: any) => item.key === "season_options")?.value;

  const activeSeason = activeSeasonVal ? String(activeSeasonVal).trim() : undefined;
  let seasonOptions: SeasonOption[] | undefined;
  let availableSeasons: string[] | undefined;

  if (seasonOptionsVal) {
    try {
      const parsed = typeof seasonOptionsVal === "string" ? JSON.parse(seasonOptionsVal) : seasonOptionsVal;
      if (Array.isArray(parsed) && parsed.length > 0) {
        seasonOptions = parsed
          .map((item: any) => ({
            id: String(item.id || item.value || "").trim(),
            label: String(item.label || item.name || item.id || "").trim(),
            visible: item.visible !== false,
          }))
          .filter((o) => o.id);
        availableSeasons = seasonOptions.map((o) => o.id);
      }
    } catch (e) {
      console.warn("Could not parse season_options:", e);
    }
  }

  if (!seasonOptions && availableSeasonsVal) {
    try {
      const parsed = typeof availableSeasonsVal === "string" ? JSON.parse(availableSeasonsVal) : availableSeasonsVal;
      if (Array.isArray(parsed) && parsed.length > 0) {
        availableSeasons = parsed.map((s: any) => String(s).trim()).filter(Boolean);
      }
    } catch {
      if (typeof availableSeasonsVal === "string") {
        availableSeasons = availableSeasonsVal
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean);
      }
    }

    if (availableSeasons && availableSeasons.length > 0) {
      const currentActive = activeSeason || "2026";
      seasonOptions = availableSeasons.map((s) => ({
        id: s,
        label: s === currentActive ? `${s} (En curso)` : `${s} (Histórico)`,
        visible: true,
      }));
    }
  }

  return { activeSeason, availableSeasons, seasonOptions };
};

export type SyncStatus = "idle" | "checking" | "syncing" | "synced" | "offline";

interface DataStore {
  files: AppState;
  selectedSeason: string;
  activeSeason: string;
  availableSeasons: string[];
  seasonOptions: SeasonOption[];
  hasUserSelectedSeason: boolean;
  syncStatus: SyncStatus;
  syncPendingCount: number;
  setFiles: (updater: AppState | ((prev: AppState) => AppState)) => void;
  updateFile: (fileKey: keyof AppState, state: Partial<FileState>) => void;
  setSelectedSeason: (season: string, isSupabaseConfigured?: boolean, userInitiated?: boolean) => Promise<void>;
  setActiveSeason: (season: string) => void;
  setAvailableSeasons: (seasons: string[]) => void;
  setSeasonOptions: (options: SeasonOption[]) => void;

  // Hybrid cache actions
  fetchGlobalFile: (
    id: keyof AppState,
    force?: boolean,
    isSupabaseConfigured?: boolean,
    seasonOverride?: string
  ) => Promise<void>;
  initializeGlobalFiles: (isSupabaseConfigured: boolean) => Promise<void>;
}

const ESSENTIAL_FILES: (keyof AppState)[] = [
  "carreras",
  "ciclistas",
  "elecciones",
  "equipos",
  "puntos",
  "resultados",
  "startlist",
];

let activeInitPromise: Promise<void> | null = null;
let lastInitSupabaseFlag: boolean | null = null;

export const useDataStore = create<DataStore>((set, get) => ({
  files: {
    carreras: initialFileState,
    ciclistas: initialFileState,
    elecciones: initialFileState,
    equipos: initialFileState,
    puntos: initialFileState,
    resultados: initialFileState,
    startlist: initialFileState,
    configuracion: initialFileState,
  },
  selectedSeason: "2026",
  activeSeason: "2026",
  availableSeasons: ["2026", "2027"],
  seasonOptions: defaultSeasonOptions,
  hasUserSelectedSeason: false,
  syncStatus: "idle",
  syncPendingCount: 0,

  setFiles: (updater) =>
    set((state) => ({
      files: typeof updater === "function" ? updater(state.files) : updater,
    })),

  updateFile: (fileKey, chunk) =>
    set((state) => ({
      files: {
        ...state.files,
        [fileKey]: {
          ...state.files[fileKey],
          ...chunk,
        },
      },
    })),

  setActiveSeason: (season: string) => set({ activeSeason: season }),
  setAvailableSeasons: (seasons: string[]) => set({ availableSeasons: seasons }),
  setSeasonOptions: (options: SeasonOption[]) =>
    set({
      seasonOptions: options,
      availableSeasons: options.map((o) => o.id),
    }),

  setSelectedSeason: async (season: string, isSupabaseConfigured = false, userInitiated = true) => {
    set({
      selectedSeason: season,
      ...(userInitiated ? { hasUserSelectedSeason: true } : {}),
    });

    // Put seasonal files in loading state
    set((prev) => ({
      files: {
        ...prev.files,
        ...ESSENTIAL_FILES.reduce(
          (acc, k) => ({
            ...acc,
            [k]: { ...prev.files[k], loading: true, data: null, error: null },
          }),
          {}
        ),
      },
    }));

    // Fetch in parallel for this season
    await Promise.allSettled(
      ESSENTIAL_FILES.map((id) => get().fetchGlobalFile(id, false, isSupabaseConfigured, season))
    );
  },

  fetchGlobalFile: async (id, force = false, isSupabaseConfigured = false, seasonOverride?: string) => {
    let trackedSync = false;
    const beginSync = () => {
      if (trackedSync) return;
      trackedSync = true;
      set((state) => ({
        syncPendingCount: state.syncPendingCount + 1,
        syncStatus: "syncing",
      }));
    };
    const endSync = (statusOnDone: SyncStatus = "synced") => {
      if (!trackedSync) return;
      trackedSync = false;
      set((state) => {
        const nextCount = Math.max(0, state.syncPendingCount - 1);
        return {
          syncPendingCount: nextCount,
          syncStatus: nextCount > 0 ? "syncing" : statusOnDone,
        };
      });
    };

    try {
      if (id === "configuracion") {
        // Global configuration is shared across seasons
        const cachedEntry: any = await localforage.getItem("global_file_configuracion");

        if (cachedEntry) {
          set((prev) => ({
            files: {
              ...prev.files,
              configuracion: {
                ...prev.files.configuracion,
                data: cachedEntry.data,
                loading: false,
                updatedAt: cachedEntry.updated_at,
              },
            },
          }));

          if (Array.isArray(cachedEntry.data)) {
            const { activeSeason, availableSeasons, seasonOptions } = parseSeasonConfigFromData(cachedEntry.data);
            if (activeSeason) set({ activeSeason });
            if (availableSeasons) set({ availableSeasons });
            if (seasonOptions) set({ seasonOptions });
          }
        }

        if (isSupabaseConfigured && navigator.onLine) {
          beginSync();
          const { data, error } = await supabase
            .from("global_files")
            .select("*")
            .eq("id", "configuracion")
            .single();

          if (!error && data) {
            await localforage.setItem("global_file_configuracion", {
              data: data.data,
              updated_at: data.updated_at,
            });

            set((prev) => ({
              files: {
                ...prev.files,
                configuracion: {
                  file: null,
                  data: data.data,
                  error: null,
                  loading: false,
                  updatedAt: data.updated_at,
                },
              },
            }));

            if (Array.isArray(data.data)) {
              const { activeSeason, availableSeasons, seasonOptions } = parseSeasonConfigFromData(data.data);
              if (activeSeason) set({ activeSeason });
              if (availableSeasons) set({ availableSeasons });
              if (seasonOptions) set({ seasonOptions });
            }
          } else {
            set((prev) => ({
              files: { ...prev.files, configuracion: { ...prev.files.configuracion, loading: false } },
            }));
          }
          endSync("synced");
        } else if (isSupabaseConfigured && !navigator.onLine) {
          set({ syncStatus: "offline" });
        }
        return;
      }

      // Seasonal data files
      const stateSnapshot = get();
      const season = seasonOverride || stateSnapshot.selectedSeason || stateSnapshot.activeSeason || "2026";
      const candidates = getCandidateIds(id, season, stateSnapshot.seasonOptions, stateSnapshot.activeSeason);
      const seasonScopedId = candidates[0];

      // 1. Try localforage across ordered candidates (prefer non-empty arrays)
      let cachedEntry: any = null;
      for (const candidateId of candidates) {
        const entry: any = await localforage.getItem(`global_file_${candidateId}`);
        if (entry?.data && (entry.data.__isChunked || !Array.isArray(entry.data))) {
          try {
            await localforage.removeItem(`global_file_${candidateId}`);
          } catch {
            // ignore
          }
          continue;
        }
        if (entry && Array.isArray(entry.data)) {
          if (entry.data.length > 0) {
            cachedEntry = entry;
            break;
          }
          if (!cachedEntry) {
            cachedEntry = entry;
          }
        }
      }

      if (!isSupabaseConfigured) {
        if (cachedEntry && Array.isArray(cachedEntry.data)) {
          set((prev) => ({
            files: {
              ...prev.files,
              [id]: {
                ...prev.files[id],
                data: cachedEntry.data,
                loading: false,
                updatedAt: cachedEntry.updated_at,
              },
            },
          }));
        } else {
          set((prev) => ({
            files: { ...prev.files, [id]: { ...prev.files[id], loading: false } },
          }));
        }
        return;
      }

      if (!force && cachedEntry && Array.isArray(cachedEntry.data)) {
        set((prev) => ({
          files: {
            ...prev.files,
            [id]: {
              file: null,
              data: cachedEntry.data,
              error: null,
              loading: false,
              updatedAt: cachedEntry.updated_at,
            },
          },
        }));

        if (navigator.onLine) {
          supabase
            .from("global_files")
            .select("updated_at, id")
            .in("id", candidates)
            .then(({ data: metaList }) => {
              if (!Array.isArray(metaList)) return;
              const matched = candidates
                .map((cid) => metaList.find((m) => m.id === cid))
                .find(Boolean);
              if (matched && matched.updated_at !== cachedEntry.updated_at) {
                get().fetchGlobalFile(id, true, isSupabaseConfigured, season);
              }
            });
        }
        return;
      }

      if (!navigator.onLine) {
        set((prev) => ({
          syncStatus: "offline",
          files: { ...prev.files, [id]: { ...prev.files[id], loading: false, error: "Offline" } },
        }));
        return;
      }

      beginSync();

      // 2. Query Supabase by priority without downloading full payloads for lower-priority legacy duplicates
      let remoteData: any = null;
      let remoteUpdatedAt: string | undefined;

      let orderedCandidateIds: string[] = candidates;
      if (candidates.length > 1) {
        const { data: metaRecords, error: metaQueryError } = await supabase
          .from("global_files")
          .select("id")
          .in("id", candidates);

        if (metaQueryError) {
          console.warn(`Supabase metadata query error for ${id} (${candidates.join(", ")}):`, metaQueryError);
        } else if (Array.isArray(metaRecords)) {
          const existingSet = new Set(metaRecords.map((r: any) => r.id));
          orderedCandidateIds = candidates.filter((cid) => existingSet.has(cid));
        }
      }

      for (const cid of orderedCandidateIds) {
        const { data: rec, error: queryError } = await supabase
          .from("global_files")
          .select("*")
          .eq("id", cid)
          .maybeSingle();

        if (queryError) {
          console.warn(`Supabase query error for ${id} (${cid}):`, queryError);
          continue;
        }
        if (!rec) continue;

        const loaded = await loadGlobalFileData(supabase, rec);
        if (loaded?.data && Array.isArray(loaded.data)) {
          if (loaded.data.length > 0) {
            remoteData = loaded.data;
            remoteUpdatedAt = loaded.updated_at;
            break;
          }
          if (!remoteData) {
            remoteData = loaded.data;
            remoteUpdatedAt = loaded.updated_at;
          }
        }
      }

      if (remoteData && Array.isArray(remoteData)) {
        // Store once under the canonical seasonScopedId (checked first on read) to avoid doubling IndexedDB usage
        await localforage.setItem(`global_file_${seasonScopedId}`, {
          data: remoteData,
          updated_at: remoteUpdatedAt,
        });

        // Only apply if user hasn't switched to a different season mid-flight
        if (get().selectedSeason === season) {
          set((prev) => ({
            files: {
              ...prev.files,
              [id]: {
                file: null,
                data: remoteData,
                error: null,
                loading: false,
                updatedAt: remoteUpdatedAt,
              },
            },
          }));
        }
      } else {
        if (get().selectedSeason === season) {
          set((prev) => ({
            files: { ...prev.files, [id]: { ...prev.files[id], loading: false, data: null } },
          }));
        }
      }
    } catch (e) {
      console.error(`Error in fetchGlobalFile for ${id} (season: ${seasonOverride || get().selectedSeason}):`, e);
      set((prev) => ({
        files: { ...prev.files, [id]: { ...prev.files[id], loading: false } },
      }));
    } finally {
      endSync(navigator.onLine ? "synced" : "offline");
    }
  },

  initializeGlobalFiles: async (isSupabaseConfigured) => {
    // Deduplicate overlapping calls (e.g., AuthProvider mounting + isAuthReady flip)
    if (activeInitPromise && lastInitSupabaseFlag === isSupabaseConfigured) {
      return activeInitPromise;
    }

    lastInitSupabaseFlag = isSupabaseConfigured;

    const runInit = async () => {
      let season = get().selectedSeason || get().activeSeason || "2026";

      // 1. Read config cache first so we boot directly into the configured activeSeason
      try {
        const configCache: any = await localforage.getItem("global_file_configuracion");
        if (configCache && Array.isArray(configCache.data)) {
          const { activeSeason, availableSeasons, seasonOptions } = parseSeasonConfigFromData(configCache.data);
          if (availableSeasons) set({ availableSeasons });
          if (seasonOptions) set({ seasonOptions });
          if (activeSeason) {
            set({ activeSeason });
            if (!get().hasUserSelectedSeason) {
              season = activeSeason;
              set({ selectedSeason: activeSeason });
            }
          }
        }

        const snap = get();
        const seasonCaches = await Promise.all(
          ESSENTIAL_FILES.map(async (id) => {
            const candidates = getCandidateIds(id, season, snap.seasonOptions, snap.activeSeason);
            let fallbackEmpty: any = null;
            for (const cid of candidates) {
              const item: any = await localforage.getItem(`global_file_${cid}`);
              if (item?.data && (item.data.__isChunked || !Array.isArray(item.data))) {
                try {
                  await localforage.removeItem(`global_file_${cid}`);
                } catch {
                  // ignore
                }
                continue;
              }
              if (item && Array.isArray(item.data)) {
                if (item.data.length > 0) {
                  return { id, item };
                }
                if (!fallbackEmpty) {
                  fallbackEmpty = item;
                }
              }
            }
            return { id, item: fallbackEmpty };
          })
        );

        set((prev) => {
          const nextFiles = { ...prev.files };
          if (configCache) {
            nextFiles.configuracion = {
              ...nextFiles.configuracion,
              data: configCache.data,
              loading: false,
              updatedAt: configCache.updated_at,
            };
          }
          seasonCaches.forEach(({ id, item }) => {
            if (item && Array.isArray(item.data)) {
              nextFiles[id] = {
                file: null,
                data: item.data,
                error: null,
                loading: false,
                updatedAt: item.updated_at,
              };
            }
          });
          return { files: nextFiles };
        });
      } catch (e) {
        console.warn("Could not batch load cached files from localforage:", e);
      }

      // 2. If offline or unconfigured, stop loading spinners gracefully
      if (!isSupabaseConfigured || !navigator.onLine) {
        set((prev) => {
          const nextFiles: AppState = { ...prev.files };
          (Object.keys(nextFiles) as (keyof AppState)[]).forEach((key) => {
            if (nextFiles[key].loading && !nextFiles[key].data) {
              nextFiles[key] = { ...nextFiles[key], loading: false };
            }
          });
          return {
            files: nextFiles,
            syncStatus: !navigator.onLine ? "offline" : "idle",
          };
        });
        return;
      }

      set({ syncStatus: "checking" });

      try {
        // Query metadata timestamps for all files in ONE fast call
        const { data: remoteMeta, error: metaError } = await supabase
          .from("global_files")
          .select("id, updated_at");

        if (!metaError && Array.isArray(remoteMeta)) {
          const metaMap = new Map<string, string>(remoteMeta.map((m: any) => [m.id, m.updated_at]));

          // Step A: Refresh configuracion FIRST so an active_season change takes effect cleanly
          const currentConfig = get().files.configuracion;
          const configRemoteUpdated = metaMap.get("configuracion");
          if (!currentConfig.data || (configRemoteUpdated && currentConfig.updatedAt !== configRemoteUpdated)) {
            await get().fetchGlobalFile("configuracion", true, isSupabaseConfigured);
          }

          // Step B: If remote config changed activeSeason and user hasn't picked another season manually, switch cleanly
          const afterConfig = get();
          let effectiveSeason = afterConfig.selectedSeason || afterConfig.activeSeason || "2026";
          const seasonSwitched =
            !afterConfig.hasUserSelectedSeason &&
            afterConfig.activeSeason &&
            effectiveSeason !== afterConfig.activeSeason;

          if (seasonSwitched) {
            effectiveSeason = afterConfig.activeSeason;
            set((prev) => ({
              selectedSeason: effectiveSeason,
              files: {
                ...prev.files,
                ...ESSENTIAL_FILES.reduce(
                  (acc, k) => ({
                    ...acc,
                    [k]: { ...prev.files[k], loading: true, data: null, error: null },
                  }),
                  {}
                ),
              },
            }));
          }

          // Step C: Fetch any missing or updated seasonal files in parallel
          const currentSnap = get();
          const fetches: Promise<void>[] = [];

          ESSENTIAL_FILES.forEach((id) => {
            const candidates = getCandidateIds(
              id,
              effectiveSeason,
              currentSnap.seasonOptions,
              currentSnap.activeSeason
            );
            const remoteUpdated = candidates.map((cid) => metaMap.get(cid)).find(Boolean);
            const currentFile = currentSnap.files[id];

            const hasAnyRemoteCandidate = candidates.some((cid) => metaMap.has(cid));
            const isEmptyArrayCache = Array.isArray(currentFile.data) && currentFile.data.length === 0;

            if (
              seasonSwitched ||
              !currentFile.data ||
              (isEmptyArrayCache && hasAnyRemoteCandidate) ||
              (remoteUpdated && currentFile.updatedAt !== remoteUpdated)
            ) {
              fetches.push(get().fetchGlobalFile(id, true, isSupabaseConfigured, effectiveSeason));
            }
          });

          if (fetches.length > 0) {
            await Promise.allSettled(fetches);
          } else {
            set((state) => ({
              syncStatus: state.syncPendingCount > 0 ? "syncing" : "synced",
            }));
          }
        } else {
          // Fallback: if metadata listing failed, fetch configuracion + essential files directly
          await get().fetchGlobalFile("configuracion", true, isSupabaseConfigured);
          const effectiveSeason = get().selectedSeason || get().activeSeason || "2026";
          await Promise.allSettled(
            ESSENTIAL_FILES.map((id) =>
              get().fetchGlobalFile(id, true, isSupabaseConfigured, effectiveSeason)
            )
          );
        }
      } catch (err) {
        console.warn("Background metadata check failed:", err);
        set((state) => ({
          syncStatus: state.syncPendingCount > 0 ? "syncing" : navigator.onLine ? "idle" : "offline",
        }));
      } finally {
        // Ensure no file stays stuck in loading: true
        set((prev) => {
          const nextFiles: AppState = { ...prev.files };
          let changed = false;
          (Object.keys(nextFiles) as (keyof AppState)[]).forEach((key) => {
            if (nextFiles[key].loading) {
              nextFiles[key] = { ...nextFiles[key], loading: false };
              changed = true;
            }
          });
          return changed ? { files: nextFiles } : prev;
        });
      }
    };

    activeInitPromise = runInit().finally(() => {
      activeInitPromise = null;
    });

    return activeInitPromise;
  },
}));
