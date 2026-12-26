import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import localforage from "localforage";
import { toast } from "sonner";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  CircleDashed,
  Copy,
  Crown,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Rocket,
  Sparkles,
  Tag,
} from "lucide-react";
import { supabase } from "../../../supabase";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useHallOfFame } from "../../../lib/hooks/useHallOfFame";
import { loadGlobalFileData, saveGlobalFile } from "../../../lib/supabaseStorage";
import {
  isLegacyOwnerSeason,
  parseSeasonConfigFromData,
  useDataStore,
} from "../../../lib/stores/useDataStore";
import { upsertGlobalConfigKeys } from "../../../lib/config/configStorage";
import type { SeasonOption } from "../../../lib/types";
import { Button } from "../../ui/button";
import { SeasonsConfigCard } from "./configuracion/SeasonsConfigCard";
import type { AdminTabId } from "../../AdminNav";

interface AdminSeasonsViewProps {
  onNavigateTab: (tab: AdminTabId) => void;
}

const CORE_TABLES: Array<{ id: "carreras" | "puntos" | "equipos" | "ciclistas" | "elecciones" | "resultados"; label: string }> = [
  { id: "puntos", label: "Puntos" },
  { id: "equipos", label: "Equipos" },
  { id: "carreras", label: "Carreras" },
  { id: "ciclistas", label: "Ciclistas" },
  { id: "elecciones", label: "Elecciones" },
  { id: "resultados", label: "Resultados" },
];

type TableAuditMap = Record<string, { exists: boolean; updatedAt?: string }>;

