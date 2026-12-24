import localforage from "localforage";
import { supabase } from "../../supabase";
import { normalizeRaceName } from "../cyclingDomain";

export type AiNarrativeKind = "chronicle" | "preview";
export type AiNarrativeTone = "periodistica" | "epica" | "analitica";

export interface CachedAiNarrative {
  id: string;
  season: string;
  raceName: string;
  kind: AiNarrativeKind;
  content: string;
  tone: AiNarrativeTone;
  model?: string;
  generatedBy?: string;
  updatedAt: string;
  storageSource?: "ai_narratives" | "global_files" | "local";
}

export const AI_TONE_OPTIONS: Array<{
  id: AiNarrativeTone;
  label: string;
  description: string;
}> = [
  {
    id: "periodistica",
    label: "Periodística",
    description: "Estilo prensa ciclista ágil y riguroso",
  },
  {
    id: "epica",
    label: "Épica",
    description: "Narrativa vibrante y literaria de gran clásica",
  },
  {
    id: "analitica",
    label: "Analítica",
    description: "Enfoque técnico de director deportivo con cifras",
  },
];

const memoryCache = new Map<string, CachedAiNarrative | null>();

export function buildNarrativeCacheId(
  season: string,
  kind: AiNarrativeKind,
  raceName: string
): string {
  const cleanSeason = String(season || "2026").trim();
  const canonRace = normalizeRaceName(raceName || "") || String(raceName || "").trim().toLowerCase();
  return `${cleanSeason}::${kind}::${canonRace}`;
}

function getLocalKey(id: string): string {
  return `ai_narrative_v1_${id}`;
}

function getGlobalFallbackDocId(season: string): string {
  return `${String(season || "2026").trim()}_ai_narratives`;
}

function isMissingTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || "").toUpperCase();
  const msg = String(error.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("could not find the table") ||
    msg.includes("does not exist") ||
    msg.includes("relation") && msg.includes("ai_narratives")
  );
}

async function readFallbackGlobalMap(
  season: string
): Promise<Record<string, CachedAiNarrative>> {
  try {
    const docId = getGlobalFallbackDocId(season);
    const { data, error } = await supabase
      .from("global_files")
      .select("data")
      .eq("id", docId)
      .maybeSingle();

    if (error || !data || !data.data || typeof data.data !== "object" || Array.isArray(data.data)) {
      return {};
    }
    return data.data as Record<string, CachedAiNarrative>;
  } catch {
    return {};
  }
}

async function writeFallbackGlobalEntry(
  season: string,
  entry: CachedAiNarrative
): Promise<boolean> {
  const docId = getGlobalFallbackDocId(season);
  const existing = await readFallbackGlobalMap(season);
  const nextMap: Record<string, CachedAiNarrative> = {
    ...existing,
    [entry.id]: { ...entry, storageSource: "global_files" },
  };
  const { error } = await supabase.from("global_files").upsert({
    id: docId,
    data: nextMap,
    updated_at: entry.updatedAt,
  });
  return !error;
}

async function deleteFallbackGlobalEntry(
  season: string,
  id: string
): Promise<boolean> {
  const docId = getGlobalFallbackDocId(season);
  const existing = await readFallbackGlobalMap(season);
  if (!(id in existing)) return true;
  const nextMap = { ...existing };
  delete nextMap[id];
  const { error } = await supabase.from("global_files").upsert({
    id: docId,
    data: nextMap,
    updated_at: new Date().toISOString(),
  });
  return !error;
}

export async function fetchCachedAiNarrative(params: {
  season: string;
  kind: AiNarrativeKind;
  raceName: string;
  isSupabaseConfigured: boolean;
  bypassMemory?: boolean;
}): Promise<CachedAiNarrative | null> {
  const { season, kind, raceName, isSupabaseConfigured, bypassMemory } = params;
  if (!raceName?.trim()) return null;

  const id = buildNarrativeCacheId(season, kind, raceName);

  if (!bypassMemory && memoryCache.has(id)) {
    return memoryCache.get(id) ?? null;
  }

  let localEntry: CachedAiNarrative | null = null;
  try {
    const cached = await localforage.getItem<CachedAiNarrative>(getLocalKey(id));
    if (cached && cached.content) {
      localEntry = cached;
    }
  } catch {
    // ignore localforage errors
  }

  if (!isSupabaseConfigured || (typeof navigator !== "undefined" && !navigator.onLine)) {
    memoryCache.set(id, localEntry);
    return localEntry;
  }

  try {
    const { data, error } = await supabase
      .from("ai_narratives")
      .select("id, season, race_name, kind, content, tone, model, generated_by, updated_at")
      .eq("id", id)
      .maybeSingle();

    if (!error && data) {
      const normalized: CachedAiNarrative = {
        id: data.id,
        season: data.season,
        raceName: data.race_name,
        kind: data.kind as AiNarrativeKind,
        content: data.content,
        tone: (data.tone || "periodistica") as AiNarrativeTone,
        model: data.model || undefined,
        generatedBy: data.generated_by || undefined,
        updatedAt: data.updated_at,
        storageSource: "ai_narratives",
      };
      memoryCache.set(id, normalized);
      localforage.setItem(getLocalKey(id), normalized).catch(() => {});
      return normalized;
    }

    if (error && isMissingTableError(error)) {
      const fallbackMap = await readFallbackGlobalMap(season);
      const found = fallbackMap[id] ?? null;
      if (found && found.content) {
        const normalized: CachedAiNarrative = {
          ...found,
          storageSource: "global_files",
        };
        memoryCache.set(id, normalized);
        localforage.setItem(getLocalKey(id), normalized).catch(() => {});
        return normalized;
      }
      memoryCache.set(id, localEntry);
      return localEntry;
    }

    // Table exists, no row found yet -> also check fallback global_files in case it was created prior to running SQL
    const fallbackMap = await readFallbackGlobalMap(season);
    const legacy = fallbackMap[id] ?? null;
    if (legacy && legacy.content) {
      const normalized: CachedAiNarrative = {
        ...legacy,
        storageSource: "global_files",
      };
      memoryCache.set(id, normalized);
      localforage.setItem(getLocalKey(id), normalized).catch(() => {});
      return normalized;
    }

    memoryCache.set(id, null);
    if (localEntry && localEntry.storageSource !== "local") {
      localforage.removeItem(getLocalKey(id)).catch(() => {});
    }
    return null;
  } catch {
    memoryCache.set(id, localEntry);
    return localEntry;
  }
}

