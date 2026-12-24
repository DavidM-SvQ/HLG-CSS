import React from "react";
import { cn } from "../../lib/utils";

export interface PixelIconProps {
  className?: string;
  title?: string;
}

/**
 * 20x20 Pixel-Art Cycling Emblem (cyclist in Maillot Amarillo on road bike)
 * Designed for crisp rendering in both Light and Dark mode.
 */
export function PixelCyclistEmblem({ className, title = "Fantasy Ciclismo HLG" }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      shapeRendering="crispEdges"
      className={cn("w-6 h-6 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Helmet (yellow + highlight + outline) */}
      <rect x="11" y="2" width="4" height="1" fill="#1e293b" />
      <rect x="10" y="3" width="1" height="2" fill="#1e293b" />
      <rect x="11" y="3" width="3" height="1" fill="#fef08a" />
      <rect x="14" y="3" width="2" height="1" fill="#eab308" />
      <rect x="11" y="4" width="5" height="1" fill="#eab308" />
      {/* Face & sunglasses */}
      <rect x="12" y="5" width="3" height="1" fill="#fdba74" />
      <rect x="14" y="5" width="2" height="1" fill="#0f172a" />
      {/* Yellow Jersey Torso (aero tuck) */}
      <rect x="7" y="6" width="5" height="1" fill="#facc15" />
      <rect x="6" y="7" width="6" height="2" fill="#eab308" />
      <rect x="8" y="6" width="3" height="1" fill="#fef08a" />
      {/* Arm reaching handlebars */}
      <rect x="11" y="8" width="2" height="1" fill="#fdba74" />
      <rect x="12" y="9" width="2" height="1" fill="#fdba74" />
      {/* Bib shorts & legs */}
      <rect x="5" y="8" width="2" height="2" fill="#0f172a" />
      <rect x="7" y="9" width="2" height="2" fill="#0f172a" />
      <rect x="8" y="11" width="2" height="2" fill="#fdba74" />
      <rect x="9" y="13" width="2" height="1" fill="#ffffff" />
      {/* Frame (racing red/cyan contrast) */}
      <rect x="5" y="11" width="7" height="1" fill="#ef4444" />
      <rect x="12" y="10" width="2" height="1" fill="#ef4444" />
      <rect x="13" y="11" width="1" height="3" fill="#ef4444" />
      <rect x="14" y="9" width="2" height="1" fill="#94a3b8" />
      <rect x="15" y="10" width="1" height="1" fill="#94a3b8" />
      <rect x="7" y="12" width="1" height="2" fill="#ef4444" />
      <rect x="8" y="13" width="4" height="1" fill="#ef4444" />
      {/* Rear Wheel */}
      <rect x="3" y="12" width="3" height="1" fill="#334155" />
      <rect x="2" y="13" width="1" height="3" fill="#334155" />
      <rect x="6" y="13" width="1" height="3" fill="#334155" />
      <rect x="3" y="16" width="3" height="1" fill="#334155" />
      <rect x="4" y="14" width="1" height="1" fill="#e2e8f0" />
      <rect x="3" y="13" width="1" height="1" fill="#94a3b8" />
      <rect x="5" y="15" width="1" height="1" fill="#94a3b8" />
      {/* Front Wheel */}
      <rect x="13" y="12" width="3" height="1" fill="#334155" />
      <rect x="12" y="13" width="1" height="3" fill="#334155" />
      <rect x="16" y="13" width="1" height="3" fill="#334155" />
      <rect x="13" y="16" width="3" height="1" fill="#334155" />
      <rect x="14" y="14" width="1" height="1" fill="#e2e8f0" />
      <rect x="13" y="13" width="1" height="1" fill="#94a3b8" />
      <rect x="15" y="15" width="1" height="1" fill="#94a3b8" />
      {/* Speed lines */}
      <rect x="1" y="7" width="3" height="1" fill="#facc15" opacity="0.7" />
      <rect x="2" y="9" width="2" height="1" fill="#facc15" opacity="0.45" />
      {/* Road strip */}
      <rect x="1" y="18" width="18" height="1" fill="#64748b" opacity="0.55" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Championship Trophy (Gold, Silver, Bronze)
 */
export function PixelTrophy({
  variant = "gold",
  className,
  title,
}: PixelIconProps & { variant?: "gold" | "silver" | "bronze" }) {
  const palette = {
    gold: {
      hi: "#fef08a",
      mid: "#facc15",
      shade: "#ca8a04",
      dark: "#854d0e",
      base: "#78350f",
    },
    silver: {
      hi: "#f8fafc",
      mid: "#cbd5e1",
      shade: "#94a3b8",
      dark: "#475569",
      base: "#334155",
    },
    bronze: {
      hi: "#fed7aa",
      mid: "#fb923c",
      shade: "#c2410c",
      dark: "#7c2d12",
      base: "#431407",
    },
  }[variant];

  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Top rim */}
      <rect x="4" y="1" width="8" height="1" fill={palette.dark} />
      {/* Cup body */}
      <rect x="4" y="2" width="8" height="5" fill={palette.mid} />
      <rect x="5" y="2" width="2" height="4" fill={palette.hi} />
      <rect x="10" y="2" width="2" height="5" fill={palette.shade} />
      {/* Taper */}
      <rect x="5" y="7" width="6" height="2" fill={palette.mid} />
      <rect x="6" y="7" width="1" height="2" fill={palette.hi} />
      <rect x="9" y="7" width="2" height="2" fill={palette.shade} />
      <rect x="6" y="9" width="4" height="1" fill={palette.shade} />
      {/* Left handle */}
      <rect x="2" y="3" width="2" height="1" fill={palette.shade} />
      <rect x="1" y="4" width="1" height="2" fill={palette.shade} />
      <rect x="2" y="6" width="2" height="1" fill={palette.dark} />
      {/* Right handle */}
      <rect x="12" y="3" width="2" height="1" fill={palette.shade} />
      <rect x="14" y="4" width="1" height="2" fill={palette.shade} />
      <rect x="12" y="6" width="2" height="1" fill={palette.dark} />
      {/* Stem */}
      <rect x="7" y="10" width="2" height="2" fill={palette.dark} />
      {/* Pedestal */}
      <rect x="5" y="12" width="6" height="1" fill={palette.mid} />
      <rect x="4" y="13" width="8" height="2" fill={palette.base} />
      <rect x="6" y="13" width="4" height="1" fill={palette.hi} opacity="0.6" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Podium Medal (1st, 2nd, 3rd)
 */
export function PixelMedal({
  place,
  className,
  title,
}: PixelIconProps & { place: 1 | 2 | 3 }) {
  const colors = {
    1: { hi: "#fef08a", mid: "#facc15", shade: "#ca8a04", rim: "#854d0e", ribbonA: "#dc2626", ribbonB: "#991b1b" },
    2: { hi: "#ffffff", mid: "#cbd5e1", shade: "#94a3b8", rim: "#475569", ribbonA: "#2563eb", ribbonB: "#1d4ed8" },
    3: { hi: "#fed7aa", mid: "#fb923c", shade: "#c2410c", rim: "#7c2d12", ribbonA: "#16a34a", ribbonB: "#15803d" },
  }[place];

  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Ribbon */}
      <rect x="4" y="1" width="3" height="4" fill={colors.ribbonA} />
      <rect x="9" y="1" width="3" height="4" fill={colors.ribbonB} />
      <rect x="5" y="4" width="6" height="2" fill={colors.ribbonA} />
      {/* Medal circle (pixelated octagon) */}
      <rect x="5" y="6" width="6" height="1" fill={colors.rim} />
      <rect x="4" y="7" width="8" height="6" fill={colors.mid} />
      <rect x="3" y="8" width="1" height="4" fill={colors.rim} />
      <rect x="12" y="8" width="1" height="4" fill={colors.rim} />
      <rect x="5" y="13" width="6" height="1" fill={colors.rim} />
      {/* Shine & shade */}
      <rect x="5" y="7" width="2" height="2" fill={colors.hi} />
      <rect x="10" y="10" width="2" height="3" fill={colors.shade} />
      {/* Pixel numeral inside medal */}
      {place === 1 && (
        <>
          <rect x="7" y="8" width="2" height="4" fill={colors.rim} />
          <rect x="6" y="9" width="1" height="1" fill={colors.rim} />
        </>
      )}
      {place === 2 && (
        <>
          <rect x="6" y="8" width="4" height="1" fill={colors.rim} />
          <rect x="9" y="9" width="1" height="1" fill={colors.rim} />
          <rect x="6" y="10" width="4" height="1" fill={colors.rim} />
          <rect x="6" y="11" width="1" height="1" fill={colors.rim} />
          <rect x="6" y="12" width="4" height="1" fill={colors.rim} />
        </>
      )}
      {place === 3 && (
        <>
          <rect x="6" y="8" width="4" height="1" fill={colors.rim} />
          <rect x="9" y="9" width="1" height="1" fill={colors.rim} />
          <rect x="7" y="10" width="3" height="1" fill={colors.rim} />
          <rect x="9" y="11" width="1" height="1" fill={colors.rim} />
          <rect x="6" y="12" width="4" height="1" fill={colors.rim} />
        </>
      )}
    </svg>
  );
}

export type PixelJerseyVariant = "yellow" | "pink" | "red" | "green" | "polka" | "rainbow" | "white";

/**
 * 16x16 Pixel-Art Cycling Jersey (Tour, Giro, Vuelta, Points, Mountain, Rainbow, Youth)
 */
export function PixelJersey({
  variant = "yellow",
  className,
  title,
}: PixelIconProps & { variant?: PixelJerseyVariant }) {
  const styles: Record<PixelJerseyVariant, { body: string; shade: string; collar: string; outline: string }> = {
    yellow: { body: "#facc15", shade: "#ca8a04", collar: "#1e293b", outline: "#854d0e" },
    pink: { body: "#f472b6", shade: "#db2777", collar: "#1e293b", outline: "#9d174d" },
    red: { body: "#ef4444", shade: "#b91c1c", collar: "#1e293b", outline: "#7f1d1d" },
    green: { body: "#22c55e", shade: "#15803d", collar: "#1e293b", outline: "#14532d" },
    polka: { body: "#ffffff", shade: "#e2e8f0", collar: "#dc2626", outline: "#64748b" },
    rainbow: { body: "#ffffff", shade: "#e2e8f0", collar: "#0f172a", outline: "#475569" },
    white: { body: "#f8fafc", shade: "#cbd5e1", collar: "#334155", outline: "#64748b" },
  };
  const s = styles[variant];

  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Outline top */}
      <rect x="4" y="1" width="2" height="1" fill={s.outline} />
      <rect x="10" y="1" width="2" height="1" fill={s.outline} />
      <rect x="6" y="2" width="4" height="1" fill={s.collar} />
      {/* Shoulders & sleeves */}
      <rect x="2" y="2" width="4" height="4" fill={s.body} />
      <rect x="10" y="2" width="4" height="4" fill={s.body} />
      <rect x="1" y="4" width="1" height="3" fill={s.outline} />
      <rect x="14" y="4" width="1" height="3" fill={s.outline} />
      <rect x="2" y="6" width="2" height="1" fill={s.shade} />
      <rect x="12" y="6" width="2" height="1" fill={s.shade} />
      {/* Torso */}
      <rect x="4" y="3" width="8" height="11" fill={s.body} />
      <rect x="10" y="4" width="2" height="10" fill={s.shade} />
      {/* Zipper */}
      <rect x="7" y="3" width="2" height="3" fill={s.collar} opacity="0.35" />
      {/* Polka dots for Mountain Jersey */}
      {variant === "polka" && (
        <>
          <rect x="5" y="5" width="2" height="2" fill="#dc2626" />
          <rect x="9" y="6" width="2" height="2" fill="#dc2626" />
          <rect x="5" y="9" width="2" height="2" fill="#dc2626" />
          <rect x="9" y="11" width="2" height="2" fill="#dc2626" />
          <rect x="2" y="3" width="1" height="1" fill="#dc2626" />
          <rect x="12" y="4" width="1" height="1" fill="#dc2626" />
        </>
      )}
      {/* UCI Rainbow stripes for World Champion */}
      {variant === "rainbow" && (
        <>
          <rect x="4" y="6" width="8" height="1" fill="#2563eb" />
          <rect x="4" y="7" width="8" height="1" fill="#dc2626" />
          <rect x="4" y="8" width="8" height="1" fill="#0f172a" />
          <rect x="4" y="9" width="8" height="1" fill="#eab308" />
          <rect x="4" y="10" width="8" height="1" fill="#16a34a" />
        </>
      )}
      {/* Bottom hem */}
      <rect x="4" y="14" width="8" height="1" fill={s.outline} />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Champion Crown
 */
export function PixelCrown({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      <rect x="2" y="4" width="2" height="2" fill="#facc15" />
      <rect x="7" y="2" width="2" height="3" fill="#fef08a" />
      <rect x="12" y="4" width="2" height="2" fill="#eab308" />
      <rect x="2" y="6" width="12" height="5" fill="#facc15" />
      <rect x="3" y="6" width="3" height="4" fill="#fef08a" />
      <rect x="11" y="6" width="3" height="5" fill="#ca8a04" />
      {/* Jewels */}
      <rect x="7" y="7" width="2" height="2" fill="#ef4444" />
      <rect x="4" y="8" width="1" height="1" fill="#38bdf8" />
      <rect x="11" y="8" width="1" height="1" fill="#22c55e" />
      {/* Base band */}
      <rect x="2" y="11" width="12" height="2" fill="#854d0e" />
      <rect x="3" y="11" width="10" height="1" fill="#eab308" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Alpine Mountain Peak
 */
export function PixelMountain({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Back peak */}
      <rect x="10" y="5" width="2" height="2" fill="#94a3b8" />
      <rect x="9" y="7" width="4" height="3" fill="#64748b" />
      <rect x="8" y="10" width="7" height="4" fill="#475569" />
      {/* Main peak */}
      <rect x="5" y="2" width="2" height="2" fill="#ffffff" />
      <rect x="4" y="4" width="4" height="2" fill="#f1f5f9" />
      <rect x="3" y="6" width="6" height="2" fill="#64748b" />
      <rect x="5" y="6" width="2" height="1" fill="#e2e8f0" />
      <rect x="2" y="8" width="8" height="3" fill="#475569" />
      <rect x="1" y="11" width="10" height="3" fill="#334155" />
      {/* Ground grass / finish line accent */}
      <rect x="1" y="14" width="14" height="1" fill="#16a34a" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Checkered Finish Flag
 */
export function PixelCheckeredFlag({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Pole */}
      <rect x="2" y="2" width="2" height="13" fill="#64748b" />
      <rect x="2" y="2" width="1" height="13" fill="#cbd5e1" />
      {/* Flag checker pattern */}
      <rect x="4" y="2" width="2" height="2" fill="#0f172a" />
      <rect x="6" y="2" width="2" height="2" fill="#ffffff" />
      <rect x="8" y="3" width="2" height="2" fill="#0f172a" />
      <rect x="10" y="3" width="2" height="2" fill="#ffffff" />
      <rect x="12" y="2" width="2" height="2" fill="#0f172a" />

      <rect x="4" y="4" width="2" height="2" fill="#ffffff" />
      <rect x="6" y="4" width="2" height="2" fill="#0f172a" />
      <rect x="8" y="5" width="2" height="2" fill="#ffffff" />
      <rect x="10" y="5" width="2" height="2" fill="#0f172a" />
      <rect x="12" y="4" width="2" height="2" fill="#ffffff" />

      <rect x="4" y="6" width="2" height="2" fill="#0f172a" />
      <rect x="6" y="6" width="2" height="2" fill="#ffffff" />
      <rect x="8" y="7" width="2" height="2" fill="#0f172a" />
      <rect x="10" y="7" width="2" height="2" fill="#ffffff" />
      <rect x="12" y="6" width="2" height="2" fill="#0f172a" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Lightning Bolt (Streak / Explosivity)
 */
export function PixelLightning({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      <rect x="8" y="1" width="4" height="2" fill="#fef08a" />
      <rect x="6" y="3" width="4" height="2" fill="#facc15" />
      <rect x="4" y="5" width="5" height="2" fill="#facc15" />
      <rect x="3" y="7" width="10" height="2" fill="#eab308" />
      <rect x="7" y="9" width="5" height="2" fill="#f59e0b" />
      <rect x="6" y="11" width="4" height="2" fill="#ea580c" />
      <rect x="4" y="13" width="3" height="2" fill="#c2410c" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Golden Star (MVP / Robo del Draft)
 */
export function PixelStar({
  className,
  title,
  muted = false,
}: PixelIconProps & { muted?: boolean }) {
  const cLight = muted ? "#e2e8f0" : "#fef08a";
  const cMain = muted ? "#cbd5e1" : "#facc15";
  const cMid = muted ? "#94a3b8" : "#eab308";
  const cDark = muted ? "#64748b" : "#ca8a04";
  const cShadow = muted ? "#475569" : "#854d0e";

  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      <rect x="7" y="1" width="2" height="3" fill={cLight} />
      <rect x="6" y="4" width="4" height="2" fill={cMain} />
      <rect x="1" y="6" width="14" height="2" fill={cMain} />
      <rect x="3" y="8" width="10" height="2" fill={cMid} />
      <rect x="4" y="10" width="8" height="2" fill={cMid} />
      <rect x="3" y="12" width="3" height="2" fill={cDark} />
      <rect x="10" y="12" width="3" height="2" fill={cDark} />
      <rect x="2" y="14" width="2" height="1" fill={cShadow} />
      <rect x="12" y="14" width="2" height="1" fill={cShadow} />
      <rect x="5" y="6" width="2" height="2" fill={cLight} />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Farolillo Rojo (Lanterne Rouge)
 */
export function PixelLantern({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Handle */}
      <rect x="6" y="1" width="4" height="1" fill="#475569" />
      <rect x="5" y="2" width="1" height="2" fill="#475569" />
      <rect x="10" y="2" width="1" height="2" fill="#475569" />
      {/* Cap */}
      <rect x="4" y="4" width="8" height="2" fill="#334155" />
      {/* Red glowing glass */}
      <rect x="4" y="6" width="8" height="6" fill="#ef4444" />
      <rect x="6" y="7" width="3" height="4" fill="#fca5a5" />
      <rect x="7" y="8" width="1" height="2" fill="#ffffff" />
      <rect x="4" y="6" width="1" height="6" fill="#991b1b" />
      <rect x="11" y="6" width="1" height="6" fill="#991b1b" />
      {/* Base */}
      <rect x="4" y="12" width="8" height="2" fill="#334155" />
      <rect x="5" y="14" width="6" height="1" fill="#1e293b" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Startlist Clipboard
 */
export function PixelClipboard({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Metal clip */}
      <rect x="6" y="1" width="4" height="1" fill="#475569" />
      <rect x="5" y="2" width="6" height="2" fill="#94a3b8" />
      <rect x="6" y="2" width="2" height="1" fill="#e2e8f0" />
      {/* Board frame */}
      <rect x="2" y="2" width="3" height="1" fill="#92400e" />
      <rect x="11" y="2" width="3" height="1" fill="#92400e" />
      <rect x="2" y="3" width="12" height="12" fill="#b45309" />
      <rect x="2" y="3" width="1" height="12" fill="#78350f" />
      <rect x="13" y="3" width="1" height="12" fill="#78350f" />
      <rect x="2" y="14" width="12" height="1" fill="#78350f" />
      {/* Paper sheet */}
      <rect x="4" y="4" width="8" height="10" fill="#f8fafc" />
      <rect x="11" y="4" width="1" height="10" fill="#e2e8f0" />
      {/* Checklist rows */}
      <rect x="5" y="6" width="1" height="1" fill="#16a34a" />
      <rect x="7" y="6" width="4" height="1" fill="#475569" />
      <rect x="5" y="8" width="1" height="1" fill="#16a34a" />
      <rect x="7" y="8" width="4" height="1" fill="#64748b" />
      <rect x="5" y="10" width="1" height="1" fill="#eab308" />
      <rect x="7" y="10" width="3" height="1" fill="#64748b" />
      <rect x="5" y="12" width="1" height="1" fill="#94a3b8" />
      <rect x="7" y="12" width="4" height="1" fill="#94a3b8" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Team / Managers Group
 */
export function PixelTeamUsers({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Right teammate (sky blue jersey) */}
      <rect x="10" y="3" width="3" height="1" fill="#0284c7" />
      <rect x="10" y="4" width="3" height="2" fill="#fdba74" />
      <rect x="9" y="7" width="5" height="1" fill="#0369a1" />
      <rect x="9" y="8" width="6" height="5" fill="#0ea5e9" />
      <rect x="13" y="8" width="2" height="5" fill="#0284c7" />
      <rect x="9" y="13" width="5" height="1" fill="#1e293b" />
      {/* Left foreground leader (amber/yellow jersey) */}
      <rect x="4" y="2" width="4" height="1" fill="#eab308" />
      <rect x="3" y="3" width="6" height="1" fill="#facc15" />
      <rect x="4" y="4" width="4" height="3" fill="#fdba74" />
      <rect x="7" y="5" width="1" height="1" fill="#1e293b" />
      <rect x="3" y="7" width="6" height="1" fill="#a16207" />
      <rect x="2" y="8" width="8" height="5" fill="#facc15" />
      <rect x="3" y="8" width="2" height="4" fill="#fef08a" />
      <rect x="8" y="8" width="2" height="5" fill="#ca8a04" />
      <rect x="2" y="13" width="8" height="2" fill="#1e293b" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Racing Bicycle (Cyclists)
 */
export function PixelBike({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Saddle & Handlebars */}
      <rect x="4" y="4" width="3" height="1" fill="#1e293b" />
      <rect x="10" y="3" width="3" height="1" fill="#475569" />
      <rect x="12" y="4" width="2" height="1" fill="#94a3b8" />
      <rect x="13" y="5" width="1" height="1" fill="#64748b" />
      {/* Racing Red Frame */}
      <rect x="5" y="5" width="1" height="2" fill="#94a3b8" />
      <rect x="5" y="6" width="6" height="1" fill="#ef4444" />
      <rect x="10" y="4" width="1" height="3" fill="#dc2626" />
      <rect x="4" y="7" width="1" height="2" fill="#ef4444" />
      <rect x="6" y="7" width="1" height="3" fill="#ef4444" />
      <rect x="7" y="9" width="2" height="2" fill="#b91c1c" />
      <rect x="8" y="8" width="2" height="1" fill="#ef4444" />
      <rect x="9" y="7" width="2" height="1" fill="#f87171" />
      <rect x="11" y="7" width="1" height="3" fill="#ef4444" />
      <rect x="5" y="10" width="3" height="1" fill="#dc2626" />
      {/* Rear Wheel */}
      <rect x="2" y="8" width="3" height="1" fill="#334155" />
      <rect x="1" y="9" width="1" height="3" fill="#334155" />
      <rect x="5" y="9" width="1" height="3" fill="#334155" />
      <rect x="2" y="12" width="3" height="1" fill="#334155" />
      <rect x="3" y="10" width="1" height="1" fill="#cbd5e1" />
      <rect x="2" y="9" width="1" height="1" fill="#94a3b8" />
      <rect x="4" y="11" width="1" height="1" fill="#94a3b8" />
      {/* Front Wheel */}
      <rect x="11" y="8" width="3" height="1" fill="#334155" />
      <rect x="10" y="9" width="1" height="3" fill="#334155" />
      <rect x="14" y="9" width="1" height="3" fill="#334155" />
      <rect x="11" y="12" width="3" height="1" fill="#334155" />
      <rect x="12" y="10" width="1" height="1" fill="#cbd5e1" />
      <rect x="11" y="9" width="1" height="1" fill="#94a3b8" />
      <rect x="13" y="11" width="1" height="1" fill="#94a3b8" />
      {/* Ground line */}
      <rect x="1" y="14" width="14" height="1" fill="#64748b" opacity="0.45" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Draft Board Grid
 */
export function PixelDraftGrid({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Frame */}
      <rect x="1" y="1" width="14" height="14" fill="#334155" />
      <rect x="2" y="2" width="12" height="12" fill="#1e293b" />
      {/* Top-Left Amber Card */}
      <rect x="2" y="2" width="5" height="5" fill="#facc15" />
      <rect x="2" y="2" width="2" height="2" fill="#fef08a" />
      <rect x="6" y="3" width="1" height="4" fill="#ca8a04" />
      {/* Top-Right Sky Card */}
      <rect x="9" y="2" width="5" height="5" fill="#38bdf8" />
      <rect x="9" y="2" width="2" height="2" fill="#bae6fd" />
      <rect x="13" y="3" width="1" height="4" fill="#0284c7" />
      {/* Bottom-Left Emerald Card */}
      <rect x="2" y="9" width="5" height="5" fill="#4ade80" />
      <rect x="2" y="9" width="2" height="2" fill="#bbf7d0" />
      <rect x="6" y="10" width="1" height="4" fill="#16a34a" />
      {/* Bottom-Right Purple Card */}
      <rect x="9" y="9" width="5" height="5" fill="#c084fc" />
      <rect x="9" y="9" width="2" height="2" fill="#e9d5ff" />
      <rect x="13" y="10" width="1" height="4" fill="#9333ea" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Info Badge
 */
export function PixelInfo({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Octagon badge */}
      <rect x="5" y="1" width="6" height="1" fill="#1e3a8a" />
      <rect x="3" y="2" width="10" height="1" fill="#2563eb" />
      <rect x="2" y="3" width="12" height="10" fill="#3b82f6" />
      <rect x="1" y="5" width="1" height="6" fill="#1e3a8a" />
      <rect x="14" y="5" width="1" height="6" fill="#1e3a8a" />
      <rect x="3" y="13" width="10" height="1" fill="#1d4ed8" />
      <rect x="5" y="14" width="6" height="1" fill="#1e3a8a" />
      {/* Shine & shade */}
      <rect x="3" y="3" width="3" height="2" fill="#93c5fd" />
      <rect x="12" y="6" width="2" height="7" fill="#1d4ed8" />
      {/* Letter i */}
      <rect x="7" y="4" width="2" height="2" fill="#ffffff" />
      <rect x="6" y="7" width="3" height="1" fill="#ffffff" />
      <rect x="7" y="8" width="2" height="3" fill="#ffffff" />
      <rect x="6" y="11" width="4" height="1" fill="#ffffff" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Settings Gear
 */
export function PixelGear({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Cardinal teeth */}
      <rect x="6" y="1" width="4" height="2" fill="#94a3b8" />
      <rect x="6" y="13" width="4" height="2" fill="#475569" />
      <rect x="1" y="6" width="2" height="4" fill="#94a3b8" />
      <rect x="13" y="6" width="2" height="4" fill="#475569" />
      {/* Diagonal teeth */}
      <rect x="2" y="2" width="2" height="2" fill="#cbd5e1" />
      <rect x="12" y="2" width="2" height="2" fill="#64748b" />
      <rect x="2" y="12" width="2" height="2" fill="#64748b" />
      <rect x="12" y="12" width="2" height="2" fill="#334155" />
      {/* Wheel body */}
      <rect x="4" y="3" width="8" height="10" fill="#94a3b8" />
      <rect x="3" y="4" width="10" height="8" fill="#94a3b8" />
      {/* Highlight & shade */}
      <rect x="4" y="3" width="5" height="2" fill="#e2e8f0" />
      <rect x="3" y="4" width="2" height="5" fill="#cbd5e1" />
      <rect x="11" y="6" width="2" height="6" fill="#475569" />
      <rect x="6" y="11" width="6" height="2" fill="#475569" />
      {/* Inner ring & hole */}
      <rect x="5" y="5" width="6" height="6" fill="#334155" />
      <rect x="6" y="6" width="4" height="4" fill="#f8fafc" />
      <rect x="7" y="7" width="2" height="2" fill="#94a3b8" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Cloud Sync (Datos v2 / Google Sheets)
 */
export function PixelCloudSync({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Cloud outline / shadow */}
      <rect x="5" y="2" width="5" height="1" fill="#0284c7" />
      <rect x="3" y="3" width="2" height="1" fill="#0284c7" />
      <rect x="10" y="3" width="2" height="1" fill="#0284c7" />
      <rect x="1" y="5" width="1" height="4" fill="#0284c7" />
      <rect x="14" y="5" width="1" height="4" fill="#0284c7" />
      {/* Cloud puffy fill */}
      <rect x="5" y="3" width="5" height="2" fill="#ffffff" />
      <rect x="3" y="4" width="9" height="2" fill="#f0f9ff" />
      <rect x="2" y="5" width="12" height="4" fill="#e0f2fe" />
      <rect x="2" y="8" width="12" height="2" fill="#7dd3fc" />
      <rect x="2" y="10" width="12" height="1" fill="#0284c7" />
      {/* Emerald data sync accent below */}
      <rect x="5" y="11" width="6" height="3" fill="#22c55e" />
      <rect x="4" y="12" width="1" height="1" fill="#16a34a" />
      <rect x="11" y="12" width="1" height="1" fill="#16a34a" />
      <rect x="7" y="12" width="2" height="1" fill="#ffffff" />
      <rect x="6" y="14" width="4" height="1" fill="#15803d" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Monthly Calendar (Reporte mes)
 */
export function PixelCalendar({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Rings */}
      <rect x="4" y="1" width="2" height="2" fill="#475569" />
      <rect x="10" y="1" width="2" height="2" fill="#475569" />
      {/* Red header */}
      <rect x="2" y="2" width="12" height="3" fill="#ef4444" />
      <rect x="2" y="2" width="2" height="1" fill="#fca5a5" />
      <rect x="2" y="4" width="12" height="1" fill="#b91c1c" />
      {/* White page & border */}
      <rect x="2" y="5" width="12" height="9" fill="#f8fafc" />
      <rect x="1" y="3" width="1" height="11" fill="#334155" />
      <rect x="14" y="3" width="1" height="11" fill="#334155" />
      <rect x="2" y="14" width="12" height="1" fill="#334155" />
      {/* Date grid */}
      <rect x="4" y="7" width="2" height="2" fill="#94a3b8" />
      <rect x="7" y="7" width="2" height="2" fill="#94a3b8" />
      <rect x="10" y="7" width="2" height="2" fill="#f59e0b" />
      <rect x="4" y="10" width="2" height="2" fill="#94a3b8" />
      <rect x="7" y="10" width="2" height="2" fill="#ef4444" />
      <rect x="10" y="10" width="2" height="2" fill="#94a3b8" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Science Flask (Pruebas)
 */
export function PixelFlask({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Rim & Neck */}
      <rect x="5" y="1" width="6" height="1" fill="#475569" />
      <rect x="6" y="2" width="4" height="4" fill="#cbd5e1" />
      <rect x="6" y="2" width="1" height="4" fill="#64748b" />
      <rect x="9" y="2" width="1" height="4" fill="#64748b" />
      {/* Upper glass cone */}
      <rect x="5" y="6" width="6" height="2" fill="#e2e8f0" />
      <rect x="4" y="8" width="8" height="1" fill="#e2e8f0" />
      {/* Glowing Purple Potion */}
      <rect x="3" y="9" width="10" height="2" fill="#c084fc" />
      <rect x="2" y="11" width="12" height="3" fill="#9333ea" />
      <rect x="4" y="10" width="2" height="2" fill="#f0abfc" />
      <rect x="10" y="11" width="3" height="3" fill="#6b21a8" />
      {/* Bubbles */}
      <rect x="8" y="7" width="1" height="1" fill="#c084fc" />
      <rect x="7" y="12" width="1" height="1" fill="#ffffff" />
      {/* Outline */}
      <rect x="4" y="6" width="1" height="2" fill="#475569" />
      <rect x="11" y="6" width="1" height="2" fill="#475569" />
      <rect x="3" y="8" width="1" height="1" fill="#475569" />
      <rect x="12" y="8" width="1" height="1" fill="#475569" />
      <rect x="2" y="9" width="1" height="2" fill="#475569" />
      <rect x="13" y="9" width="1" height="2" fill="#475569" />
      <rect x="1" y="11" width="1" height="3" fill="#475569" />
      <rect x="14" y="11" width="1" height="3" fill="#475569" />
      <rect x="2" y="14" width="12" height="1" fill="#334155" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Analytics Bar Chart (Estadísticas)
 */
export function PixelBarChart({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Axes */}
      <rect x="2" y="2" width="1" height="12" fill="#475569" />
      <rect x="2" y="13" width="12" height="1" fill="#475569" />
      {/* Bar 1 (blue) */}
      <rect x="4" y="9" width="2" height="4" fill="#38bdf8" />
      <rect x="5" y="9" width="1" height="4" fill="#0284c7" />
      {/* Bar 2 (emerald) */}
      <rect x="7" y="6" width="2" height="7" fill="#4ade80" />
      <rect x="8" y="6" width="1" height="7" fill="#16a34a" />
      {/* Bar 3 (amber) */}
      <rect x="10" y="3" width="3" height="10" fill="#facc15" />
      <rect x="10" y="3" width="1" height="3" fill="#fef08a" />
      <rect x="12" y="3" width="1" height="10" fill="#ca8a04" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Spreadsheet Table (Datos v1)
 */
export function PixelSpreadsheet({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Outer border */}
      <rect x="2" y="1" width="12" height="14" fill="#15803d" />
      {/* Green header bar */}
      <rect x="3" y="2" width="10" height="3" fill="#22c55e" />
      <rect x="3" y="2" width="4" height="1" fill="#86efac" />
      {/* White sheet body */}
      <rect x="3" y="5" width="10" height="9" fill="#f8fafc" />
      {/* Grid lines */}
      <rect x="6" y="5" width="1" height="9" fill="#bbf7d0" />
      <rect x="10" y="5" width="1" height="9" fill="#bbf7d0" />
      <rect x="3" y="8" width="10" height="1" fill="#bbf7d0" />
      <rect x="3" y="11" width="10" height="1" fill="#bbf7d0" />
      {/* Data ticks */}
      <rect x="4" y="6" width="1" height="1" fill="#16a34a" />
      <rect x="7" y="6" width="2" height="1" fill="#64748b" />
      <rect x="4" y="9" width="1" height="1" fill="#16a34a" />
      <rect x="7" y="9" width="2" height="1" fill="#64748b" />
      <rect x="11" y="9" width="1" height="1" fill="#64748b" />
      <rect x="4" y="12" width="1" height="1" fill="#16a34a" />
      <rect x="7" y="12" width="2" height="1" fill="#64748b" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Sun (Light Mode)
 */
export function PixelSun({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Rays */}
      <rect x="7" y="1" width="2" height="2" fill="#f59e0b" />
      <rect x="7" y="13" width="2" height="2" fill="#f59e0b" />
      <rect x="1" y="7" width="2" height="2" fill="#f59e0b" />
      <rect x="13" y="7" width="2" height="2" fill="#f59e0b" />
      <rect x="3" y="3" width="1" height="1" fill="#fbbf24" />
      <rect x="12" y="3" width="1" height="1" fill="#fbbf24" />
      <rect x="3" y="12" width="1" height="1" fill="#fbbf24" />
      <rect x="12" y="12" width="1" height="1" fill="#fbbf24" />
      {/* Sun body */}
      <rect x="5" y="4" width="6" height="8" fill="#facc15" />
      <rect x="4" y="5" width="8" height="6" fill="#facc15" />
      {/* Highlight & warm shadow */}
      <rect x="5" y="5" width="2" height="2" fill="#fef08a" />
      <rect x="10" y="6" width="2" height="5" fill="#eab308" />
      <rect x="6" y="11" width="5" height="1" fill="#ca8a04" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Crescent Moon & Star (Dark Mode)
 */
export function PixelMoon({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Crescent body */}
      <rect x="6" y="2" width="4" height="1" fill="#94a3b8" />
      <rect x="4" y="3" width="4" height="2" fill="#cbd5e1" />
      <rect x="3" y="5" width="3" height="6" fill="#e2e8f0" />
      <rect x="4" y="11" width="4" height="2" fill="#cbd5e1" />
      <rect x="6" y="13" width="6" height="1" fill="#94a3b8" />
      <rect x="8" y="12" width="4" height="1" fill="#cbd5e1" />
      <rect x="11" y="10" width="2" height="2" fill="#94a3b8" />
      {/* Inner highlight */}
      <rect x="4" y="5" width="1" height="4" fill="#f8fafc" />
      <rect x="6" y="12" width="3" height="1" fill="#64748b" />
      {/* Twinkle pixel star */}
      <rect x="11" y="3" width="1" height="3" fill="#facc15" />
      <rect x="10" y="4" width="3" height="1" fill="#facc15" />
      <rect x="11" y="4" width="1" height="1" fill="#fef08a" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Magnifying Glass (Search)
 */
export function PixelMagnifier({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Lens ring */}
      <rect x="4" y="1" width="5" height="1" fill="#334155" />
      <rect x="2" y="2" width="2" height="1" fill="#334155" />
      <rect x="9" y="2" width="2" height="1" fill="#334155" />
      <rect x="1" y="3" width="1" height="5" fill="#334155" />
      <rect x="11" y="3" width="1" height="5" fill="#334155" />
      <rect x="2" y="8" width="2" height="1" fill="#334155" />
      <rect x="9" y="8" width="2" height="1" fill="#334155" />
      <rect x="4" y="9" width="5" height="1" fill="#334155" />
      {/* Glass interior */}
      <rect x="4" y="2" width="5" height="7" fill="#bae6fd" />
      <rect x="2" y="3" width="9" height="5" fill="#bae6fd" />
      <rect x="3" y="3" width="2" height="2" fill="#f0f9ff" />
      <rect x="8" y="6" width="2" height="2" fill="#38bdf8" />
      {/* Handle */}
      <rect x="10" y="9" width="2" height="2" fill="#64748b" />
      <rect x="11" y="11" width="2" height="2" fill="#b45309" />
      <rect x="12" y="12" width="2" height="2" fill="#92400e" />
      <rect x="13" y="13" width="2" height="2" fill="#78350f" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Eye (Vista Pública)
 */
export function PixelEye({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Top & bottom eyelid outline */}
      <rect x="5" y="3" width="6" height="1" fill="#334155" />
      <rect x="3" y="4" width="2" height="1" fill="#334155" />
      <rect x="11" y="4" width="2" height="1" fill="#334155" />
      <rect x="2" y="5" width="1" height="2" fill="#334155" />
      <rect x="13" y="5" width="1" height="2" fill="#334155" />
      <rect x="1" y="7" width="1" height="2" fill="#334155" />
      <rect x="14" y="7" width="1" height="2" fill="#334155" />
      <rect x="2" y="9" width="1" height="2" fill="#334155" />
      <rect x="13" y="9" width="1" height="2" fill="#334155" />
      <rect x="3" y="11" width="2" height="1" fill="#334155" />
      <rect x="11" y="11" width="2" height="1" fill="#334155" />
      <rect x="5" y="12" width="6" height="1" fill="#334155" />
      {/* Sclera */}
      <rect x="5" y="4" width="6" height="8" fill="#f8fafc" />
      <rect x="3" y="5" width="10" height="6" fill="#f8fafc" />
      <rect x="2" y="7" width="12" height="2" fill="#e2e8f0" />
      {/* Iris & Pupil */}
      <rect x="6" y="5" width="4" height="6" fill="#0ea5e9" />
      <rect x="5" y="6" width="6" height="4" fill="#0ea5e9" />
      <rect x="7" y="7" width="2" height="2" fill="#0f172a" />
      <rect x="6" y="6" width="1" height="1" fill="#ffffff" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Control Sliders (Panel Admin)
 */
export function PixelSliders({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Tracks */}
      <rect x="2" y="3" width="12" height="2" fill="#64748b" />
      <rect x="2" y="7" width="12" height="2" fill="#64748b" />
      <rect x="2" y="11" width="12" height="2" fill="#64748b" />
      {/* Active fills */}
      <rect x="2" y="3" width="4" height="2" fill="#a855f7" />
      <rect x="2" y="7" width="8" height="2" fill="#f59e0b" />
      <rect x="2" y="11" width="6" height="2" fill="#0ea5e9" />
      {/* Knobs */}
      <rect x="5" y="2" width="3" height="4" fill="#c084fc" />
      <rect x="6" y="2" width="1" height="2" fill="#f3e8ff" />
      <rect x="9" y="6" width="3" height="4" fill="#facc15" />
      <rect x="10" y="6" width="1" height="2" fill="#fef9c3" />
      <rect x="7" y="10" width="3" height="4" fill="#38bdf8" />
      <rect x="8" y="10" width="1" height="2" fill="#e0f2fe" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Arcade Ghost (Draft Fantasma)
 */
export function PixelGhost({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Outline top */}
      <rect x="5" y="1" width="6" height="1" fill="#475569" />
      <rect x="3" y="2" width="2" height="1" fill="#475569" />
      <rect x="11" y="2" width="2" height="1" fill="#475569" />
      <rect x="2" y="3" width="1" height="11" fill="#475569" />
      <rect x="13" y="3" width="1" height="11" fill="#475569" />
      {/* Body */}
      <rect x="5" y="2" width="6" height="11" fill="#f1f5f9" />
      <rect x="3" y="3" width="10" height="10" fill="#f1f5f9" />
      {/* Lavender shading on right */}
      <rect x="11" y="3" width="2" height="10" fill="#c4b5fd" />
      <rect x="10" y="4" width="1" height="9" fill="#ddd6fe" />
      {/* Top shine */}
      <rect x="4" y="3" width="2" height="2" fill="#ffffff" />
      {/* Eyes */}
      <rect x="5" y="6" width="2" height="3" fill="#1e1b4b" />
      <rect x="9" y="6" width="2" height="3" fill="#1e1b4b" />
      <rect x="5" y="6" width="1" height="1" fill="#38bdf8" />
      <rect x="9" y="6" width="1" height="1" fill="#38bdf8" />
      {/* Wavy bottom feet */}
      <rect x="3" y="13" width="2" height="2" fill="#e2e8f0" />
      <rect x="7" y="13" width="2" height="2" fill="#e2e8f0" />
      <rect x="11" y="13" width="2" height="2" fill="#c4b5fd" />
      <rect x="5" y="13" width="2" height="1" fill="#475569" />
      <rect x="9" y="13" width="2" height="1" fill="#475569" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Magic Wand (Simulador "¿Y si...?")
 */
export function PixelWand({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Sparkles */}
      <rect x="3" y="2" width="1" height="3" fill="#facc15" />
      <rect x="2" y="3" width="3" height="1" fill="#facc15" />
      <rect x="13" y="8" width="1" height="3" fill="#38bdf8" />
      <rect x="12" y="9" width="3" height="1" fill="#38bdf8" />
      <rect x="8" y="1" width="1" height="1" fill="#f472b6" />
      {/* Glowing Star Tip */}
      <rect x="10" y="2" width="2" height="1" fill="#fef08a" />
      <rect x="9" y="3" width="4" height="3" fill="#facc15" />
      <rect x="10" y="3" width="2" height="2" fill="#ffffff" />
      <rect x="10" y="6" width="2" height="1" fill="#eab308" />
      {/* Wand Stick */}
      <rect x="8" y="6" width="2" height="2" fill="#a855f7" />
      <rect x="7" y="7" width="2" height="2" fill="#7c3aed" />
      <rect x="6" y="8" width="2" height="2" fill="#6d28d9" />
      <rect x="5" y="9" width="2" height="2" fill="#5b21b6" />
      <rect x="4" y="10" width="2" height="2" fill="#4c1d95" />
      <rect x="3" y="11" width="2" height="2" fill="#3b0764" />
      <rect x="2" y="12" width="2" height="2" fill="#1e1b4b" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Radar Screen (Radar Agentes Libres)
 */
export function PixelRadar({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Circular dark bezel */}
      <rect x="5" y="1" width="6" height="1" fill="#1e293b" />
      <rect x="3" y="2" width="10" height="1" fill="#1e293b" />
      <rect x="2" y="3" width="12" height="10" fill="#1e293b" />
      <rect x="1" y="5" width="14" height="6" fill="#1e293b" />
      <rect x="3" y="13" width="10" height="1" fill="#1e293b" />
      <rect x="5" y="14" width="6" height="1" fill="#1e293b" />
      {/* Deep emerald screen */}
      <rect x="5" y="2" width="6" height="12" fill="#064e3b" />
      <rect x="3" y="3" width="10" height="10" fill="#064e3b" />
      <rect x="2" y="5" width="12" height="6" fill="#064e3b" />
      {/* Grid crosshairs */}
      <rect x="7" y="2" width="1" height="12" fill="#047857" />
      <rect x="2" y="7" width="12" height="1" fill="#047857" />
      {/* Radar sweep wedge */}
      <rect x="8" y="3" width="3" height="4" fill="#10b981" />
      <rect x="8" y="5" width="4" height="2" fill="#34d399" />
      {/* Glowing target blips */}
      <rect x="10" y="4" width="2" height="2" fill="#fef08a" />
      <rect x="4" y="10" width="2" height="2" fill="#4ade80" />
      {/* Center origin */}
      <rect x="7" y="7" width="2" height="2" fill="#ecfdf5" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Crossed Swords (Rivalidades H2H / Comparaciones)
 */
export function PixelSwords({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Left-to-right blade */}
      <rect x="2" y="2" width="2" height="2" fill="#f8fafc" />
      <rect x="3" y="3" width="2" height="2" fill="#e2e8f0" />
      <rect x="4" y="4" width="2" height="2" fill="#cbd5e1" />
      <rect x="5" y="5" width="2" height="2" fill="#94a3b8" />
      <rect x="6" y="6" width="2" height="2" fill="#e2e8f0" />
      <rect x="7" y="7" width="2" height="2" fill="#cbd5e1" />
      <rect x="8" y="8" width="2" height="2" fill="#94a3b8" />
      <rect x="9" y="9" width="2" height="2" fill="#64748b" />
      {/* Right-to-left blade */}
      <rect x="12" y="2" width="2" height="2" fill="#f8fafc" />
      <rect x="11" y="3" width="2" height="2" fill="#e2e8f0" />
      <rect x="10" y="4" width="2" height="2" fill="#cbd5e1" />
      <rect x="9" y="5" width="2" height="2" fill="#94a3b8" />
      <rect x="8" y="6" width="2" height="2" fill="#f8fafc" />
      <rect x="7" y="7" width="2" height="2" fill="#e2e8f0" />
      <rect x="6" y="8" width="2" height="2" fill="#cbd5e1" />
      <rect x="5" y="9" width="2" height="2" fill="#94a3b8" />
      {/* Golden crossguards */}
      <rect x="3" y="9" width="2" height="2" fill="#facc15" />
      <rect x="5" y="11" width="2" height="2" fill="#ca8a04" />
      <rect x="11" y="9" width="2" height="2" fill="#facc15" />
      <rect x="9" y="11" width="2" height="2" fill="#ca8a04" />
      {/* Hilts */}
      <rect x="3" y="11" width="2" height="2" fill="#78350f" />
      <rect x="2" y="12" width="2" height="2" fill="#eab308" />
      <rect x="11" y="11" width="2" height="2" fill="#78350f" />
      <rect x="12" y="12" width="2" height="2" fill="#eab308" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Performance Gauge (Rendimiento)
 */
export function PixelGauge({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Outer dial bezel */}
      <rect x="4" y="2" width="8" height="1" fill="#334155" />
      <rect x="2" y="3" width="2" height="1" fill="#334155" />
      <rect x="12" y="3" width="2" height="1" fill="#334155" />
      <rect x="1" y="4" width="1" height="8" fill="#334155" />
      <rect x="14" y="4" width="1" height="8" fill="#334155" />
      <rect x="2" y="12" width="12" height="2" fill="#334155" />
      {/* Dial face */}
      <rect x="4" y="3" width="8" height="9" fill="#f8fafc" />
      <rect x="2" y="4" width="12" height="8" fill="#f8fafc" />
      {/* Colored speed arc */}
      <rect x="3" y="6" width="1" height="4" fill="#22c55e" />
      <rect x="4" y="4" width="2" height="2" fill="#4ade80" />
      <rect x="6" y="4" width="4" height="1" fill="#facc15" />
      <rect x="10" y="4" width="2" height="2" fill="#fb923c" />
      <rect x="12" y="6" width="1" height="4" fill="#ef4444" />
      {/* Needle pointing high-right */}
      <rect x="10" y="6" width="1" height="1" fill="#dc2626" />
      <rect x="9" y="7" width="1" height="1" fill="#dc2626" />
      <rect x="8" y="8" width="1" height="1" fill="#dc2626" />
      {/* Pivot */}
      <rect x="7" y="9" width="2" height="2" fill="#1e293b" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Stacked Layers (Por Rondas)
 */
export function PixelLayers({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Top amber diamond */}
      <rect x="6" y="2" width="4" height="1" fill="#fef08a" />
      <rect x="4" y="3" width="8" height="1" fill="#facc15" />
      <rect x="2" y="4" width="12" height="2" fill="#f59e0b" />
      <rect x="4" y="6" width="8" height="1" fill="#d97706" />
      <rect x="6" y="7" width="4" height="1" fill="#b45309" />
      {/* Middle sky layer */}
      <rect x="2" y="8" width="4" height="1" fill="#38bdf8" />
      <rect x="10" y="8" width="4" height="1" fill="#38bdf8" />
      <rect x="4" y="9" width="8" height="1" fill="#0284c7" />
      <rect x="6" y="10" width="4" height="1" fill="#0369a1" />
      {/* Bottom emerald layer */}
      <rect x="2" y="11" width="4" height="1" fill="#4ade80" />
      <rect x="10" y="11" width="4" height="1" fill="#4ade80" />
      <rect x="4" y="12" width="8" height="1" fill="#16a34a" />
      <rect x="6" y="13" width="4" height="1" fill="#15803d" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Fire Flame (Rachas / Hot Streaks)
 */
export function PixelFire({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Outer crimson/red tips */}
      <rect x="8" y="1" width="2" height="2" fill="#ef4444" />
      <rect x="7" y="3" width="4" height="2" fill="#ef4444" />
      <rect x="4" y="5" width="2" height="2" fill="#ef4444" />
      <rect x="6" y="5" width="6" height="3" fill="#dc2626" />
      <rect x="3" y="7" width="10" height="5" fill="#dc2626" />
      <rect x="4" y="12" width="8" height="2" fill="#b91c1c" />
      <rect x="6" y="14" width="4" height="1" fill="#991b1b" />
      {/* Mid orange flame */}
      <rect x="8" y="3" width="2" height="3" fill="#f97316" />
      <rect x="5" y="6" width="6" height="6" fill="#f97316" />
      <rect x="4" y="8" width="8" height="4" fill="#fb923c" />
      <rect x="5" y="12" width="6" height="1" fill="#f97316" />
      {/* Bright yellow/white core */}
      <rect x="7" y="8" width="2" height="5" fill="#facc15" />
      <rect x="6" y="9" width="4" height="4" fill="#facc15" />
      <rect x="7" y="10" width="2" height="3" fill="#fef9c3" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Bullseye Target (Estrategia Draft)
 */
export function PixelTarget({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Outer red ring */}
      <rect x="5" y="1" width="6" height="1" fill="#dc2626" />
      <rect x="3" y="2" width="10" height="1" fill="#ef4444" />
      <rect x="2" y="3" width="12" height="10" fill="#ef4444" />
      <rect x="1" y="5" width="14" height="6" fill="#ef4444" />
      <rect x="3" y="13" width="10" height="1" fill="#dc2626" />
      <rect x="5" y="14" width="6" height="1" fill="#b91c1c" />
      {/* White ring */}
      <rect x="5" y="3" width="6" height="10" fill="#f8fafc" />
      <rect x="3" y="5" width="10" height="6" fill="#f8fafc" />
      <rect x="4" y="4" width="8" height="8" fill="#f8fafc" />
      {/* Inner red bullseye */}
      <rect x="6" y="5" width="4" height="6" fill="#ef4444" />
      <rect x="5" y="6" width="6" height="4" fill="#ef4444" />
      {/* Center gold dot */}
      <rect x="7" y="7" width="2" height="2" fill="#facc15" />
      {/* Dart arrow from top-right */}
      <rect x="13" y="1" width="2" height="2" fill="#0ea5e9" />
      <rect x="12" y="2" width="2" height="2" fill="#38bdf8" />
      <rect x="11" y="4" width="1" height="1" fill="#334155" />
      <rect x="10" y="5" width="1" height="1" fill="#334155" />
      <rect x="9" y="6" width="1" height="1" fill="#1e293b" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Multi-Season Comparison Curves (Comparador Multi-Temporada)
 */
export function PixelTimeline({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Frame & Axes */}
      <rect x="1" y="2" width="1" height="12" fill="#475569" />
      <rect x="1" y="13" width="14" height="1" fill="#475569" />
      {/* Subtle vertical cutoff guide */}
      <rect x="9" y="2" width="1" height="2" fill="#94a3b8" />
      <rect x="9" y="6" width="1" height="2" fill="#94a3b8" />
      <rect x="9" y="10" width="1" height="2" fill="#94a3b8" />
      {/* Season B curve (cyan/sky) */}
      <rect x="2" y="11" width="2" height="1" fill="#38bdf8" />
      <rect x="4" y="10" width="2" height="1" fill="#38bdf8" />
      <rect x="6" y="8" width="2" height="2" fill="#0ea5e9" />
      <rect x="8" y="8" width="2" height="1" fill="#0ea5e9" />
      <rect x="10" y="6" width="2" height="2" fill="#0284c7" />
      <rect x="12" y="5" width="3" height="1" fill="#38bdf8" />
      {/* Season A curve (amber/gold) */}
      <rect x="2" y="12" width="2" height="1" fill="#facc15" />
      <rect x="4" y="11" width="2" height="1" fill="#facc15" />
      <rect x="6" y="10" width="2" height="1" fill="#f59e0b" />
      <rect x="8" y="7" width="2" height="2" fill="#f59e0b" />
      <rect x="10" y="4" width="2" height="2" fill="#facc15" />
      <rect x="12" y="2" width="3" height="2" fill="#eab308" />
      {/* Highlight peak dot */}
      <rect x="13" y="2" width="2" height="2" fill="#fef08a" />
      <rect x="13" y="5" width="2" height="1" fill="#bae6fd" />
    </svg>
  );
}

export type PixelAwardIconId =
  | "trophy-gold"
  | "trophy-silver"
  | "trophy-bronze"
  | "jersey-yellow"
  | "jersey-pink"
  | "jersey-red"
  | "jersey-green"
  | "jersey-polka"
  | "jersey-rainbow"
  | "jersey-white"
  | "crown"
  | "mountain"
  | "flag"
  | "star"
  | "lightning"
  | "lantern"
  | "cyclist";

export const PIXEL_AWARD_ICON_OPTIONS: { id: PixelAwardIconId; label: string }[] = [
  { id: "trophy-gold", label: "Copa Oro" },
  { id: "trophy-silver", label: "Copa Plata" },
  { id: "trophy-bronze", label: "Copa Bronce" },
  { id: "jersey-yellow", label: "Maillot Amarillo (Tour)" },
  { id: "jersey-pink", label: "Maglia Rosa (Giro)" },
  { id: "jersey-red", label: "Maillot Rojo (Vuelta)" },
  { id: "jersey-green", label: "Maillot Verde (Puntos)" },
  { id: "jersey-polka", label: "Maillot Lunares (Montaña)" },
  { id: "jersey-rainbow", label: "Maillot Arcoíris (Mundial)" },
  { id: "jersey-white", label: "Maillot Blanco (Joven)" },
  { id: "crown", label: "Corona Campeón" },
  { id: "mountain", label: "Cima / Monumentos" },
  { id: "flag", label: "Bandera de Meta" },
  { id: "star", label: "Estrella MVP / Robo Draft" },
  { id: "lightning", label: "Rayo Racha / Explosividad" },
  { id: "lantern", label: "Farolillo Rojo" },
  { id: "cyclist", label: "Ciclista Pixel" },
];

export function PixelAwardIcon({
  iconId,
  className,
  title,
}: {
  iconId: PixelAwardIconId | string;
  className?: string;
  title?: string;
}) {
  switch (iconId) {
    case "trophy-gold":
      return <PixelTrophy variant="gold" className={className} title={title} />;
    case "trophy-silver":
      return <PixelTrophy variant="silver" className={className} title={title} />;
    case "trophy-bronze":
      return <PixelTrophy variant="bronze" className={className} title={title} />;
    case "jersey-yellow":
      return <PixelJersey variant="yellow" className={className} title={title} />;
    case "jersey-pink":
      return <PixelJersey variant="pink" className={className} title={title} />;
    case "jersey-red":
      return <PixelJersey variant="red" className={className} title={title} />;
    case "jersey-green":
      return <PixelJersey variant="green" className={className} title={title} />;
    case "jersey-polka":
      return <PixelJersey variant="polka" className={className} title={title} />;
    case "jersey-rainbow":
      return <PixelJersey variant="rainbow" className={className} title={title} />;
    case "jersey-white":
      return <PixelJersey variant="white" className={className} title={title} />;
    case "crown":
      return <PixelCrown className={className} title={title} />;
    case "mountain":
      return <PixelMountain className={className} title={title} />;
    case "flag":
      return <PixelCheckeredFlag className={className} title={title} />;
    case "star":
      return <PixelStar className={className} title={title} />;
    case "lightning":
      return <PixelLightning className={className} title={title} />;
    case "lantern":
      return <PixelLantern className={className} title={title} />;
    case "cyclist":
      return <PixelCyclistEmblem className={className} title={title} />;
    default:
      return <PixelTrophy variant="gold" className={className} title={title} />;
  }
}

/**
 * 16x16 Pixel-Art Golden Quill / Chronicle Pen (Cronista IA & Previas IA)
 */
export function PixelQuill({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Sparkle top-left */}
      <rect x="2" y="2" width="1" height="3" fill="#facc15" />
      <rect x="1" y="3" width="3" height="1" fill="#facc15" />
      <rect x="2" y="3" width="1" height="1" fill="#fef08a" />
      {/* Quill feather plume (amber + sky accent) */}
      <rect x="11" y="1" width="3" height="1" fill="#f59e0b" />
      <rect x="10" y="2" width="5" height="2" fill="#facc15" />
      <rect x="9" y="4" width="5" height="2" fill="#f59e0b" />
      <rect x="8" y="6" width="5" height="2" fill="#d97706" />
      <rect x="7" y="8" width="4" height="2" fill="#f59e0b" />
      {/* Feather highlight */}
      <rect x="11" y="2" width="2" height="1" fill="#fef08a" />
      <rect x="10" y="4" width="2" height="1" fill="#fde047" />
      {/* Feather spine */}
      <rect x="13" y="2" width="1" height="1" fill="#92400e" />
      <rect x="12" y="3" width="1" height="1" fill="#92400e" />
      <rect x="11" y="4" width="1" height="1" fill="#92400e" />
      <rect x="10" y="5" width="1" height="1" fill="#92400e" />
      <rect x="9" y="6" width="1" height="1" fill="#92400e" />
      <rect x="8" y="7" width="1" height="1" fill="#92400e" />
      <rect x="7" y="8" width="1" height="1" fill="#92400e" />
      <rect x="6" y="9" width="1" height="2" fill="#78350f" />
      {/* Ink nib */}
      <rect x="5" y="10" width="2" height="2" fill="#334155" />
      <rect x="4" y="11" width="2" height="2" fill="#1e293b" />
      <rect x="3" y="13" width="2" height="1" fill="#0f172a" />
      {/* Ink line */}
      <rect x="2" y="14" width="9" height="1" fill="#38bdf8" />
      <rect x="11" y="14" width="3" height="1" fill="#0284c7" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Broadcast Clapperboard / Story Slate (Resumen Visual Recap)
 */
export function PixelClapperboard({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Top angled clapper bar with cycling jersey stripes */}
      <rect x="2" y="2" width="12" height="3" fill="#1e293b" />
      <rect x="3" y="2" width="2" height="2" fill="#facc15" />
      <rect x="6" y="2" width="2" height="2" fill="#ec4899" />
      <rect x="9" y="2" width="2" height="2" fill="#ef4444" />
      <rect x="12" y="2" width="2" height="2" fill="#22c55e" />
      {/* Hinge line */}
      <rect x="1" y="5" width="14" height="1" fill="#475569" />
      {/* Slate dark body */}
      <rect x="1" y="6" width="14" height="8" fill="#1e293b" />
      <rect x="2" y="7" width="12" height="6" fill="#0f172a" />
      {/* Golden play triangle inside screen */}
      <rect x="6" y="8" width="1" height="4" fill="#facc15" />
      <rect x="7" y="8" width="1" height="4" fill="#fef08a" />
      <rect x="8" y="9" width="2" height="2" fill="#facc15" />
      <rect x="10" y="9" width="1" height="2" fill="#ca8a04" />
      {/* Outer bottom rim */}
      <rect x="2" y="14" width="12" height="1" fill="#334155" />
    </svg>
  );
}

/**
 * 16x16 Pixel-Art Collectible Achievement Shield / Medal Badge (Álbum de Logros)
 */
export function PixelBadgeShield({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      {/* Shield gold outline */}
      <rect x="3" y="1" width="10" height="1" fill="#854d0e" />
      <rect x="2" y="2" width="1" height="7" fill="#854d0e" />
      <rect x="13" y="2" width="1" height="7" fill="#854d0e" />
      <rect x="3" y="9" width="1" height="2" fill="#854d0e" />
      <rect x="12" y="9" width="1" height="2" fill="#854d0e" />
      <rect x="4" y="11" width="2" height="2" fill="#854d0e" />
      <rect x="10" y="11" width="2" height="2" fill="#854d0e" />
      <rect x="6" y="13" width="4" height="2" fill="#854d0e" />
      {/* Inner royal shield body */}
      <rect x="3" y="2" width="10" height="7" fill="#eab308" />
      <rect x="4" y="9" width="8" height="2" fill="#ca8a04" />
      <rect x="6" y="11" width="4" height="2" fill="#ca8a04" />
      {/* Inner cobalt emblem */}
      <rect x="4" y="3" width="8" height="6" fill="#1d4ed8" />
      <rect x="5" y="9" width="6" height="2" fill="#1e40af" />
      <rect x="7" y="11" width="2" height="1" fill="#1e3a8a" />
      {/* Center bright pixel star */}
      <rect x="7" y="4" width="2" height="1" fill="#fef08a" />
      <rect x="6" y="5" width="4" height="2" fill="#facc15" />
      <rect x="7" y="7" width="2" height="2" fill="#fef08a" />
      <rect x="5" y="6" width="1" height="1" fill="#facc15" />
      <rect x="10" y="6" width="1" height="1" fill="#facc15" />
    </svg>
  );
}
