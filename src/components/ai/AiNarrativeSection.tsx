import React, { useEffect, useState, useCallback } from "react";
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Trash2,
  Pencil,
  Save,
  X,
  Database,
  Clock,
  AlertCircle,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "../../lib/utils";
import { useAuth } from "../../lib/auth/AuthContext";
import { useDataStore } from "../../lib/stores/useDataStore";
import { copyTextToClipboard } from "../../lib/clipboard";
import { trackEvent } from "../../lib/analytics/trackEvent";
import { SafeMarkdown } from "../ui/SafeMarkdown";
import { PixelQuill } from "../ui/PixelArtIcons";
import { MetricExplanationBox } from "../tabs/draft/strategy/MetricExplanationBox";
import {
  AI_TONE_OPTIONS,
  type AiNarrativeKind,
  type AiNarrativeTone,
  type CachedAiNarrative,
  fetchCachedAiNarrative,
  saveCachedAiNarrative,
  deleteCachedAiNarrative,
} from "../../lib/ai/narrativeCache";

interface AiNarrativeSectionProps {
  kind: AiNarrativeKind;
  raceName: string;
  title: string;
  subtitle: string;
  explanationMeaning: string;
  explanationFormula: string;
  emptyPublicMessage: string;
  generateButtonLabel: string;
  regenerateButtonLabel: string;
  compactWhenEmptyForPublic?: boolean;
  onGenerate: (tone: AiNarrativeTone) => Promise<{
    content: string;
    model?: string;
    tone: AiNarrativeTone;
  }>;
}

function formatUpdatedAt(iso?: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return "";
  }
}

