import React from "react";
import { cn } from "../../lib/utils";
import { PixelStar } from "./PixelArtIcons";

interface MyTeamBadgeProps {
  /** compact = pixel golden star only; full = pixel star + "Mi Equipo" label */
  compact?: boolean;
  className?: string;
}

/**
 * Consistent subtle indicator shown next to the user's favorite team across tables and views.
 * Marked with `copy-button-ignore` so PNG exports stay neutral for sharing in league chats.
 */
export const MyTeamBadge: React.FC<MyTeamBadgeProps> = ({
  compact = true,
  className,
}) => {
  if (compact) {
    return (
      <span
        title="Tu equipo favorito (Modo Mi Equipo)"
        className={cn(
          "inline-flex items-center justify-center shrink-0 copy-button-ignore",
          className
        )}
      >
        <PixelStar className="w-3.5 h-3.5" />
      </span>
    );
  }

  return (
    <span
      title="Tu equipo favorito (Modo Mi Equipo)"
      className={cn(
        "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-100/90 dark:bg-amber-400/20 border border-amber-300/80 dark:border-amber-400/35 text-[10px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300 shrink-0 copy-button-ignore",
        className
      )}
    >
      <PixelStar className="w-3 h-3" />
      <span>Mi Equipo</span>
    </span>
  );
};
