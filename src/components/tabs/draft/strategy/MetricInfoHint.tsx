import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";
import { cn } from "../../../../lib/utils";

interface MetricInfoHintProps {
  label?: string;
  description: string;
  className?: string;
  align?: "left" | "right" | "center";
}

export const MetricInfoHint: React.FC<MetricInfoHintProps> = ({
  label,
  description,
  className,
  align = "center",
}) => {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placement: "top" | "bottom" } | null>(null);

  const showTooltip = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 280;
    const margin = 12;
    let left = rect.left + rect.width / 2 - tooltipWidth / 2;
    if (align === "left") left = rect.left;
    else if (align === "right") left = rect.right - tooltipWidth;

    left = Math.max(margin, Math.min(left, window.innerWidth - tooltipWidth - margin));

    const placeBelow = rect.top < 120;
    const top = placeBelow ? rect.bottom + 8 : rect.top - 8;

    setCoords({ top, left, placement: placeBelow ? "bottom" : "top" });
    setOpen(true);
  };

  const hideTooltip = () => {
    setOpen(false);
  };

  return (
    <span
      ref={triggerRef}
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
      onFocus={showTooltip}
      onBlur={hideTooltip}
      onClick={(e) => {
        e.stopPropagation();
        if (open) hideTooltip();
        else showTooltip();
      }}
      className={cn(
        "inline-flex items-center gap-1 cursor-help align-middle copy-button-ignore",
        className
      )}
      tabIndex={0}
      aria-label={description}
    >
      {label && <span>{label}</span>}
      <Info className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-amber-300 transition-colors shrink-0" />
      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <span
            role="tooltip"
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: "280px",
              transform: coords.placement === "top" ? "translateY(-100%)" : "none",
            }}
            className="pointer-events-none z-[9999] p-2.5 rounded-xl text-left text-[11px] leading-relaxed font-normal normal-case tracking-normal whitespace-normal bg-slate-900 dark:bg-slate-950 text-slate-100 border border-slate-700/90 shadow-xl"
          >
            {description}
          </span>,
          document.body
        )}
    </span>
  );
};