export async function saveCachedAiNarrative(params: {
  season: string;
  kind: AiNarrativeKind;
  raceName: string;
  content: string;
  tone: AiNarrativeTone;
  model?: string;
  generatedBy?: string;
  isSupabaseConfigured: boolean;
}): Promise<{ entry: CachedAiNarrative; persistedRemote: boolean; storageSource: "ai_narratives" | "global_files" | "local" }> {
  const {
    season,
    kind,
    raceName,
    content,
    tone,
    model,
    generatedBy,
    isSupabaseConfigured,
  } = params;

  const id = buildNarrativeCacheId(season, kind, raceName);
  const nowIso = new Date().toISOString();

  const entry: CachedAiNarrative = {
    id,
    season: String(season || "2026").trim(),
    raceName: raceName.trim(),
    kind,
    content: content.trim(),
    tone,
    model,
    generatedBy,
    updatedAt: nowIso,
    storageSource: "local",
  };

  let persistedRemote = false;
  let storageSource: "ai_narratives" | "global_files" | "local" = "local";

  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase.from("ai_narratives").upsert({
        id: entry.id,
        season: entry.season,
        race_name: entry.raceName,
        kind: entry.kind,
        content: entry.content,
        tone: entry.tone,
        model: entry.model || null,
        generated_by: entry.generatedBy || null,
        updated_at: entry.updatedAt,
      });

      if (!error) {
        persistedRemote = true;
        storageSource = "ai_narratives";
      } else if (isMissingTableError(error)) {
        const ok = await writeFallbackGlobalEntry(entry.season, entry);
        if (ok) {
          persistedRemote = true;
          storageSource = "global_files";
        }
      }
    } catch {
      // keep local copy if remote fails
    }
  }

  const finalEntry: CachedAiNarrative = {
    ...entry,
    storageSource,
  };

  memoryCache.set(id, finalEntry);
  try {
    await localforage.setItem(getLocalKey(id), finalEntry);
  } catch {
    // ignore quota errors
  }

  return { entry: finalEntry, persistedRemote, storageSource };
}

export async function deleteCachedAiNarrative(params: {
  season: string;
  kind: AiNarrativeKind;
  raceName: string;
  isSupabaseConfigured: boolean;
}): Promise<boolean> {
  const { season, kind, raceName, isSupabaseConfigured } = params;
  const id = buildNarrativeCacheId(season, kind, raceName);

  memoryCache.set(id, null);
  try {
    await localforage.removeItem(getLocalKey(id));
  } catch {
    // ignore
  }

  if (!isSupabaseConfigured) return true;

  let ok = true;
  try {
    const { error } = await supabase.from("ai_narratives").delete().eq("id", id);
    if (error && !isMissingTableError(error)) {
      ok = false;
    }
  } catch {
    ok = false;
  }

  // Also clear any fallback entry in global_files if present
  try {
    await deleteFallbackGlobalEntry(season, id);
  } catch {
    // ignore
  }

  return ok;
}

async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  try {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore
  }
  return headers;
}

export async function generateAiChronicle(payload: {
  raceName: string;
  season: string;
  tone: AiNarrativeTone;
  teamsData: unknown;
  stagesData: unknown;
  retiredData: unknown;
  streaksAndStatsData: unknown;
  draftPicksData: unknown;
}): Promise<{ narrative: string; model?: string; tone: AiNarrativeTone; generatedAt: string }> {
  const headers = await getAdminAuthHeaders();
  const response = await fetch("/api/generate-narrative", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.narrative) {
    throw new Error(data?.error || "No se pudo generar la crónica con IA.");
  }

  return {
    narrative: String(data.narrative),
    model: data.model,
    tone: (data.tone || payload.tone) as AiNarrativeTone,
    generatedAt: data.generatedAt || new Date().toISOString(),
  };
}

export async function generateAiPreview(payload: {
  raceName: string;
  season: string;
  raceCategory: string;
  isStageRace: boolean;
  tone: AiNarrativeTone;
  baremoPool: number;
  totalStarters: number;
  historicalCoveragePct: number;
  teamsData: unknown;
  topCyclistsData: unknown;
  debutantesData: unknown;
}): Promise<{ preview: string; model?: string; tone: AiNarrativeTone; generatedAt: string }> {
  const headers = await getAdminAuthHeaders();
  const response = await fetch("/api/generate-preview", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.preview) {
    throw new Error(data?.error || "No se pudo generar la previa con IA.");
  }

  return {
    preview: String(data.preview),
    model: data.model,
    tone: (data.tone || payload.tone) as AiNarrativeTone,
    generatedAt: data.generatedAt || new Date().toISOString(),
  };
}
