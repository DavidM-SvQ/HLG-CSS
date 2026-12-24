import React from "react";
import { cn } from "../../lib/utils";
import {
  PixelAwardIcon,
  PixelCheckeredFlag,
  PixelCrown,
  PixelCyclistEmblem,
  PixelJersey,
  PixelLantern,
  PixelLightning,
  PixelMedal,
  PixelStar,
} from "../ui/PixelArtIcons";
import {
  RecapAspectFormat,
  RecapSlide,
  RecapSlideTheme,
  RecapSurpriseItem,
} from "./types";

interface RecapSlideCanvasProps {
  slide: RecapSlide;
  slideIndex: number;
  totalSlides: number;
  format: RecapAspectFormat;
  staticExport?: boolean;
  className?: string;
}

const THEME_STYLES: Record<
  RecapSlideTheme,
  {
    bg: string;
    glow: string;
    accentText: string;
    accentBar: string;
    highlightBorder: string;
    mountainStroke: string;
  }
> = {
  yellow: {
    bg: "from-[#14171f] via-[#191d26] to-[#1d1911]",
    glow: "radial-gradient(circle at 84% 16%, rgba(250, 204, 21, 0.22), transparent 52%)",
    accentText: "text-amber-300",
    accentBar: "bg-amber-400",
    highlightBorder: "border-amber-400/35 bg-amber-400/10",
    mountainStroke: "rgba(250, 204, 21, 0.16)",
  },
  carbon: {
    bg: "from-[#12151c] via-[#171b24] to-[#111622]",
    glow: "radial-gradient(circle at 80% 18%, rgba(250, 204, 21, 0.16), transparent 48%)",
    accentText: "text-amber-300",
    accentBar: "bg-amber-400",
    highlightBorder: "border-amber-400/35 bg-amber-400/10",
    mountainStroke: "rgba(148, 163, 184, 0.18)",
  },
  pink: {
    bg: "from-[#15131c] via-[#1d1724] to-[#231420]",
    glow: "radial-gradient(circle at 82% 18%, rgba(244, 114, 182, 0.22), transparent 52%)",
    accentText: "text-pink-300",
    accentBar: "bg-pink-400",
    highlightBorder: "border-pink-400/35 bg-pink-400/10",
    mountainStroke: "rgba(244, 114, 182, 0.18)",
  },
  emerald: {
    bg: "from-[#101817] via-[#141e1d] to-[#11201a]",
    glow: "radial-gradient(circle at 82% 18%, rgba(52, 211, 153, 0.20), transparent 52%)",
    accentText: "text-emerald-300",
    accentBar: "bg-emerald-400",
    highlightBorder: "border-emerald-400/35 bg-emerald-400/10",
    mountainStroke: "rgba(52, 211, 153, 0.18)",
  },
  sky: {
    bg: "from-[#11161f] via-[#141c29] to-[#101c2c]",
    glow: "radial-gradient(circle at 82% 18%, rgba(56, 189, 248, 0.22), transparent 52%)",
    accentText: "text-sky-300",
    accentBar: "bg-sky-400",
    highlightBorder: "border-sky-400/35 bg-sky-400/10",
    mountainStroke: "rgba(56, 189, 248, 0.18)",
  },
  crimson: {
    bg: "from-[#191317] via-[#20161a] to-[#171217]",
    glow: "radial-gradient(circle at 84% 16%, rgba(248, 113, 113, 0.22), transparent 52%)",
    accentText: "text-rose-300",
    accentBar: "bg-rose-400",
    highlightBorder: "border-rose-400/35 bg-rose-400/10",
    mountainStroke: "rgba(248, 113, 113, 0.18)",
  },
};

function renderSurpriseIcon(icon: RecapSurpriseItem["icon"], className?: string) {
  switch (icon) {
    case "star":
      return <PixelStar className={className} />;
    case "lightning":
      return <PixelLightning className={className} />;
    case "lantern":
      return <PixelLantern className={className} />;
    case "crown":
      return <PixelCrown className={className} />;
    case "flag":
    default:
      return <PixelCheckeredFlag className={className} />;
  }
}

