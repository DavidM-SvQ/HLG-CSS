import React, { useCallback, useMemo, useRef, useState } from "react";
import { domToDataUrl } from "modern-screenshot";
import { toast } from "sonner";
import {
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  HelpCircle,
  Loader2,
  Lock,
  MessageSquare,
  Trophy,
  Users,
} from "lucide-react";
import { useLeagueAchievements } from "../../lib/achievements/useLeagueAchievements";
import { buildAchievementsWhatsAppText } from "../../lib/achievements/achievementsEngine";
import {
  AchievementCategory,
  AchievementRarity,
} from "../../lib/achievements/types";
import {
  useIsMyTeam,
  useMyTeamStore,
  normalizeTeamIdentifier,
  MY_TEAM_ROW_CLASS,
} from "../../lib/stores/useMyTeamStore";
import { useUrlState } from "../../hooks/useUrlState";
import { formatTeamWithOrder } from "../../lib/formatters";
import { copyImageToClipboard, copyTextToClipboard } from "../../lib/clipboard";
import { trackEvent } from "../../lib/analytics/trackEvent";
import { cn } from "../../lib/utils";
import { PixelBadgeShield, PixelMedal } from "../ui/PixelArtIcons";
import {
  AchievementPixelIcon,
  CATEGORY_LABELS,
  RARITY_META,
} from "./AchievementPixelIcon";
import { AchievementShowcaseCard } from "./AchievementShowcaseCard";
import { AchievementTooltip } from "./AchievementTooltip";

type AlbumViewMode = "album" | "medallero";
type StatusFilter = "all" | "unlocked" | "locked";