export const AiNarrativeSection: React.FC<AiNarrativeSectionProps> = ({
  kind,
  raceName,
  title,
  subtitle,
  explanationMeaning,
  explanationFormula,
  emptyPublicMessage,
  generateButtonLabel,
  regenerateButtonLabel,
  compactWhenEmptyForPublic = false,
  onGenerate,
}) => {
  const { isAdmin, user, isSupabaseConfigured } = useAuth();
  const selectedSeason = useDataStore((s) => s.selectedSeason);

  const [entry, setEntry] = useState<CachedAiNarrative | null>(null);
  const [loadingCache, setLoadingCache] = useState<boolean>(true);
  const [generating, setGenerating] = useState<boolean>(false);
  const [tone, setTone] = useState<AiNarrativeTone>("periodistica");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Inline edit state for admin refinements
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [draftContent, setDraftContent] = useState<string>("");
  const [savingEdit, setSavingEdit] = useState<boolean>(false);

  // Inline delete confirmation (no window.confirm)
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);

  const loadFromCache = useCallback(
    async (bypassMemory = false) => {
      if (!raceName?.trim()) {
        setEntry(null);
        setLoadingCache(false);
        return;
      }
      setLoadingCache(true);
      setErrorMsg(null);
      setIsEditing(false);
      setConfirmingDelete(false);
      try {
        const cached = await fetchCachedAiNarrative({
          season: selectedSeason,
          kind,
          raceName,
          isSupabaseConfigured,
          bypassMemory,
        });
        setEntry(cached);
        if (cached?.tone) {
          setTone(cached.tone);
        }
      } finally {
        setLoadingCache(false);
      }
    },
    [raceName, selectedSeason, kind, isSupabaseConfigured]
  );

  useEffect(() => {
    loadFromCache(false);
  }, [loadFromCache]);

  const handleGenerateClick = async () => {
    if (!isAdmin || generating) return;
    setGenerating(true);
    setErrorMsg(null);
    setConfirmingDelete(false);

    try {
      const result = await onGenerate(tone);
      const saved = await saveCachedAiNarrative({
        season: selectedSeason,
        kind,
        raceName,
        content: result.content,
        tone: result.tone,
        model: result.model,
        generatedBy: user?.email || undefined,
        isSupabaseConfigured,
      });

      setEntry(saved.entry);
      setIsEditing(false);

      trackEvent("ai_narrative_generated", {
        kind,
        raceName,
        season: selectedSeason,
        tone: result.tone,
        persistedRemote: saved.persistedRemote,
      });

      if (saved.persistedRemote) {
        toast.success(
          kind === "chronicle"
            ? "Crónica IA generada y guardada en caché de Supabase para toda la liga."
            : "Previa IA generada y guardada en caché de Supabase para toda la liga."
        );
      } else {
        toast.success(
          "Texto generado y guardado en caché local (inicia sesión en Supabase o ejecuta supabase-schema.sql para compartirlo con toda la liga)."
        );
      }
    } catch (err: any) {
      const msg = err?.message || "No se pudo completar la generación con IA.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveManualEdit = async () => {
    if (!isAdmin || !draftContent.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      const saved = await saveCachedAiNarrative({
        season: selectedSeason,
        kind,
        raceName,
        content: draftContent,
        tone: entry?.tone || tone,
        model: entry?.model,
        generatedBy: user?.email || entry?.generatedBy,
        isSupabaseConfigured,
      });
      setEntry(saved.entry);
      setIsEditing(false);
      toast.success(
        saved.persistedRemote
          ? "Cambios guardados en Supabase para toda la liga."
          : "Cambios guardados en caché local."
      );
    } catch {
      toast.error("No se pudieron guardar los cambios.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!isAdmin || deleting) return;
    setDeleting(true);
    try {
      await deleteCachedAiNarrative({
        season: selectedSeason,
        kind,
        raceName,
        isSupabaseConfigured,
      });
      setEntry(null);
      setIsEditing(false);
      setConfirmingDelete(false);
      toast.success(
        kind === "chronicle"
          ? "Crónica eliminada de la caché."
          : "Previa eliminada de la caché."
      );
    } catch {
      toast.error("No se pudo eliminar el texto guardado.");
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyText = async () => {
    if (!entry?.content) return;
    setCopied(true);
    await copyTextToClipboard(
      entry.content,
      `${kind === "chronicle" ? "cronica" : "previa"}-${raceName}.md`
    );
    trackEvent("export", {
      type: "text_copy",
      item: kind === "chronicle" ? `Crónica IA · ${raceName}` : `Previa IA · ${raceName}`,
    });
    setTimeout(() => setCopied(false), 1600);
  };

  // Compact state for non-admin users when preview has not been published yet
  if (!loadingCache && !entry && !isAdmin && compactWhenEmptyForPublic) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 dark:border-[#2f3644] bg-white/80 dark:bg-[#1a1d24]/80 px-4 py-3.5 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2.5 min-w-0">
          <PixelQuill className="w-4 h-4 opacity-80 shrink-0" />
          <p className="truncate sm:whitespace-normal">
            <strong className="text-slate-700 dark:text-slate-200">{title}:</strong>{" "}
            {emptyPublicMessage}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#242934] text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
          <Lock className="w-3 h-3" />
          Solo Admin
        </span>
      </div>
    );
  }

  const toneLabel =
    AI_TONE_OPTIONS.find((t) => t.id === (entry?.tone || tone))?.label || "Periodística";

  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-[#262c38] flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-gradient-to-r from-amber-50/60 via-white to-white dark:from-[#211d16] dark:via-[#1a1d24] dark:to-[#1a1d24]">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-100/90 dark:bg-amber-400/15 border border-amber-300/70 dark:border-amber-400/30 flex items-center justify-center shrink-0 mt-0.5">
            <PixelQuill className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-50">
                {title}
              </h3>
              {entry && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <Database className="w-3 h-3" />
                  {entry.storageSource === "local" ? "Caché local" : "Caché Supabase"}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {entry && !isEditing && (
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-white dark:bg-[#242934] hover:bg-slate-50 dark:hover:bg-[#2e3442] text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar texto</span>
                </>
              )}
            </button>
          )}

          {isAdmin && (
            <>
              {/* Tone selector */}
              <div
                className="inline-flex items-center bg-slate-100 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] p-0.5 rounded-xl"
                role="group"
                aria-label="Tono editorial"
              >
                {AI_TONE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.description}
                    disabled={generating}
                    onClick={() => setTone(opt.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50",
                      tone === opt.id
                        ? "bg-white dark:bg-[#1a1d24] text-slate-900 dark:text-amber-300 shadow-2xs"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={generating}
                onClick={handleGenerateClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-60"
              >
                {generating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Redactando...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{entry ? regenerateButtonLabel : generateButtonLabel}</span>
                  </>
                )}
              </button>

              {entry && !isEditing && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftContent(entry.content);
                    setIsEditing(true);
                    setConfirmingDelete(false);
                  }}
                  title="Editar texto guardado"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#242934] hover:bg-slate-100 dark:hover:bg-[#2e3442] text-xs font-bold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Editar</span>
                </button>
              )}

              {entry && !confirmingDelete && !isEditing && (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  title="Eliminar de la caché"
                  className="inline-flex items-center justify-center p-1.5 rounded-xl border border-rose-200/80 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* On-web Explanation Box */}
      <MetricExplanationBox
        meaning={explanationMeaning}
        formula={explanationFormula}
      />

      {/* Inline delete confirmation bar */}
      {isAdmin && confirmingDelete && (
        <div className="px-4 sm:px-6 py-2.5 bg-rose-50 dark:bg-rose-500/10 border-b border-rose-200 dark:border-rose-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-rose-800 dark:text-rose-200">
            ¿Eliminar este texto guardado de Supabase y la caché local?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-50"
            >
              {deleting ? "Eliminando..." : "Sí, eliminar"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="px-3 py-1 rounded-lg bg-white dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Error Notice */}
      {errorMsg && (
        <div className="mx-4 sm:mx-6 mt-4 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{errorMsg}</p>
        </div>
      )}

      {/* Body */}
      <div className="p-4 sm:p-6">
        {loadingCache ? (
          <div className="space-y-3 animate-pulse py-4">
            <div className="h-6 w-2/3 rounded-lg bg-slate-200/80 dark:bg-[#242934]" />
            <div className="h-4 w-full rounded bg-slate-100 dark:bg-[#21252f]" />
            <div className="h-4 w-11/12 rounded bg-slate-100 dark:bg-[#21252f]" />
            <div className="h-4 w-4/5 rounded bg-slate-100 dark:bg-[#21252f]" />
          </div>
        ) : generating ? (
          <div className="py-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-400/15 border border-amber-300/70 dark:border-amber-400/30 flex items-center justify-center mx-auto">
              <PixelQuill className="w-6 h-6 animate-bounce" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                El Cronista IA está redactando el análisis de {raceName}...
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Al terminar se guardará automáticamente en Supabase para toda la liga.
              </p>
            </div>
          </div>
        ) : isEditing && isAdmin ? (
          <div className="space-y-3">
            <textarea
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              rows={16}
              className="w-full rounded-xl border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#15181e] p-3.5 text-xs sm:text-sm font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-white dark:bg-[#242934] text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancelar
              </button>
              <button
                type="button"
                disabled={savingEdit || !draftContent.trim()}
                onClick={handleSaveManualEdit}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {savingEdit ? "Guardando..." : "Guardar en caché"}
              </button>
            </div>
          </div>
        ) : entry ? (
          <div className="space-y-4">
            {/* Editorial metadata strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#262c38] text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  Publicada: {formatUpdatedAt(entry.updatedAt) || "Recién generada"}
                </span>
                <span>·</span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#242934] font-bold text-slate-600 dark:text-slate-300">
                  Estilo {toneLabel}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                Lectura instantánea desde caché (0 llamadas extra a IA)
              </span>
            </div>

            <SafeMarkdown content={entry.content} />
          </div>
        ) : (
          <div className="py-8 text-center space-y-2.5 max-w-lg mx-auto">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] flex items-center justify-center mx-auto">
              <PixelQuill className="w-5 h-5 opacity-85" />
            </div>
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {isAdmin
                ? `Aún no hay ${kind === "chronicle" ? "crónica IA" : "previa IA"} publicada para ${raceName}`
                : `${kind === "chronicle" ? "Crónica IA" : "Previa IA"} pendiente de publicación`}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {isAdmin
                ? `Elige el estilo editorial arriba y pulsa «${generateButtonLabel}». Se generará con los datos reales de ${raceName} y quedará guardada en Supabase para que todos los mánagers la lean al instante.`
                : emptyPublicMessage}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
