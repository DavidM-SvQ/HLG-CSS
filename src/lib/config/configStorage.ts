import localforage from "localforage";
import { supabase } from "../../supabase";
import { useDataStore } from "../stores/useDataStore";
import type { ConfigItemRow } from "../types";

export async function upsertGlobalConfigKeys(
  entries: Array<{ key: string; value: unknown }>
): Promise<ConfigItemRow[]> {
  const store = useDataStore.getState();
  let existingRows: ConfigItemRow[] = Array.isArray(store.files.configuracion?.data)
    ? [...(store.files.configuracion.data as ConfigItemRow[])]
    : [];

  const isSupabaseConfigured =
    Boolean((import.meta as any).env?.VITE_SUPABASE_URL) &&
    Boolean((import.meta as any).env?.VITE_SUPABASE_ANON_KEY);

  if (isSupabaseConfigured) {
    const { data: remoteRow, error: fetchErr } = await supabase
      .from("global_files")
      .select("data")
      .eq("id", "configuracion")
      .maybeSingle();

    if (!fetchErr && Array.isArray(remoteRow?.data)) {
      existingRows = [...(remoteRow.data as ConfigItemRow[])];
    }
  }

  const byKey = new Map<string, ConfigItemRow>();
  for (const row of existingRows) {
    if (row && typeof row.key === "string" && row.key.trim() !== "") {
      byKey.set(row.key, row);
    }
  }

  for (const entry of entries) {
    byKey.set(entry.key, { key: entry.key, value: entry.value });
  }

  const mergedRows = Array.from(byKey.values());
  const isoNow = new Date().toISOString();

  if (isSupabaseConfigured) {
    const { error: upsertErr } = await supabase.from("global_files").upsert({
      id: "configuracion",
      data: mergedRows,
      updated_at: isoNow,
    });
    if (upsertErr) throw upsertErr;
  }

  await localforage.setItem("global_file_configuracion", {
    data: mergedRows,
    updated_at: isoNow,
  });

  store.updateFile("configuracion", {
    data: mergedRows,
    updatedAt: isoNow,
    loading: false,
    error: null,
  });

  return mergedRows;
}