function getMetricAccentClass(accent?: string) {
  switch (accent) {
    case "amber":
      return "text-amber-300";
    case "sky":
      return "text-sky-300";
    case "emerald":
      return "text-emerald-300";
    case "rose":
      return "text-rose-300";
    case "pink":
      return "text-pink-300";
    default:
      return "text-white";
  }
}

export const RecapSlideCanvas: React.FC<RecapSlideCanvasProps> = ({
  slide,
  slideIndex,
  totalSlides,
  format,
  staticExport = false,
  className,
}) => {
  const theme = THEME_STYLES[slide.theme] || THEME_STYLES.carbon;
  const isStory = format === "story";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-gradient-to-br text-slate-100 border border-white/10 select-none flex flex-col justify-between shadow-xl",
        theme.bg,
        isStory
          ? "w-full max-w-[420px] mx-auto min-h-[650px] p-6"
          : "w-full min-h-[470px] sm:min-h-[510px] p-6 sm:p-8",
        className
      )}
    >
      {/* Top 4-color Grand Tour cycling stripe */}
      <div className="cycling-jersey-stripe absolute top-0 left-0 right-0 h-1.5" />

      {/* Subtle thematic radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: theme.glow }}
      />

      {/* Subtle Alpine elevation profile silhouette at bottom */}
      <svg
        viewBox="0 0 800 120"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 w-full h-24 pointer-events-none opacity-80"
      >
        <path
          d="M0,105 L65,92 L120,98 L195,54 L250,74 L335,28 L405,64 L490,38 L575,78 L660,44 L735,68 L800,52 L800,120 L0,120 Z"
          fill="rgba(255,255,255,0.025)"
        />
        <polyline
          points="0,105 65,92 120,98 195,54 250,74 335,28 405,64 490,38 575,78 660,44 735,68 800,52"
          fill="none"
          stroke={theme.mountainStroke}
          strokeWidth="2"
        />
      </svg>

      {/* Top Metadata Bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2 text-xs text-slate-400 font-medium min-w-0">
          <PixelCyclistEmblem className="w-5 h-5 shrink-0" title="" />
          <span className="truncate font-semibold text-slate-200">
            Fantasy Ciclismo HLG
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className={cn("font-mono tabular-nums font-semibold shrink-0", theme.accentText)}>
            {slide.chapter} / {String(totalSlides).padStart(2, "0")}
          </span>
        </div>

        <span className="text-[11px] font-mono text-slate-400 shrink-0 hidden sm:inline">
          {slide.shortTitle}
        </span>
      </div>

      {/* Main Content Body */}
      <div className="relative z-10 flex-1 flex flex-col justify-center py-5 sm:py-6">
        {/* Slide Header */}
        <div className="mb-5">
          <h2
            className={cn(
              "font-black tracking-tight text-white leading-tight [text-wrap:balance]",
              isStory ? "text-2xl" : "text-2xl sm:text-3xl"
            )}
          >
            {slide.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300/90 mt-1.5 leading-relaxed max-w-2xl">
            {slide.subtitle}
          </p>
        </div>

        {/* KIND 1: COVER */}
        {slide.kind === "cover" && slide.cover && (
          <div className="space-y-5">
            <div
              className={cn(
                "grid gap-5 items-center",
                isStory ? "grid-cols-1" : "grid-cols-1 md:grid-cols-12"
              )}
            >
              <div className={cn(isStory ? "" : "md:col-span-7", "space-y-2")}>
                <div className="text-xs font-semibold text-amber-300/90">
                  {slide.cover.eyebrow}
                </div>
                <div
                  className={cn(
                    "font-black font-mono tabular-nums tracking-tight text-white leading-none",
                    isStory ? "text-5xl" : "text-5xl sm:text-6xl"
                  )}
                >
                  {slide.cover.heroValue}
                </div>
                <div className="text-sm text-slate-300">
                  {slide.cover.heroLabel}
                </div>

                {typeof slide.cover.progressPct === "number" && (
                  <div className="pt-3 max-w-md space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span>{slide.cover.progressText}</span>
                      <span className="font-mono tabular-nums font-bold text-amber-300">
                        {slide.cover.progressPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300"
                        style={{
                          width: `${Math.max(4, slide.cover.progressPct)}%`,
                          transition: staticExport ? "none" : "width 500ms ease-out",
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div
                className={cn(
                  isStory ? "" : "md:col-span-5",
                  "rounded-xl border p-4 sm:p-5 flex items-center gap-4",
                  theme.highlightBorder
                )}
              >
                <PixelJersey variant="yellow" className="w-12 h-12 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-amber-300">
                    Líder en Cabeza
                  </div>
                  <div className="text-base sm:text-lg font-extrabold text-white truncate mt-0.5">
                    {slide.cover.leaderName}
                  </div>
                  <div className="text-sm font-mono tabular-nums font-bold text-amber-200 mt-0.5">
                    {slide.cover.leaderValue}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom 3-column metrics strip separated by hairlines */}
            <div
              className={cn(
                "grid gap-4 pt-4 border-t border-white/10",
                isStory ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-3"
              )}
            >
              {slide.cover.metrics.map((m) => (
                <div key={m.label} className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-400 truncate">
                    {m.label}
                  </div>
                  <div
                    className={cn(
                      "text-xl sm:text-2xl font-black font-mono tabular-nums mt-0.5",
                      getMetricAccentClass(m.accent)
                    )}
                  >
                    {m.value}
                  </div>
                  {m.sublabel && (
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {m.sublabel}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* KIND 2: PODIUM */}
        {slide.kind === "podium" && slide.podium && (
          <div className="space-y-4">
            <div
              className={cn(
                "grid gap-3",
                isStory ? "grid-cols-1" : "grid-cols-1 md:grid-cols-3"
              )}
            >
              {slide.podium.topThree.map((item) => {
                const place = (item.rank <= 3 ? item.rank : 3) as 1 | 2 | 3;
                const isFirst = item.rank === 1;
                return (
                  <div
                    key={item.name}
                    className={cn(
                      "rounded-xl border p-4 flex flex-col justify-between gap-2.5",
                      isFirst
                        ? "border-amber-400/45 bg-amber-400/10"
                        : item.isHighlighted
                        ? "border-sky-400/45 bg-sky-400/10"
                        : "border-white/10 bg-white/[0.03]"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <PixelMedal place={place} className="w-7 h-7 shrink-0" />
                      <span
                        className={cn(
                          "text-xs font-mono tabular-nums font-bold",
                          isFirst ? "text-amber-300" : "text-slate-400"
                        )}
                      >
                        {item.delta}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-base font-extrabold text-white truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {item.subtitle}
                      </div>
                    </div>
                    <div className="pt-1 border-t border-white/10 flex items-baseline justify-between">
                      <span className="text-[11px] text-slate-400">Total</span>
                      <span
                        className={cn(
                          "text-lg font-black font-mono tabular-nums",
                          isFirst ? "text-amber-300" : "text-white"
                        )}
                      >
                        {item.value}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {slide.podium.rest.length > 0 && (
              <div className="divide-y divide-white/10 border-t border-white/10 pt-2">
                {slide.podium.rest.map((item) => (
                  <div
                    key={item.name}
                    className={cn(
                      "py-2 flex items-center justify-between gap-3 text-xs sm:text-sm",
                      item.isHighlighted && "text-amber-200"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono tabular-nums text-slate-400 w-6 shrink-0 font-bold">
                        {item.rank}º
                      </span>
                      <div className="min-w-0">
                        <span className="font-bold text-slate-100 truncate block">
                          {item.name}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                      <span className="text-xs text-slate-400 hidden sm:inline">
                        {item.delta}
                      </span>
                      <span className="font-bold text-white">{item.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {slide.podium.footnote && (
              <p className="text-xs text-amber-200/90 pt-1">
                {slide.podium.footnote}
              </p>
            )}
          </div>
        )}

        {/* KIND 3: MVP */}
        {slide.kind === "mvp" && slide.mvp && (
          <div
            className={cn(
              "grid gap-5 items-stretch",
              isStory ? "grid-cols-1" : "grid-cols-1 md:grid-cols-12"
            )}
          >
            {/* Hero MVP Card */}
            <div
              className={cn(
                isStory ? "" : "md:col-span-5",
                "rounded-xl border border-pink-400/35 bg-pink-400/10 p-5 flex flex-col justify-between gap-4"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-pink-300">
                  Número 1 · MVP
                </span>
                <PixelCrown className="w-8 h-8" />
              </div>

              <div>
                <div className="text-2xl sm:text-3xl font-black text-white leading-tight">
                  {slide.mvp.featured.name}
                </div>
                <div className="text-xs text-pink-100/80 mt-1">
                  {slide.mvp.featured.subtitle}
                </div>
              </div>

              <div className="pt-3 border-t border-pink-300/20 flex items-baseline justify-between gap-2">
                <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-pink-300">
                  {slide.mvp.featured.value}
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-300 text-right">
                  {slide.mvp.featured.delta && <div>{slide.mvp.featured.delta}</div>}
                  {slide.mvp.featured.meta && (
                    <div className="text-slate-400">{slide.mvp.featured.meta}</div>
                  )}
                </div>
              </div>
            </div>

            {/* Runners-Up List */}
            <div
              className={cn(
                isStory ? "" : "md:col-span-7",
                "flex flex-col justify-between gap-2"
              )}
            >
              <div className="divide-y divide-white/10">
                {slide.mvp.runnersUp.map((rider) => (
                  <div key={rider.name} className="py-2.5 first:pt-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono tabular-nums text-xs font-bold text-slate-400 w-5 shrink-0">
                          {rider.rank}º
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {rider.name}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {rider.subtitle}
                            {rider.meta ? ` · ${rider.meta}` : ""}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-black text-white shrink-0">
                        {rider.value}
                      </span>
                    </div>
                    {typeof rider.ratio === "number" && (
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden ml-7">
                        <div
                          className="h-full rounded-full bg-pink-400/80"
                          style={{ width: `${Math.max(8, rider.ratio)}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {slide.mvp.footnote && (
                <p className="text-xs text-slate-300 pt-2 border-t border-white/10">
                  {slide.mvp.footnote}
                </p>
              )}
            </div>
          </div>
        )}

        {/* KIND 4: SPECIALTIES */}
        {slide.kind === "specialties" && slide.specialties && (
          <div className="space-y-4">
            <div
              className={cn(
                "grid gap-3.5",
                isStory ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
              )}
            >
              {slide.specialties.items.map((spec) => (
                <div
                  key={spec.id}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex items-center gap-4"
                >
                  <div className="w-11 h-11 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                    <PixelAwardIcon iconId={spec.icon} className="w-7 h-7" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-emerald-300">
                      {spec.title}
                    </div>
                    <div className="text-base font-extrabold text-white truncate mt-0.5">
                      {spec.leader}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {spec.detail}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm sm:text-base font-black font-mono tabular-nums text-white">
                      {spec.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {slide.specialties.footnote && (
              <p className="text-xs text-slate-400">{slide.specialties.footnote}</p>
            )}
          </div>
        )}

        {/* KIND 5: RACE STAGES */}
        {slide.kind === "race-stages" && slide.raceStages && (
          <div className="space-y-4">
            {slide.raceStages.dominantTeam && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-400/10 p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <PixelCheckeredFlag className="w-8 h-8 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-emerald-300">
                      Dominador de Parciales
                    </div>
                    <div className="text-base sm:text-lg font-extrabold text-white truncate">
                      {slide.raceStages.dominantTeam.name}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-black font-mono tabular-nums text-emerald-300">
                    {slide.raceStages.dominantTeam.wins}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {slide.raceStages.dominantTeam.detail}
                  </div>
                </div>
              </div>
            )}

            <div
              className={cn(
                "grid gap-3",
                isStory ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
              )}
            >
              {slide.raceStages.items.map((st) => (
                <div
                  key={`${st.stage}-${st.winner}`}
                  className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-emerald-300">
                      {st.stage}
                    </div>
                    <div className="text-sm font-bold text-white truncate">
                      {st.winner}
                    </div>
                    {st.topCyclist && (
                      <div className="text-[11px] text-slate-400 truncate">
                        {st.topCyclist}
                      </div>
                    )}
                  </div>
                  <div className="text-sm font-black font-mono tabular-nums text-white shrink-0">
                    {st.points}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* KIND 6: SURPRISES */}
        {slide.kind === "surprises" && slide.surprises && (
          <div
            className={cn(
              "grid gap-3.5",
              isStory ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
            )}
          >
            {slide.surprises.items.map((item) => {
              const toneClass =
                item.tone === "amber"
                  ? "text-amber-300"
                  : item.tone === "emerald"
                  ? "text-emerald-300"
                  : item.tone === "rose"
                  ? "text-rose-300"
                  : "text-sky-300";

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("text-xs font-bold", toneClass)}>
                      {item.kicker}
                    </span>
                    {renderSurpriseIcon(item.icon, "w-6 h-6 shrink-0")}
                  </div>
                  <div>
                    <div className="text-base sm:text-lg font-extrabold text-white leading-snug">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-300/90 mt-1 leading-relaxed">
                      {item.detail}
                    </div>
                  </div>
                  <div className={cn("text-xl font-black font-mono tabular-nums pt-1", toneClass)}>
                    {item.value}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* KIND 7: SPOTLIGHT / VERDICT */}
        {slide.kind === "spotlight" && slide.spotlight && (
          <div className="space-y-5">
            <div
              className={cn(
                "rounded-xl border border-rose-400/35 bg-rose-400/10 p-5 flex justify-between gap-4",
                isStory ? "flex-col items-start" : "flex-col sm:flex-row sm:items-center"
              )}
            >
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-bold text-rose-300">
                  Perfil · {slide.spotlight.archetype}
                </div>
                <div className="text-xl sm:text-2xl font-black text-white truncate">
                  {slide.spotlight.subjectName}
                </div>
                <div className="text-xs text-slate-300">
                  {slide.spotlight.subjectSubtitle}
                </div>
                <div className="text-xs text-rose-200/90 pt-1">
                  {slide.spotlight.archetypeNote}
                </div>
              </div>
              <div className={cn("shrink-0", isStory ? "" : "sm:text-right")}>
                <div className="text-[11px] font-medium text-slate-300">
                  {slide.spotlight.headlineMetric.label}
                </div>
                <div className="text-3xl sm:text-4xl font-black font-mono tabular-nums text-amber-300 leading-none mt-1">
                  {slide.spotlight.headlineMetric.value}
                </div>
                <div className="text-xs text-slate-200 mt-1">
                  {slide.spotlight.headlineMetric.context}
                </div>
              </div>
            </div>

            <div
              className={cn(
                "grid gap-3.5",
                isStory ? "grid-cols-1" : "grid-cols-3"
              )}
            >
              {slide.spotlight.stats.map((st) => (
                <div
                  key={st.label}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
                >
                  <div className="text-[11px] text-slate-400">{st.label}</div>
                  <div
                    className={cn(
                      "text-xl font-black font-mono tabular-nums mt-0.5",
                      getMetricAccentClass(st.accent)
                    )}
                  >
                    {st.value}
                  </div>
                  {st.sublabel && (
                    <div className="text-[11px] text-slate-300 truncate mt-0.5">
                      {st.sublabel}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="divide-y divide-white/10 border-t border-white/10 pt-2">
              {slide.spotlight.highlights.map((hl) => (
                <div
                  key={hl.label}
                  className="py-2 flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm"
                >
                  <span className="text-slate-400 font-medium">{hl.label}</span>
                  <div className="text-right">
                    <span className="font-bold text-white">{hl.value}</span>
                    {hl.detail && (
                      <span className="text-xs text-amber-300 font-mono tabular-nums ml-2">
                        {hl.detail}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Editorial Footer */}
      <div className="relative z-10 flex items-center justify-between gap-3 pt-3 border-t border-white/10 text-[11px] text-slate-400">
        <span className="truncate">{slide.footerTag}</span>
        <span className="font-mono tabular-nums shrink-0">
          {slideIndex + 1}/{totalSlides}
        </span>
      </div>
    </div>
  );
};
