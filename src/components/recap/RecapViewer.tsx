import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { domToDataUrl } from "modern-screenshot";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  HelpCircle,
  LayoutGrid,
  Loader2,
  MessageSquare,
  Monitor,
  Pause,
  Play,
  Smartphone,
  UserCheck,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { copyImageToClipboard, copyTextToClipboard } from "../../lib/clipboard";
import { trackEvent } from "../../lib/analytics/trackEvent";
import { PixelClapperboard } from "../ui/PixelArtIcons";
import { RecapAspectFormat, RecapDeckPayload } from "./types";
import { RecapSlideCanvas } from "./RecapSlideCanvas";
import { RecapPosterSheet } from "./RecapPosterSheet";

const AUTOPLAY_DURATION_MS = 6500;

interface RecapViewerProps {
  deck: RecapDeckPayload;
  spotlightManager?: string;
  onSpotlightManagerChange?: (manager: string) => void;
  favoriteTeamName?: string | null;
}

export const RecapViewer: React.FC<RecapViewerProps> = ({
  deck,
  spotlightManager,
  onSpotlightManagerChange,
  favoriteTeamName,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressKey, setProgressKey] = useState(0);
  const [format, setFormat] = useState<RecapAspectFormat>("landscape");
  const [isExportingSlide, setIsExportingSlide] = useState(false);
  const [isCopyingSlide, setIsCopyingSlide] = useState(false);
  const [isExportingPoster, setIsExportingPoster] = useState(false);
  const [mountPosterSheet, setMountPosterSheet] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const slideCaptureRef = useRef<HTMLDivElement>(null);
  const posterCaptureRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const slides = deck.slides;
  const totalSlides = slides.length;
  const safeIndex = Math.min(activeIndex, Math.max(0, totalSlides - 1));
  const currentSlide = slides[safeIndex];

  // Reset to first slide when switching race or season deck
  useEffect(() => {
    setActiveIndex(0);
    setIsPlaying(false);
    setProgressKey((k) => k + 1);
  }, [deck.fileSlug]);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (totalSlides === 0) return;
      const bounded = ((nextIdx % totalSlides) + totalSlides) % totalSlides;
      setDirection(bounded >= safeIndex ? 1 : -1);
      setActiveIndex(bounded);
      setProgressKey((k) => k + 1);
    },
    [safeIndex, totalSlides]
  );

  const handleNext = useCallback(() => {
    if (totalSlides === 0) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % totalSlides);
    setProgressKey((k) => k + 1);
  }, [totalSlides]);

  const handlePrev = useCallback(() => {
    if (totalSlides === 0) return;
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
    setProgressKey((k) => k + 1);
  }, [totalSlides]);

  // Auto-play timer
  useEffect(() => {
    if (!isPlaying || totalSlides <= 1) return;
    const timer = window.setTimeout(() => {
      if (safeIndex >= totalSlides - 1) {
        setIsPlaying(false);
      } else {
        handleNext();
      }
    }, AUTOPLAY_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIndex, totalSlides, handleNext]);

  // Keyboard navigation (Left/Right arrows & Space for Play/Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setIsPlaying(false);
        handleNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIsPlaying(false);
        handlePrev();
      } else if (e.key === " " && document.activeElement === document.body) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNext, handlePrev]);

  // Capture current slide to PNG data URL
  const captureCurrentSlideDataUrl = useCallback(async () => {
    const el = slideCaptureRef.current;
    if (!el) return null;
    await new Promise((resolve) => setTimeout(resolve, 180));
    const width = el.offsetWidth || (format === "story" ? 420 : 840);
    const height = el.offsetHeight || (format === "story" ? 660 : 510);
    return domToDataUrl(el, {
      scale: 2.5,
      backgroundColor: "#12151c",
      style: { overflow: "visible" },
      width,
      height,
    });
  }, [format]);

  const handleCopySlideImage = useCallback(async () => {
    if (!currentSlide || isCopyingSlide) return;
    setIsPlaying(false);
    setIsCopyingSlide(true);
    toast.info("Generando imagen de la tarjeta...");
    try {
      const dataUrl = await captureCurrentSlideDataUrl();
      if (!dataUrl) return;
      const blob = await (await fetch(dataUrl)).blob();
      const fileName = `${deck.fileSlug}-${currentSlide.chapter}-${format}.png`;
      await copyImageToClipboard(Promise.resolve(blob), fileName, Promise.resolve(dataUrl));
      trackEvent("export", { type: "recap_slide_copy", item: fileName });
    } catch (err) {
      console.error(err);
      toast.error("No se pudo copiar la tarjeta como imagen");
    } finally {
      setIsCopyingSlide(false);
    }
  }, [currentSlide, isCopyingSlide, captureCurrentSlideDataUrl, deck.fileSlug, format]);

  const handleDownloadSlidePng = useCallback(async () => {
    if (!currentSlide || isExportingSlide) return;
    setIsPlaying(false);
    setIsExportingSlide(true);
    toast.info("Preparando descarga PNG...");
    try {
      const dataUrl = await captureCurrentSlideDataUrl();
      if (!dataUrl) return;
      const link = document.createElement("a");
      const fileName = `${deck.fileSlug}-${currentSlide.chapter}-${format}.png`;
      link.download = fileName;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Tarjeta descargada como PNG");
      trackEvent("export", { type: "recap_slide_download", item: fileName });
    } catch (err) {
      console.error(err);
      toast.error("No se pudo descargar la tarjeta");
    } finally {
      setIsExportingSlide(false);
    }
  }, [currentSlide, isExportingSlide, captureCurrentSlideDataUrl, deck.fileSlug, format]);

  const handleDownloadFullPoster = useCallback(async () => {
    if (isExportingPoster) return;
    setIsPlaying(false);
    setIsExportingPoster(true);
    setMountPosterSheet(true);
    toast.info("Renderizando póster completo de 6 tarjetas...");

    try {
      await new Promise((resolve) => setTimeout(resolve, 380));
      const el = posterCaptureRef.current;
      if (!el) throw new Error("Poster container missing");

      const dataUrl = await domToDataUrl(el, {
        scale: 2,
        backgroundColor: "#0d1016",
        width: el.offsetWidth || 1280,
        height: el.offsetHeight || 1600,
      });

      const link = document.createElement("a");
      const fileName = `${deck.fileSlug}-poster-completo.png`;
      link.download = fileName;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Póster completo descargado como PNG");
      trackEvent("export", { type: "recap_poster_download", item: fileName });
    } catch (err) {
      console.error(err);
      toast.error("Error al generar el póster completo");
    } finally {
      setMountPosterSheet(false);
      setIsExportingPoster(false);
    }
  }, [isExportingPoster, deck.fileSlug]);

  const handleCopyWhatsApp = useCallback(async () => {
    await copyTextToClipboard(deck.whatsappText, `${deck.fileSlug}.txt`);
    trackEvent("export", { type: "recap_whatsapp_copy", item: deck.fileSlug });
  }, [deck.whatsappText, deck.fileSlug]);

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    const dy = e.changedTouches[0].clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      setIsPlaying(false);
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  if (!currentSlide) return null;

  return (
    <div className="space-y-6">
      {/* Top Action & Configuration Bar */}
      <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-400/15 border border-amber-200/80 dark:border-amber-400/30 flex items-center justify-center shrink-0">
              <PixelClapperboard className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                {deck.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {deck.contextLabel} · {totalSlides} diapositivas interactivas listas para compartir
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Format Switcher */}
            <div
              className="flex items-center bg-slate-100 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] p-1 rounded-xl gap-1"
              role="group"
              aria-label="Formato de tarjeta"
            >
              <button
                type="button"
                onClick={() => setFormat("landscape")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  format === "landscape"
                    ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                <Monitor className="w-3.5 h-3.5" />
                Panorámica
              </button>
              <button
                type="button"
                onClick={() => setFormat("story")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  format === "story"
                    ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Story 9:16
              </button>
            </div>

            {/* Spotlight Manager Selector (Season mode) */}
            {deck.mode === "season" &&
              deck.availableManagers &&
              deck.availableManagers.length > 0 &&
              onSpotlightManagerChange && (
                <label className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] rounded-xl px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                  <UserCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="hidden sm:inline font-semibold text-slate-500 dark:text-slate-400">
                    Tarjeta 06:
                  </span>
                  <select
                    aria-label="Seleccionar mánager para la tarjeta final"
                    value={spotlightManager ?? (favoriteTeamName || "__league__")}
                    onChange={(e) => onSpotlightManagerChange(e.target.value)}
                    className="bg-transparent font-bold text-slate-900 dark:text-slate-100 outline-none cursor-pointer max-w-[165px]"
                  >
                    <option value="__league__" className="bg-white dark:bg-[#1a1d24]">
                      Resumen Liga Completa
                    </option>
                    {deck.availableManagers.map((m) => (
                      <option
                        key={m}
                        value={m}
                        className="bg-white dark:bg-[#1a1d24]"
                      >
                        {m}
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

        {/* Collapsible On-Web Guide */}
        {showGuide && (
          <div className="pt-3 border-t border-slate-200 dark:border-[#2f3644] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-slate-300">
            <div>
              <div className="font-bold text-slate-900 dark:text-slate-100 mb-1">
                Cómo navegar y presentar
              </div>
              <p className="leading-relaxed">
                Usa las flechas del teclado, desliza con el dedo en móvil o pulsa{" "}
                <strong>Auto</strong> para reproducir las {totalSlides} diapositivas como una presentación.
              </p>
            </div>
            <div>
              <div className="font-bold text-slate-900 dark:text-slate-100 mb-1">
                Datos 100% reales de la liga
              </div>
              <p className="leading-relaxed">
                Todos los indicadores (podio, MVP, maillots por especialidad, robo del draft VOR, índice Poulidor y arquetipo) se calculan directamente desde los resultados oficiales cargados, excluyendo registros anulados.
              </p>
            </div>
            <div>
              <div className="font-bold text-slate-900 dark:text-slate-100 mb-1">
                Listo para WhatsApp y redes
              </div>
              <p className="leading-relaxed">
                Cambia a <strong>Story 9:16</strong> para descargar tarjetas verticales, usa{" "}
                <strong>Póster Completo</strong> para bajar las 6 juntas en una imagen, o copia el resumen en texto con formato.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Main 2-Column Interactive Deck + Chapter Rail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Story Stage */}
        <div className="xl:col-span-8 space-y-3">
          {/* Top Story Progress Bars */}
          <div className="flex items-center gap-1.5 px-1" role="tablist" aria-label="Diapositivas del Recap">
            {slides.map((s, idx) => {
              const isPast = idx < safeIndex;
              const isActive = idx === safeIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Ir a ${s.chapter}. ${s.shortTitle}`}
                  onClick={() => {
                    setIsPlaying(false);
                    goToSlide(idx);
                  }}
                  className="group flex-1 py-2 cursor-pointer focus-visible:outline-none"
                >
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#2c3240] overflow-hidden">
                    {isPast ? (
                      <div className="h-full w-full bg-amber-500 dark:bg-amber-400 rounded-full" />
                    ) : isActive ? (
                      isPlaying ? (
                        <motion.div
                          key={`${safeIndex}-${progressKey}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: AUTOPLAY_DURATION_MS / 1000,
                            ease: "linear",
                          }}
                          style={{ transformOrigin: "left center" }}
                          className="h-full w-full bg-amber-500 dark:bg-amber-400 rounded-full"
                        />
                      ) : (
                        <div className="h-full w-full bg-amber-500 dark:bg-amber-400 rounded-full" />
                      )
                    ) : (
                      <div className="h-full w-0 group-hover:w-full transition-all duration-150 bg-slate-400/50 rounded-full" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive Slide Viewport */}
          <div
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            className="relative"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${currentSlide.id}-${format}`}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: direction * 24 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: direction * -24 }
                }
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <div ref={slideCaptureRef} className={cn(format === "story" && "max-w-[420px] mx-auto")}>
                  <RecapSlideCanvas
                    slide={currentSlide}
                    slideIndex={safeIndex}
                    totalSlides={totalSlides}
                    format={format}
                  />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Ergonomic Playback Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  handlePrev();
                }}
                className="min-h-[40px] min-w-[40px] px-3 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#242934] hover:bg-slate-100 dark:hover:bg-[#2c3240] text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                aria-label="Diapositiva anterior"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Anterior</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isPlaying && safeIndex >= totalSlides - 1) {
                    goToSlide(0);
                  }
                  setIsPlaying((p) => !p);
                }}
                className={cn(
                  "min-h-[40px] px-3.5 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  isPlaying
                    ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                    : "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-300"
                )}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    Pausar
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    Auto
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  handleNext();
                }}
                className="min-h-[40px] min-w-[40px] px-3 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#242934] hover:bg-slate-100 dark:hover:bg-[#2c3240] text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                aria-label="Diapositiva siguiente"
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                {currentSlide.chapter} / {String(totalSlides).padStart(2, "0")}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[160px] sm:max-w-none">
                {currentSlide.shortTitle}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Chapters Index & Export Hub */}
        <div className="xl:col-span-4 space-y-4">
          {/* Chapter List */}
          <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-4 space-y-2.5">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 px-1">
              Capítulos del Recap
            </div>
            <div className="space-y-1">
              {slides.map((s, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      goToSlide(idx);
                    }}
                    className={cn(
                      "w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer",
                      active
                        ? "bg-slate-900 dark:bg-amber-400/15 text-white dark:text-amber-200 border border-slate-900 dark:border-amber-400/35"
                        : "hover:bg-slate-100 dark:hover:bg-[#242934] text-slate-700 dark:text-slate-300 border border-transparent"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "font-mono tabular-nums text-xs font-bold shrink-0",
                          active
                            ? "text-amber-300"
                            : "text-slate-400 dark:text-slate-500"
                        )}
                      >
                        {s.chapter}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {s.shortTitle}
                        </div>
                        <div
                          className={cn(
                            "text-[11px] truncate",
                            active
                              ? "text-slate-300 dark:text-amber-100/75"
                              : "text-slate-500 dark:text-slate-400"
                          )}
                        >
                          {s.title}
                        </div>
                      </div>
                    </div>
                    <ChevronRight
                      className={cn(
                        "w-3.5 h-3.5 shrink-0",
                        active ? "text-amber-300" : "text-slate-400"
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Export & Share Panel */}
          <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-4 space-y-3">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Compartir con la Liga
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Exporta la tarjeta actual, el póster con las {totalSlides} diapositivas o el texto listo para WhatsApp.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
              <button
                type="button"
                onClick={handleCopySlideImage}
                disabled={isCopyingSlide}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {isCopyingSlide ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {isCopyingSlide ? "Copiando imagen..." : "Copiar Tarjeta Actual"}
              </button>

              <button
                type="button"
                onClick={handleDownloadSlidePng}
                disabled={isExportingSlide}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#242934] hover:bg-slate-100 dark:hover:bg-[#2c3240] text-slate-800 dark:text-slate-100 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {isExportingSlide ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {isExportingSlide ? "Descargando..." : "Descargar PNG Actual"}
              </button>

              <button
                type="button"
                onClick={handleDownloadFullPoster}
                disabled={isExportingPoster}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-amber-300/80 dark:border-amber-400/35 bg-amber-50 dark:bg-amber-400/10 hover:bg-amber-100 dark:hover:bg-amber-400/20 text-amber-900 dark:text-amber-200 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {isExportingPoster ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LayoutGrid className="w-4 h-4" />
                )}
                {isExportingPoster
                  ? "Generando póster..."
                  : `Póster Completo (${totalSlides} en 1)`}
              </button>

              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4" />
                Copiar Resumen WhatsApp
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Off-screen Full Poster Sheet (mounted strictly during full poster export) */}
      {mountPosterSheet && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-[-99999px] pointer-events-none opacity-100 z-[-1]"
        >
          <RecapPosterSheet ref={posterCaptureRef} deck={deck} />
        </div>
      )}
    </div>
  );
};
