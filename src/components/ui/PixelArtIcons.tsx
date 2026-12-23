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
export function PixelStar({ className, title }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn("w-5 h-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
    >
      <rect x="7" y="1" width="2" height="3" fill="#fef08a" />
      <rect x="6" y="4" width="4" height="2" fill="#facc15" />
      <rect x="1" y="6" width="14" height="2" fill="#facc15" />
      <rect x="3" y="8" width="10" height="2" fill="#eab308" />
      <rect x="4" y="10" width="8" height="2" fill="#eab308" />
      <rect x="3" y="12" width="3" height="2" fill="#ca8a04" />
      <rect x="10" y="12" width="3" height="2" fill="#ca8a04" />
      <rect x="2" y="14" width="2" height="1" fill="#854d0e" />
      <rect x="12" y="14" width="2" height="1" fill="#854d0e" />
      <rect x="5" y="6" width="2" height="2" fill="#fef08a" />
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
