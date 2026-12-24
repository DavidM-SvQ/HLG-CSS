import React from "react";
import {
  PixelBike,
  PixelCheckeredFlag,
  PixelCrown,
  PixelCyclistEmblem,
  PixelDraftGrid,
  PixelFire,
  PixelGauge,
  PixelJersey,
  PixelLantern,
  PixelLightning,
  PixelMountain,
  PixelStar,
  PixelSwords,
  PixelTarget,
  PixelTrophy,
} from "../ui/PixelArtIcons";
import { AchievementIconKey, AchievementRarity, AchievementCategory } from "../../lib/achievements/types";

export const RARITY_META: Record<
  AchievementRarity,
  {
    label: string;
    textClass: string;
    darkTextClass: string;
    frameClass: string;
    pedestalClass: string;
    dotColor: string;
  }
> = {
  legendary: {
    label: "Leyenda",
    textClass: "text-amber-700 dark:text-amber-300",
    darkTextClass: "text-amber-300",
    frameClass:
      "border-amber-300/90 dark:border-amber-400/45 bg-amber-50/45 dark:bg-amber-400/[0.07]",
    pedestalClass:
      "bg-amber-100/90 dark:bg-amber-400/15 border-amber-300/80 dark:border-amber-400/40",
    dotColor: "#facc15",
  },
  epic: {
    label: "Épico",
    textClass: "text-purple-700 dark:text-purple-300",
    darkTextClass: "text-purple-300",
    frameClass:
      "border-purple-300/80 dark:border-purple-400/40 bg-purple-50/40 dark:bg-purple-400/[0.07]",
    pedestalClass:
      "bg-purple-100/80 dark:bg-purple-400/15 border-purple-300/70 dark:border-purple-400/35",
    dotColor: "#c084fc",
  },
  rare: {
    label: "Raro",
    textClass: "text-sky-700 dark:text-sky-300",
    darkTextClass: "text-sky-300",
    frameClass:
      "border-sky-300/80 dark:border-sky-400/35 bg-sky-50/35 dark:bg-sky-400/[0.06]",
    pedestalClass:
      "bg-sky-100/80 dark:bg-sky-400/15 border-sky-300/70 dark:border-sky-400/35",
    dotColor: "#38bdf8",
  },
  common: {
    label: "Común",
    textClass: "text-emerald-700 dark:text-emerald-300",
    darkTextClass: "text-emerald-300",
    frameClass:
      "border-slate-200 dark:border-[#343b4a] bg-slate-50/60 dark:bg-white/[0.03]",
    pedestalClass:
      "bg-slate-100 dark:bg-[#242934] border-slate-200 dark:border-[#3b4254]",
    dotColor: "#4ade80",
  },
};

export const CATEGORY_LABELS: Record<AchievementCategory, string> = {
  dominio: "Dominio",
  especialidad: "Especialidad",
  estrategia: "Draft y Estrategia",
  epica: "Épica y Drama",
};

export function AchievementPixelIcon({
  icon,
  className,
}: {
  icon: AchievementIconKey;
  className?: string;
}) {
  switch (icon) {
    case "jersey-yellow":
      return <PixelJersey variant="yellow" className={className} />;
    case "trophy-gold":
      return <PixelTrophy variant="gold" className={className} />;
    case "crown":
      return <PixelCrown className={className} />;
    case "flag":
      return <PixelCheckeredFlag className={className} />;
    case "jersey-rainbow":
      return <PixelJersey variant="rainbow" className={className} />;
    case "jersey-pink":
      return <PixelJersey variant="pink" className={className} />;
    case "mountain":
      return <PixelMountain className={className} />;
    case "lightning":
      return <PixelLightning className={className} />;
    case "gauge":
      return <PixelGauge className={className} />;
    case "bike":
      return <PixelBike className={className} />;
    case "target":
      return <PixelTarget className={className} />;
    case "jersey-green":
      return <PixelJersey variant="green" className={className} />;
    case "jersey-white":
      return <PixelJersey variant="white" className={className} />;
    case "cyclist":
      return <PixelCyclistEmblem className={className} title="" />;
    case "star":
      return <PixelStar className={className} />;
    case "fire":
      return <PixelFire className={className} />;
    case "swords":
      return <PixelSwords className={className} />;
    case "lantern":
      return <PixelLantern className={className} />;
    case "trophy-bronze":
      return <PixelTrophy variant="bronze" className={className} />;
    case "jersey-polka":
      return <PixelJersey variant="polka" className={className} />;
    case "draft-grid":
      return <PixelDraftGrid className={className} />;
    default:
      return <PixelTrophy variant="gold" className={className} />;
  }
}
