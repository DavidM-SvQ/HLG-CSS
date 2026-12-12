import type { SupabaseClient } from "@supabase/supabase-js";

export const CHUNK_SIZE = 10000;

interface GlobalFileRow {
  id: string;
  data: unknown;
  updated_at?: string;
}

interface ChunkManifest {
  __isChunked: true;
  chunkCount: number;
  totalRows: number;
}

function isChunkManifest(value: unknown): value is ChunkManifest {
  return (
    typeof value === "object" &&
    value !== null &&
    "__isChunked" in value &&
    (value as { __isChunked?: unknown }).__isChunked === true
  );
}

/**
 * Helper to perform upsert with automatic retries and exponential backoff
 * to shield against transient network or lock hiccups.
 */
async function upsertWithRetry(
  supabase: SupabaseClient,
  row: { id: string; data: unknown; updated_at: string },
  maxRetries = 3
): Promise<{ error: { message?: string } | null }> {
  let lastError: { message?: string } | null = null;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const res = await supabase.from("global_files").upsert(row);
      if (!res.error) {
        return { error: null };
      }
      lastError = res.error;
    } catch (err: unknown) {
      lastError = err instanceof Error ? { message: err.message } : { message: String(err) };
    }

    if (attempt < maxRetries) {
      // Exponential backoff: 250ms, 500ms...
      await new Promise((resolve) => setTimeout(resolve, attempt * 250));
    }
  }
  return { error: lastError };
}

/**
 * Saves data to Supabase global_files table.
 * If data is an array with more than CHUNK_SIZE rows, it is automatically chunked
 * into separate rows (e.g. id__chunk_0, id__chunk_1) and a manifest row (id) to prevent
 * PostgreSQL statement timeouts on large datasets (e.g. 70k+ rows).
 */
export async function saveGlobalFile(
  supabase: SupabaseClient,
  id: string,
  data: unknown,
  isoDate: string = new Date().toISOString()
): Promise<void> {
  if (Array.isArray(data) && data.length > CHUNK_SIZE) {
    const chunkCount = Math.ceil(data.length / CHUNK_SIZE);

    // 1. Save all chunks sequentially to avoid saturating connection/pool
    for (let i = 0; i < chunkCount; i++) {
      const slice = data.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      const chunkId = `${id}__chunk_${i}`;
      const { error } = await upsertWithRetry(supabase, {
        id: chunkId,
        data: slice,
        updated_at: isoDate,
      });
      if (error) {
        throw new Error(
          `Error guardando bloque ${i + 1}/${chunkCount} de ${id}: ${error.message || JSON.stringify(error)}`
        );
      }
    }

    // 2. Save manifest
    const manifest: ChunkManifest = { __isChunked: true, chunkCount, totalRows: data.length };
    const { error: manifestError } = await upsertWithRetry(supabase, {
      id,
      data: manifest,
      updated_at: isoDate,
    });
    if (manifestError) {
      throw new Error(
        `Error guardando índice principal de ${id}: ${manifestError.message || JSON.stringify(manifestError)}`
      );
    }

    // 3. Clean up any obsolete extra chunks if chunkCount decreased
    try {
      const { data: existingChunks } = await supabase
        .from("global_files")
        .select("id")
        .like("id", `${id}__chunk_%`);

      const activeChunkIds = new Set(
        Array.from({ length: chunkCount }, (_, i) => `${id}__chunk_${i}`)
      );
      const obsoleteIds = ((existingChunks || []) as Array<{ id: string }>)
        .map((c) => c.id)
        .filter((chunkId) => !activeChunkIds.has(chunkId));

      if (obsoleteIds.length > 0) {
        await supabase.from("global_files").delete().in("id", obsoleteIds);
      }
    } catch {
      // Non-fatal cleanup
    }
  } else {
    // Normal single-record upsert
    const { error } = await upsertWithRetry(supabase, {
      id,
      data,
      updated_at: isoDate,
    });
    if (error) {
      throw new Error(`Error Supabase al guardar ${id}: ${error.message || JSON.stringify(error)}`);
    }

    // Clean up any legacy chunks if data shrank below CHUNK_SIZE
    try {
      const { data: existingChunks } = await supabase
        .from("global_files")
        .select("id")
        .like("id", `${id}__chunk_%`);
      if (existingChunks && existingChunks.length > 0) {
        await supabase
          .from("global_files")
          .delete()
          .in("id", (existingChunks as Array<{ id: string }>).map((c) => c.id));
      }
    } catch {
      // Non-fatal
    }
  }
}

/**
 * Loads and reconstructs a global_file record.
 * If the record is chunked (__isChunked: true), it loads all parts in batch,
 * orders them, and combines them back into the complete original array.
 */
export async function loadGlobalFileData(
  supabase: SupabaseClient,
  record: GlobalFileRow | null
): Promise<{ data: unknown; updated_at?: string } | null> {
  if (!record) return null;

  if (isChunkManifest(record.data)) {
    const chunkCount = record.data.chunkCount || 0;
    if (chunkCount === 0) {
      return { data: [], updated_at: record.updated_at };
    }

    const chunkIds = Array.from({ length: chunkCount }, (_, i) => `${record.id}__chunk_${i}`);
    const { data: chunkRecords, error } = await supabase
      .from("global_files")
      .select("id, data")
      .in("id", chunkIds);

    if (error) {
      throw new Error(`Error al recuperar bloques de ${record.id}: ${error.message}`);
    }

    const sortedChunks = ((chunkRecords || []) as GlobalFileRow[]).sort((a, b) => {
      const idxA = parseInt(a.id.split("__chunk_").pop() || "0", 10);
      const idxB = parseInt(b.id.split("__chunk_").pop() || "0", 10);
      return idxA - idxB;
    });

    const fullArray = sortedChunks.flatMap((c) => (Array.isArray(c.data) ? c.data : []));
    return {
      data: fullArray,
      updated_at: record.updated_at,
    };
  }

  return {
    data: record.data,
    updated_at: record.updated_at,
  };
}