function parseStoredSeasonsFallback(raw: unknown): string[] {
  if (!raw) return ["2026", "2027"];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed) && parsed.length > 0) return parsed.map(String);
  } catch {
    if (typeof raw === "string") {
      return raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return ["2026", "2027"];
}

export function AdminSeasonsView({ onNavigateTab }: AdminSeasonsViewProps) {
  const { isSupabaseConfigured } = useAuth();
  const { data: hofData } = useHallOfFame();

  const {
    files,
    setSelectedSeason,
    setActiveSeason,
    setAvailableSeasons,
    setSeasonOptions,
  } = useDataStore(
    useShallow((s) => ({
      files: s.files,
      setSelectedSeason: s.setSelectedSeason,
      setActiveSeason: s.setActiveSeason,
      setAvailableSeasons: s.setAvailableSeasons,
      setSeasonOptions: s.setSeasonOptions,
    }))
  );

  const configuracionData = files.configuracion?.data || [];

  const getValue = useCallback(
    (key: string, defaultValue: unknown) => {
      const item = configuracionData.find((entry: any) => entry.key === key);
      return item === undefined ? defaultValue : item.value;
    },
    [configuracionData]
  );

  const [activeSeasonConfig, setActiveSeasonConfig] = useState<string>(() =>
    String(getValue("active_season", "2026") || "2026")
  );

  const [seasonOptionsConfig, setSeasonOptionsConfig] = useState<SeasonOption[]>(() => {
    const { seasonOptions } = parseSeasonConfigFromData(configuracionData);
    if (seasonOptions && seasonOptions.length > 0) return seasonOptions;
    const initialAvailable = parseStoredSeasonsFallback(
      getValue("available_seasons", ["2026", "2027"])
    );
    const active = String(getValue("active_season", "2026") || "2026");
    return initialAvailable.map((s) => ({
      id: s,
      label: s === active ? `${s} (En curso)` : `${s} (Histórico)`,
      visible: true,
    }));
  });

  const [newSeasonId, setNewSeasonId] = useState("");
  const [newSeasonLabel, setNewSeasonLabel] = useState("");
  const [newSeasonVisible, setNewSeasonVisible] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Season transition assistant state
  const [sourceSeason, setSourceSeason] = useState<string>(() =>
    String(getValue("active_season", "2026") || "2026")
  );
  const [targetSeason, setTargetSeason] = useState<string>(() => {
    const current = Number.parseInt(String(getValue("active_season", "2026") || "2026"), 10);
    return Number.isFinite(current) ? String(current + 1) : "2027";
  });
  const [tableAudit, setTableAudit] = useState<TableAuditMap>({});
  const [isAuditing, setIsAuditing] = useState(false);
  const [isCloningTables, setIsCloningTables] = useState(false);
  const [cloneSelection, setCloneSelection] = useState<{
    puntos: boolean;
    equipos: boolean;
    carreras: boolean;
  }>({
    puntos: true,
    equipos: true,
    carreras: false,
  });

  const configuracionDataString = JSON.stringify(configuracionData);

  useEffect(() => {
    const { activeSeason, seasonOptions } = parseSeasonConfigFromData(configuracionData);
    const resolvedActive = activeSeason || String(getValue("active_season", "2026") || "2026");
    setActiveSeasonConfig(resolvedActive);

    if (seasonOptions && seasonOptions.length > 0) {
      setSeasonOptionsConfig(seasonOptions);
    } else {
      const initialAvailable = parseStoredSeasonsFallback(
        getValue("available_seasons", ["2026", "2027"])
      );
      setSeasonOptionsConfig(
        initialAvailable.map((s) => ({
          id: s,
          label: s === resolvedActive ? `${s} (En curso)` : `${s} (Histórico)`,
          visible: true,
        }))
      );
    }
  }, [configuracionDataString]);

  const persistSeasons = useCallback(
    async (
      nextActive: string,
      nextOptions: SeasonOption[],
      successMsg?: string
    ) => {
      setIsSaving(true);
      try {
        const availableIds = nextOptions.map((s) => s.id);
        await upsertGlobalConfigKeys([
          { key: "active_season", value: nextActive },
          { key: "available_seasons", value: JSON.stringify(availableIds) },
          { key: "season_options", value: JSON.stringify(nextOptions) },
        ]);

        setActiveSeason(nextActive);
        setAvailableSeasons(availableIds);
        setSeasonOptions(nextOptions);
        toast.success(successMsg || "Configuración de temporadas guardada");
      } catch (err) {
        console.error(err);
        toast.error("No se pudo guardar la configuración de temporadas");
      } finally {
        setIsSaving(false);
      }
    },
    [setActiveSeason, setAvailableSeasons, setSeasonOptions]
  );

  const handleSave = useCallback(() => {
    void persistSeasons(activeSeasonConfig, seasonOptionsConfig);
  }, [activeSeasonConfig, seasonOptionsConfig, persistSeasons]);

  const handleAddSeason = useCallback(() => {
    const idTrimmed = newSeasonId.trim();
    if (!idTrimmed) {
      toast.error("Introduce el identificador / año de la temporada (ej. 2025)");
      return;
    }
    if (seasonOptionsConfig.some((s) => s.id === idTrimmed)) {
      toast.error(`La temporada ${idTrimmed} ya existe en la lista`);
      return;
    }
    const labelTrimmed = newSeasonLabel.trim() || `${idTrimmed}`;
    setSeasonOptionsConfig((prev) => [
      ...prev,
      { id: idTrimmed, label: labelTrimmed, visible: newSeasonVisible },
    ]);
    setNewSeasonId("");
    setNewSeasonLabel("");
    setNewSeasonVisible(true);
    toast.success(`Temporada ${idTrimmed} añadida. Pulsa "Guardar cambios" para publicarla.`);
  }, [newSeasonId, newSeasonLabel, newSeasonVisible, seasonOptionsConfig]);

  const handleUpdateSeasonLabel = useCallback((id: string, label: string) => {
    setSeasonOptionsConfig((prev) => prev.map((s) => (s.id === id ? { ...s, label } : s)));
  }, []);

  const handleToggleSeasonVisibility = useCallback((id: string, visible: boolean) => {
    setSeasonOptionsConfig((prev) => prev.map((s) => (s.id === id ? { ...s, visible } : s)));
  }, []);

  const handleRemoveSeason = useCallback(
    (idToRemove: string) => {
      if (idToRemove === activeSeasonConfig) {
        toast.error("No puedes eliminar la temporada activa actual. Cambia primero la temporada activa.");
        return;
      }
      if (seasonOptionsConfig.length <= 1) {
        toast.error("Debe existir al menos una temporada configurada");
        return;
      }
      setSeasonOptionsConfig((prev) => prev.filter((s) => s.id !== idToRemove));
      toast.success(`Temporada ${idToRemove} eliminada de la lista`);
    },
    [activeSeasonConfig, seasonOptionsConfig.length]
  );

  const handleMoveSeason = useCallback((index: number, direction: "up" | "down") => {
    setSeasonOptionsConfig((prev) => {
      const targetIndex = direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const updated = [...prev];
      const item = updated[index];
      updated[index] = updated[targetIndex];
      updated[targetIndex] = item;
      return updated;
    });
  }, []);

  // Audit target season tables in Supabase / localforage
  const auditTargetSeason = useCallback(async () => {
    const cleanTarget = targetSeason.trim();
    if (!cleanTarget) return;
    setIsAuditing(true);
    try {
      const result: TableAuditMap = {};
      const isLegacyTarget = isLegacyOwnerSeason(
        cleanTarget,
        seasonOptionsConfig,
        activeSeasonConfig
      );

      const candidateMap = new Map<string, string[]>();
      const allIds: string[] = [];
      for (const tbl of CORE_TABLES) {
        const candidates = [`${cleanTarget}_${tbl.id}`];
        if (isLegacyTarget) candidates.push(tbl.id);
        candidateMap.set(tbl.id, candidates);
        allIds.push(...candidates);
      }

      if (isSupabaseConfigured && navigator.onLine) {
        const { data: rows } = await supabase
          .from("global_files")
          .select("id, updated_at")
          .in("id", allIds);

        const byId = new Map<string, string | undefined>();
        if (Array.isArray(rows)) {
          for (const r of rows) {
            byId.set(String(r.id), r.updated_at || undefined);
          }
        }

        for (const tbl of CORE_TABLES) {
          const candidates = candidateMap.get(tbl.id) || [];
          const hit = candidates.find((cid) => byId.has(cid));
          result[tbl.id] = hit
            ? { exists: true, updatedAt: byId.get(hit) }
            : { exists: false };
        }
      } else {
        for (const tbl of CORE_TABLES) {
          const cached: any = await localforage.getItem(`global_file_${cleanTarget}_${tbl.id}`);
          result[tbl.id] = cached?.data
            ? { exists: true, updatedAt: cached.updated_at }
            : { exists: false };
        }
      }

      setTableAudit(result);
    } catch (err) {
      console.warn("Error auditing target season:", err);
    } finally {
      setIsAuditing(false);
    }
  }, [targetSeason, seasonOptionsConfig, activeSeasonConfig, isSupabaseConfigured]);

  useEffect(() => {
    void auditTargetSeason();
  }, [auditTargetSeason]);

  const targetExistsInList = useMemo(
    () => seasonOptionsConfig.some((s) => s.id === targetSeason.trim()),
    [seasonOptionsConfig, targetSeason]
  );

  const sourceHasHof = useMemo(
    () => hofData.seasons.some((s) => String(s.season).trim() === sourceSeason.trim()),
    [hofData.seasons, sourceSeason]
  );

  const readyTablesCount = useMemo(
    () => CORE_TABLES.filter((t) => tableAudit[t.id]?.exists).length,
    [tableAudit]
  );

  const targetIsActive =
    activeSeasonConfig === targetSeason.trim() &&
    seasonOptionsConfig.find((s) => s.id === targetSeason.trim())?.visible !== false;

  const handleEnsureTargetInList = async () => {
    const cleanTarget = targetSeason.trim();
    if (!cleanTarget) {
      toast.error("Indica un año o ID válido para la nueva temporada.");
      return;
    }
    if (targetExistsInList) return;
    const nextOptions: SeasonOption[] = [
      ...seasonOptionsConfig,
      {
        id: cleanTarget,
        label: `Temporada ${cleanTarget} (En preparación)`,
        visible: false,
      },
    ];
    setSeasonOptionsConfig(nextOptions);
    await persistSeasons(
      activeSeasonConfig,
      nextOptions,
      `Temporada ${cleanTarget} creada (oculta al público hasta que la actives)`
    );
  };

  const handleAutoRelabel = async () => {
    const cleanSource = sourceSeason.trim();
    const cleanTarget = targetSeason.trim();
    const nextOptions = seasonOptionsConfig.map((opt) => {
      if (opt.id === cleanSource && cleanSource !== cleanTarget) {
        return { ...opt, label: `Temporada ${cleanSource} (Histórico)` };
      }
      if (opt.id === cleanTarget) {
        return { ...opt, label: `Temporada ${cleanTarget} (En curso)` };
      }
      return opt;
    });
    setSeasonOptionsConfig(nextOptions);
    await persistSeasons(
      activeSeasonConfig,
      nextOptions,
      `Etiquetas actualizadas para ${cleanSource} y ${cleanTarget}`
    );
  };

  const handleCloneBaseTables = async () => {
    const cleanSource = sourceSeason.trim();
    const cleanTarget = targetSeason.trim();
    if (!cleanSource || !cleanTarget || cleanSource === cleanTarget) {
      toast.error("El origen y el destino deben ser temporadas distintas.");
      return;
    }

    const keysToCopy = (["puntos", "equipos", "carreras"] as const).filter(
      (k) => cloneSelection[k]
    );
    if (keysToCopy.length === 0) {
      toast.error("Marca al menos una tabla base para copiar.");
      return;
    }

    setIsCloningTables(true);
    try {
      const isSourceLegacy = isLegacyOwnerSeason(
        cleanSource,
        seasonOptionsConfig,
        activeSeasonConfig
      );
      let copiedCount = 0;
      const skipped: string[] = [];

      for (const key of keysToCopy) {
        if (tableAudit[key]?.exists) {
          skipped.push(key);
          continue;
        }

        let payload: unknown = null;
        const candidates = [`${cleanSource}_${key}`];
        if (isSourceLegacy) candidates.push(key);

        if (isSupabaseConfigured && navigator.onLine) {
          for (const cid of candidates) {
            const { data: rec } = await supabase
              .from("global_files")
              .select("*")
              .eq("id", cid)
              .maybeSingle();
            if (rec) {
              const loaded = await loadGlobalFileData(supabase, rec);
              if (Array.isArray(loaded?.data) && loaded.data.length > 0) {
                payload = loaded.data;
                break;
              }
            }
          }
        } else {
          for (const cid of candidates) {
            const cached: any = await localforage.getItem(`global_file_${cid}`);
            if (Array.isArray(cached?.data) && cached.data.length > 0) {
              payload = cached.data;
              break;
            }
          }
        }

        if (!payload) {
          toast.warning(`No se encontraron datos en ${cleanSource} para "${key}"`);
          continue;
        }

        const isoNow = new Date().toISOString();
        const targetScopedId = `${cleanTarget}_${key}`;
        if (isSupabaseConfigured && navigator.onLine) {
          await saveGlobalFile(supabase, targetScopedId, payload, isoNow);
        }
        await localforage.setItem(`global_file_${targetScopedId}`, {
          data: payload,
          updated_at: isoNow,
        });
        copiedCount++;
      }

      if (copiedCount > 0) {
        toast.success(
          `Copiadas ${copiedCount} tabla(s) base a ${cleanTarget}${
            skipped.length ? ` (ya existían: ${skipped.join(", ")})` : ""
          }.`
        );
        await auditTargetSeason();
      } else if (skipped.length > 0) {
        toast.info(`Las tablas marcadas ya existían en ${cleanTarget}: ${skipped.join(", ")}`);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Error al copiar tablas base");
    } finally {
      setIsCloningTables(false);
    }
  };

  const handleActivateTargetSeason = async () => {
    const cleanSource = sourceSeason.trim();
    const cleanTarget = targetSeason.trim();
    if (!cleanTarget) return;

    let nextOptions = [...seasonOptionsConfig];
    if (!nextOptions.some((s) => s.id === cleanTarget)) {
      nextOptions.push({
        id: cleanTarget,
        label: `Temporada ${cleanTarget} (En curso)`,
        visible: true,
      });
    } else {
      nextOptions = nextOptions.map((opt) => {
        if (opt.id === cleanTarget) {
          const nextLabel = opt.label.includes("Histórico") || opt.label.includes("preparación")
            ? `Temporada ${cleanTarget} (En curso)`
            : opt.label;
          return { ...opt, visible: true, label: nextLabel };
        }
        if (opt.id === cleanSource && opt.label.includes("En curso")) {
          return { ...opt, label: `Temporada ${cleanSource} (Histórico)` };
        }
        return opt;
      });
    }

    setActiveSeasonConfig(cleanTarget);
    setSeasonOptionsConfig(nextOptions);
    await persistSeasons(
      cleanTarget,
      nextOptions,
      `¡${cleanTarget} activada como temporada principal para toda la liga!`
    );
    await setSelectedSeason(cleanTarget, isSupabaseConfigured, false);
  };

  const jumpToSeasonTab = async (seasonId: string, tab: AdminTabId) => {
    await setSelectedSeason(seasonId, isSupabaseConfigured, true);
    onNavigateTab(tab);
  };

  return (
    <div className="space-y-6">
      {/* Asistente de Cambio de Temporada */}
      <section className="bg-surface-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-border bg-gradient-to-r from-amber-50/70 via-surface-card to-emerald-50/50 dark:from-amber-500/10 dark:via-surface-card dark:to-emerald-500/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-400/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-400/30 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-foreground">
                Asistente de Cambio de Temporada
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Guía paso a paso para cerrar una temporada sin perder datos y poner en marcha la siguiente.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 bg-surface-subtle/90 border border-border p-2 rounded-xl">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Cierra:
              </span>
              <select
                value={sourceSeason}
                onChange={(e) => setSourceSeason(e.target.value)}
                className="bg-surface-card border border-border rounded-lg px-2.5 py-1 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-amber-400/60"
              >
                {seasonOptionsConfig.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}
                  </option>
                ))}
              </select>
            </div>

            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Nueva / Destino:
              </span>
              <input
                type="text"
                value={targetSeason}
                onChange={(e) => setTargetSeason(e.target.value)}
                maxLength={10}
                placeholder="2027"
                className="w-20 bg-surface-card border border-border rounded-lg px-2.5 py-1 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
              />
            </div>

            <button
              type="button"
              onClick={() => void auditTargetSeason()}
              disabled={isAuditing}
              title="Volver a comprobar tablas en Supabase"
              className="p-1.5 rounded-lg border border-border bg-surface-card text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isAuditing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Paso 1: Cierre temporada anterior */}
          <div className="p-4 rounded-xl border border-border bg-surface-subtle/50 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Paso 1 · Cierre de {sourceSeason}
                </span>
                {sourceHasHof ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                    <CheckCircle2 className="w-3 h-3" /> Salón guardado
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                    <CircleDashed className="w-3 h-3" /> Podio pendiente
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Antes de pasar página, guarda el podio y premios de <strong>{sourceSeason}</strong> en el Salón de la Fama para que queden fijados históricamente.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void jumpToSeasonTab(sourceSeason, "hall-of-fame")}
                className="gap-1.5 text-xs"
              >
                <Crown className="w-3.5 h-3.5 text-amber-500" />
                {sourceHasHof ? `Revisar Salón ${sourceSeason}` : `Capturar Salón ${sourceSeason}`}
              </Button>
            </div>
          </div>

          {/* Paso 2: Alta en listado y etiquetas */}
          <div className="p-4 rounded-xl border border-border bg-surface-subtle/50 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                  Paso 2 · Alta de {targetSeason} en el Menú
                </span>
                {targetExistsInList ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                    <CheckCircle2 className="w-3 h-3" /> En la lista
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                    No creada aún
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Crea <strong>{targetSeason}</strong> (oculta al público al principio si quieres prepararla en privado) y etiqueta <strong>{sourceSeason}</strong> como histórico.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!targetExistsInList && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleEnsureTargetInList()}
                  disabled={isSaving}
                  className="gap-1.5 text-xs"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Crear {targetSeason} (oculta)
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleAutoRelabel()}
                disabled={isSaving || !targetExistsInList}
                className="gap-1.5 text-xs"
              >
                <Tag className="w-3.5 h-3.5" />
                Etiquetar {sourceSeason} Histórico / {targetSeason} En curso
              </Button>
            </div>
          </div>

          {/* Paso 3: Tablas maestras de destino */}
          <div className="p-4 rounded-xl border border-border bg-surface-subtle/50 flex flex-col justify-between gap-3 md:col-span-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Paso 3 · Tablas Maestras de {targetSeason} ({readyTablesCount}/6 listas en la nube)
                </span>
                <p className="text-xs text-muted-foreground mt-1">
                  Puedes clonar tus tablas fijas desde <strong>{sourceSeason}</strong> (solo si aún no existen en {targetSeason}) y luego sincronizar tus nuevos Google Sheets o CSV.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {CORE_TABLES.map((tbl) => {
                const status = tableAudit[tbl.id];
                const ok = Boolean(status?.exists);
                return (
                  <div
                    key={tbl.id}
                    className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-1.5 ${
                      ok
                        ? "bg-emerald-50/80 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
                        : "bg-surface-card border-border text-muted-foreground"
                    }`}
                  >
                    <span className="font-semibold truncate">{tbl.label}</span>
                    {ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <CircleDashed className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-border/70">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-foreground">Clonar desde {sourceSeason}:</span>
                {(["puntos", "equipos", "carreras"] as const).map((k) => (
                  <label key={k} className="inline-flex items-center gap-1.5 cursor-pointer text-muted-foreground hover:text-foreground">
                    <input
                      type="checkbox"
                      checked={cloneSelection[k]}
                      onChange={(e) =>
                        setCloneSelection((prev) => ({ ...prev, [k]: e.target.checked }))
                      }
                      className="rounded text-emerald-600"
                    />
                    <span className="capitalize font-medium">{k}</span>
                  </label>
                ))}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isCloningTables || !targetSeason.trim() || sourceSeason === targetSeason.trim()}
                  onClick={() => void handleCloneBaseTables()}
                  className="gap-1.5 text-xs"
                >
                  {isCloningTables ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  Copiar seleccionadas a {targetSeason}
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void jumpToSeasonTab(targetSeason.trim(), "datos-v2")}
                  className="gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Abrir Datos v2 ({targetSeason})
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void jumpToSeasonTab(targetSeason.trim(), "datos")}
                  className="gap-1.5 text-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir Datos v1 ({targetSeason})
                </Button>
              </div>
            </div>
          </div>

          {/* Paso 4: Lanzamiento / Activar temporada */}
          <div className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 md:col-span-2">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Paso 4 · Estreno Oficial
              </span>
              <h3 className="text-sm font-bold text-foreground mt-0.5">
                {targetIsActive
                  ? `${targetSeason} ya es la temporada activa y visible para todos los usuarios`
                  : `Activar ${targetSeason} como Temporada Principal por defecto`}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                La hace visible en el desplegable superior y la establece como portada al abrir la web. Los datos de {sourceSeason} seguirán intactos en el historial.
              </p>
            </div>
            <Button
              type="button"
              disabled={isSaving || !targetSeason.trim() || targetIsActive}
              onClick={() => void handleActivateTargetSeason()}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4" />}
              {targetIsActive ? `${targetSeason} ya está activa` : `Activar ${targetSeason} ahora`}
            </Button>
          </div>
        </div>
      </section>

      {/* Gestor completo de temporadas y desplegable */}
      <SeasonsConfigCard
        activeSeasonConfig={activeSeasonConfig}
        setActiveSeasonConfig={setActiveSeasonConfig}
        seasonOptionsConfig={seasonOptionsConfig}
        newSeasonId={newSeasonId}
        setNewSeasonId={setNewSeasonId}
        newSeasonLabel={newSeasonLabel}
        setNewSeasonLabel={setNewSeasonLabel}
        newSeasonVisible={newSeasonVisible}
        setNewSeasonVisible={setNewSeasonVisible}
        isSaving={isSaving}
        onSave={handleSave}
        onAddSeason={handleAddSeason}
        onUpdateSeasonLabel={handleUpdateSeasonLabel}
        onToggleSeasonVisibility={handleToggleSeasonVisibility}
        onRemoveSeason={handleRemoveSeason}
        onMoveSeason={handleMoveSeason}
      />
    </div>
  );
}

export default AdminSeasonsView;