export const SeasonAchievementsTab: React.FC = () => {
  const report = useLeagueAchievements();
  const favoriteTeamName = useMyTeamStore((s) => s.favoriteTeamName);
  const isMyTeam = useIsMyTeam();

  const [selectedManagerParam, setSelectedManagerParam] = useUrlState<string>(
    "manager",
    ""
  );
  const [viewMode, setViewMode] = useState<AlbumViewMode>("album");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<AchievementCategory | "all">("all");
  const [rarityFilter, setRarityFilter] = useState<AchievementRarity | "all">("all");
  const [expandedHoldersId, setExpandedHoldersId] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [isCopyingCard, setIsCopyingCard] = useState(false);
  const [isDownloadingCard, setIsDownloadingCard] = useState(false);

  const showcaseRef = useRef<HTMLDivElement>(null);

  // Resolve active manager profile: URL param -> Mi Equipo -> #1 Prestige XP
  const activeProfile = useMemo(() => {
    if (report.profiles.length === 0) return null;
    if (selectedManagerParam) {
      const targetNorm = normalizeTeamIdentifier(selectedManagerParam);
      const found = report.profiles.find(
        (p) =>
          normalizeTeamIdentifier(p.teamName) === targetNorm ||
          normalizeTeamIdentifier(p.managerName) === targetNorm
      );
      if (found) return found;
    }
    if (favoriteTeamName) {
      const favNorm = normalizeTeamIdentifier(favoriteTeamName);
      const favMatch = report.profiles.find(
        (p) =>
          normalizeTeamIdentifier(p.teamName) === favNorm ||
          normalizeTeamIdentifier(p.managerName) === favNorm
      );
      if (favMatch) return favMatch;
    }
    return report.profiles[0];
  }, [report.profiles, selectedManagerParam, favoriteTeamName]);

  const { categoryStats, rarityStats } = useMemo(() => {
    const catMap: Record<AchievementCategory, { unlocked: number; total: number }> = {
      dominio: { unlocked: 0, total: 0 },
      especialidad: { unlocked: 0, total: 0 },
      estrategia: { unlocked: 0, total: 0 },
      epica: { unlocked: 0, total: 0 },
    };
    const rarMap: Record<AchievementRarity, { unlocked: number; total: number }> = {
      legendary: { unlocked: 0, total: 0 },
      epic: { unlocked: 0, total: 0 },
      rare: { unlocked: 0, total: 0 },
      common: { unlocked: 0, total: 0 },
    };
    (activeProfile?.achievements || []).forEach((a) => {
      catMap[a.category].total += 1;
      rarMap[a.rarity].total += 1;
      if (a.unlocked) {
        catMap[a.category].unlocked += 1;
        rarMap[a.rarity].unlocked += 1;
      }
    });
    return { categoryStats: catMap, rarityStats: rarMap };
  }, [activeProfile]);

  const filteredAchievements = useMemo(() => {
    if (!activeProfile) return [];
    return activeProfile.achievements.filter((a) => {
      if (statusFilter === "unlocked" && !a.unlocked) return false;
      if (statusFilter === "locked" && a.unlocked) return false;
      if (categoryFilter !== "all" && a.category !== categoryFilter) return false;
      if (rarityFilter !== "all" && a.rarity !== rarityFilter) return false;
      return true;
    });
  }, [activeProfile, statusFilter, categoryFilter, rarityFilter]);

  const captureShowcaseDataUrl = useCallback(async () => {
    const el = showcaseRef.current;
    if (!el) return null;
    await new Promise((resolve) => setTimeout(resolve, 180));
    return domToDataUrl(el, {
      scale: 2.5,
      backgroundColor: "#12151d",
      width: el.offsetWidth || 960,
      height: el.offsetHeight || 520,
    });
  }, []);

  const safeSlug = useMemo(() => {
    if (!activeProfile) return "logros";
    return `logros-${report.season}-${activeProfile.teamName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}`;
  }, [activeProfile, report.season]);

  const handleCopyShowcase = useCallback(async () => {
    if (!activeProfile || isCopyingCard) return;
    setIsCopyingCard(true);
    toast.info("Generando imagen de la vitrina...");
    try {
      const dataUrl = await captureShowcaseDataUrl();
      if (!dataUrl) return;
      const blob = await (await fetch(dataUrl)).blob();
      await copyImageToClipboard(
        Promise.resolve(blob),
        `${safeSlug}.png`,
        Promise.resolve(dataUrl)
      );
      trackEvent("export", { type: "achievements_copy", item: safeSlug });
    } catch (err) {
      console.error(err);
      toast.error("No se pudo copiar la vitrina al portapapeles");
    } finally {
      setIsCopyingCard(false);
    }
  }, [activeProfile, isCopyingCard, captureShowcaseDataUrl, safeSlug]);

  const handleDownloadShowcase = useCallback(async () => {
    if (!activeProfile || isDownloadingCard) return;
    setIsDownloadingCard(true);
    toast.info("Preparando descarga PNG...");
    try {
      const dataUrl = await captureShowcaseDataUrl();
      if (!dataUrl) return;
      const link = document.createElement("a");
      link.download = `${safeSlug}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Vitrina descargada como PNG");
      trackEvent("export", { type: "achievements_download", item: safeSlug });
    } catch (err) {
      console.error(err);
      toast.error("Error al descargar la vitrina");
    } finally {
      setIsDownloadingCard(false);
    }
  }, [activeProfile, isDownloadingCard, captureShowcaseDataUrl, safeSlug]);

  const handleCopyWhatsApp = useCallback(async () => {
    if (!activeProfile) return;
    const text = buildAchievementsWhatsAppText(activeProfile, report.season);
    await copyTextToClipboard(text, `${safeSlug}.txt`);
    trackEvent("export", { type: "achievements_whatsapp", item: safeSlug });
  }, [activeProfile, report.season, safeSlug]);

  if (!activeProfile) {
    return (
      <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-400/15 border border-amber-200/80 dark:border-amber-400/30 flex items-center justify-center mx-auto">
          <PixelBadgeShield className="w-7 h-7" />
        </div>
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
          Álbum de Logros {report.season} en espera
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Cuando se carguen los equipos del Draft y los primeros resultados de la temporada, aquí se desbloquearán automáticamente las {report.totalAchievements} medallas pixel art por mánager.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-400/15 border border-amber-200/80 dark:border-amber-400/30 flex items-center justify-center shrink-0">
              <PixelBadgeShield className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                Álbum de Logros · Temporada {report.season}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {report.totalAchievements} insignias pixel art desbloqueables · hasta{" "}
                <span className="font-mono tabular-nums font-semibold">
                  {report.maxPossibleXp} XP
                </span>{" "}
                de prestigio por mánager
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Album vs Medallero Switcher */}
            <div
              className="flex items-center bg-slate-100 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] p-1 rounded-xl gap-1"
              role="group"
              aria-label="Vista del álbum de logros"
            >
              <button
                type="button"
                onClick={() => setViewMode("album")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  viewMode === "album"
                    ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                <Trophy className="w-3.5 h-3.5" />
                Vitrina
              </button>
              <button
                type="button"
                onClick={() => setViewMode("medallero")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  viewMode === "medallero"
                    ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                <Users className="w-3.5 h-3.5" />
                Medallero ({report.profiles.length})
              </button>
            </div>

            {/* Manager Picker */}
            {viewMode === "album" && (
              <label className="inline-flex items-center gap-2 bg-slate-100 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] rounded-xl px-3 py-1.5 text-xs">
                <span className="font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">
                  Equipo:
                </span>
                <select
                  aria-label="Elegir equipo para ver su álbum de logros"
                  value={activeProfile.teamName}
                  onChange={(e) => setSelectedManagerParam(e.target.value)}
                  className="bg-transparent font-bold text-slate-900 dark:text-slate-100 outline-none cursor-pointer max-w-[180px]"
                >
                  {report.profiles.map((p) => (
                    <option
                      key={p.managerKey}
                      value={p.teamName}
                      className="bg-white dark:bg-[#1a1d24]"
                    >
                      {formatTeamWithOrder(p.teamName, p.order)} ({p.unlockedCount}/
                      {p.totalCount})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-white dark:bg-[#242934] hover:bg-slate-50 dark:hover:bg-[#2c3240] text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Guía
            </button>
          </div>
        </div>

        {/* Collapsible Guide */}
        {showGuide && (
          <div className="pt-3 border-t border-slate-200 dark:border-[#2f3644] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-slate-300">
            <div>
              <div className="font-bold text-slate-900 dark:text-slate-100 mb-1">
                Rarezas y Prestigio (XP)
              </div>
              <p className="leading-relaxed">
                Cada insignia otorga puntos de prestigio según su dificultad:{" "}
                <strong className="text-amber-600 dark:text-amber-300">Leyenda (+100 XP)</strong>,{" "}
                <strong className="text-purple-600 dark:text-purple-300">Épico (+60 XP)</strong>,{" "}
                <strong className="text-sky-600 dark:text-sky-300">Raro (+35 XP)</strong> y{" "}
                <strong className="text-emerald-600 dark:text-emerald-300">Común (+20 XP)</strong>.
              </p>
            </div>
            <div>
              <div className="font-bold text-slate-900 dark:text-slate-100 mb-1">
                Cálculo automático en directo
              </div>
              <p className="leading-relaxed">
                Los {report.totalAchievements} logros se recalculan automáticamente al subir cada etapa o carrera (excluyendo registros anulados y agentes libres), mostrando tu barra de progreso exacto en las medallas que aún te faltan.
              </p>
            </div>
            <div>
              <div className="font-bold text-slate-900 dark:text-slate-100 mb-1">
                Vitrina compartible
              </div>
              <p className="leading-relaxed">
                Desde tu vitrina puedes copiar o descargar la tarjeta coleccionable en PNG o copiar el resumen con medallas listo para pegar en WhatsApp.
              </p>
            </div>
          </div>
        )}
      </div>

      {viewMode === "album" ? (
        <div className="space-y-6">
          {/* Hero Shareable Showcase Card + Action Strip */}
          <div className="space-y-3">
            <AchievementShowcaseCard
              ref={showcaseRef}
              profile={activeProfile}
              season={report.season}
              isMyTeam={isMyTeam(activeProfile.teamName, activeProfile.managerName)}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl px-4 py-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Comparte la vitrina de{" "}
                <strong className="text-slate-900 dark:text-slate-100">
                  {activeProfile.teamName}
                </strong>{" "}
                en alta resolución o texto.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyShowcase}
                  disabled={isCopyingCard}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold text-xs transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isCopyingCard ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {isCopyingCard ? "Copiando..." : "Copiar Vitrina"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadShowcase}
                  disabled={isDownloadingCard}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#242934] hover:bg-slate-100 dark:hover:bg-[#2c3240] text-slate-800 dark:text-slate-100 font-bold text-xs transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isDownloadingCard ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  Descargar PNG
                </button>
                <button
                  type="button"
                  onClick={handleCopyWhatsApp}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-bold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  WhatsApp
                </button>
              </div>
            </div>
          </div>

          {/* Filter Bar for Catalog Grid */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center bg-slate-200/75 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] p-1 rounded-xl gap-1 w-fit">
              {[
                { id: "all", label: `Todos (${activeProfile.totalCount})` },
                { id: "unlocked", label: `Desbloqueados (${activeProfile.unlockedCount})` },
                {
                  id: "locked",
                  label: `Pendientes (${activeProfile.totalCount - activeProfile.unlockedCount})`,
                },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id as StatusFilter)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                    statusFilter === st.id
                      ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-2xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  )}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden pb-0.5">
              {(["all", "dominio", "especialidad", "estrategia", "epica"] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                      categoryFilter === cat
                        ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 border-slate-900 dark:border-amber-400"
                        : "bg-white dark:bg-[#1a1d24] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#2f3644] hover:bg-slate-50 dark:hover:bg-[#242934]"
                    )}
                  >
                    {cat === "all"
                      ? `Todas (${activeProfile.unlockedCount}/${activeProfile.totalCount})`
                      : `${CATEGORY_LABELS[cat]} (${categoryStats[cat].unlocked}/${categoryStats[cat].total})`}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Rarity Counter & Quick Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
              Por rareza:
            </span>
            {(["legendary", "epic", "rare", "common"] as AchievementRarity[]).map(
              (rar) => {
                const st = rarityStats[rar];
                const isSelected = rarityFilter === rar;
                return (
                  <button
                    key={rar}
                    type="button"
                    onClick={() =>
                      setRarityFilter((prev) => (prev === rar ? "all" : rar))
                    }
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer",
                      isSelected
                        ? "bg-slate-900 dark:bg-white/15 border-amber-400 text-white"
                        : "bg-white dark:bg-[#1a1d24] border-slate-200 dark:border-[#2f3644] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#242934]"
                    )}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: RARITY_META[rar].dotColor }}
                    />
                    <span
                      className={
                        isSelected ? "text-white" : RARITY_META[rar].textClass
                      }
                    >
                      {RARITY_META[rar].label}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] opacity-80">
                      {st.unlocked}/{st.total}
                    </span>
                  </button>
                );
              }
            )}
            {rarityFilter !== "all" && (
              <button
                type="button"
                onClick={() => setRarityFilter("all")}
                className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer ml-1"
              >
                Ver todas
              </button>
            )}
          </div>

          {/* 16 Collectible Achievement Cards Grid */}
          {filteredAchievements.length === 0 ? (
            <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No hay logros que coincidan con los filtros seleccionados.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredAchievements.map((ach) => {
                const rMeta = RARITY_META[ach.rarity];
                const holders = report.holdersByAchievement[ach.id] || [];
                const isExpanded = expandedHoldersId === ach.id;

                return (
                  <div
                    key={ach.id}
                    className={cn(
                      "rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors",
                      ach.unlocked
                        ? rMeta.frameClass
                        : "bg-white dark:bg-[#1a1d24] border-slate-200/90 dark:border-[#2f3644]"
                    )}
                  >
                    <div className="space-y-3">
                      {/* Header: Pedestal + Unboxed Metadata (hover for full tooltip) */}
                      <AchievementTooltip achievement={ach}>
                        <div
                          tabIndex={0}
                          className="flex items-start gap-3.5 cursor-help rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50"
                        >
                          <div
                            className={cn(
                              "w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 relative",
                              ach.unlocked
                                ? rMeta.pedestalClass
                                : "bg-slate-100 dark:bg-[#21252f] border-slate-200 dark:border-[#2f3644]"
                            )}
                          >
                            <AchievementPixelIcon
                              icon={ach.icon}
                              className={cn(
                                "w-8 h-8 transition-opacity",
                                !ach.unlocked && "opacity-35 grayscale"
                              )}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                              <span className={rMeta.textClass}>{rMeta.label}</span>
                              <span aria-hidden="true" className="text-slate-400">
                                ·
                              </span>
                              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                +{ach.xp} XP
                              </span>
                              <span aria-hidden="true" className="text-slate-400">
                                ·
                              </span>
                              <span className="text-slate-500 dark:text-slate-400 truncate">
                                {CATEGORY_LABELS[ach.category]}
                              </span>
                            </div>

                            <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-snug mt-0.5">
                              {ach.title}
                            </h4>

                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                              {ach.shortDesc}
                            </p>
                          </div>

                          <div className="shrink-0 pt-0.5">
                            {ach.unlocked ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                            )}
                          </div>
                        </div>
                      </AchievementTooltip>

                      {/* Proof / Progress Bar */}
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span
                            className={cn(
                              "font-semibold leading-snug",
                              ach.unlocked
                                ? "text-slate-800 dark:text-slate-100"
                                : "text-slate-600 dark:text-slate-300"
                            )}
                          >
                            {ach.proofText}
                          </span>
                          <span className="font-mono tabular-nums text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
                            {ach.progressPct}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200/80 dark:bg-[#2a303d] overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-300",
                              ach.unlocked
                                ? "bg-emerald-500 dark:bg-emerald-400"
                                : "bg-amber-400/80 dark:bg-amber-400/70"
                            )}
                            style={{ width: `${Math.max(ach.progressPct > 0 ? 4 : 0, ach.progressPct)}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Requisito: {ach.requirement}
                        </p>
                      </div>
                    </div>

                    {/* Footer: League Holders Toggle */}
                    <div className="pt-3 border-t border-slate-200/70 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHoldersId((prev) =>
                            prev === ach.id ? null : ach.id
                          )
                        }
                        className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      >
                        <span className="font-mono tabular-nums">
                          Desbloqueado por {ach.holdersCount}/{ach.totalManagers} mánagers
                        </span>
                        <ChevronDown
                          className={cn(
                            "w-3.5 h-3.5 transition-transform",
                            isExpanded && "rotate-180"
                          )}
                        />
                      </button>

                      {isExpanded && (
                        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-white/5 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {holders.length > 0 ? (
                            <span>{holders.join(" · ")}</span>
                          ) : (
                            <span className="italic text-slate-400">
                              Nadie en la liga lo ha desbloqueado todavía.
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* MEDALLERO DE LA LIGA (Collector Leaderboard) */
        <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-[#2f3644] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Medallero Oficial de Coleccionistas
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pulsa en cualquier mánager para inspeccionar su vitrina completa de medallas.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Ordenado por XP · Máx. {report.maxPossibleXp} XP
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#15181e] text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 w-12 text-center">#</th>
                  <th className="py-3 px-4">Equipo / Rango</th>
                  <th className="py-3 px-3 text-right">XP</th>
                  <th className="py-3 px-3 text-center">Medallas</th>
                  <th className="py-3 px-3 text-center text-amber-600 dark:text-amber-300">
                    Leyenda
                  </th>
                  <th className="py-3 px-3 text-center text-purple-600 dark:text-purple-300">
                    Épico
                  </th>
                  <th className="py-3 px-3 text-center text-sky-600 dark:text-sky-300">
                    Raro
                  </th>
                  <th className="py-3 px-3 text-center text-emerald-600 dark:text-emerald-300">
                    Común
                  </th>
                  <th className="py-3 px-4 w-36 hidden md:table-cell">Progreso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262b36]">
                {report.profiles.map((p, idx) => {
                  const fav = isMyTeam(p.teamName, p.managerName);
                  return (
                    <tr
                      key={p.managerKey}
                      onClick={() => {
                        setSelectedManagerParam(p.teamName);
                        setViewMode("album");
                      }}
                      className={cn(
                        "cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-[#222733]",
                        fav && MY_TEAM_ROW_CLASS
                      )}
                    >
                      <td className="py-3 px-4 text-center font-mono tabular-nums font-bold text-slate-600 dark:text-slate-300">
                        {idx < 3 ? (
                          <span className="inline-flex justify-center">
                            <PixelMedal place={(idx + 1) as 1 | 2 | 3} className="w-5 h-5" />
                          </span>
                        ) : (
                          `${idx + 1}º`
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {formatTeamWithOrder(p.teamName, p.order)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {p.collectorTitle} · {p.rank}º general
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-black text-amber-700 dark:text-amber-300">
                        {p.totalXp}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-slate-800 dark:text-slate-100">
                        {p.unlockedCount}/{p.totalCount}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-amber-700 dark:text-amber-300">
                        {p.rarityCounts.legendary}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-purple-700 dark:text-purple-300">
                        {p.rarityCounts.epic}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-sky-700 dark:text-sky-300">
                        {p.rarityCounts.rare}
                      </td>
                      <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-300">
                        {p.rarityCounts.common}
                      </td>
                      <td className="py-3 px-4 hidden md:table-cell">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-[#2a303d] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-amber-400"
                              style={{ width: `${p.completionPct}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-500 dark:text-slate-400 w-8 text-right">
                            {p.completionPct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default SeasonAchievementsTab;
