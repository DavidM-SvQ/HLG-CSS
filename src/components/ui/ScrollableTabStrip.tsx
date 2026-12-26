import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../lib/utils";

interface ScrollableTabStripProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  /** Matches the parent surface behind the fade masks ("canvas" for page background, "pill" for segmented bar) */
  fadeSurface?: "canvas" | "pill";
  ariaLabel?: string;
}

/**
 * Horizontal tab strip with automatic edge gradient fades and subtle scroll chevrons
 * whenever items overflow horizontally — making off-screen tabs immediately discoverable on mobile & tablet.
 */
export function ScrollableTabStrip({
  children,
  className,
  innerClassName,
  fadeSurface = "canvas",
  ariaLabel,
}: ScrollableTabStripProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScroll - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    updateScrollState();

    const handleScroll = () => updateScrollState();
    el.addEventListener("scroll", handleScroll, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => updateScrollState());
      ro.observe(el);
    }

    window.addEventListener("resize", updateScrollState);

    return () => {
      el.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", updateScrollState);
      ro?.disconnect();
    };
  }, [updateScrollState]);

  const nudge = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(160, Math.round(el.clientWidth * 0.55));
    el.scrollBy({ left: direction * distance, behavior: "smooth" });
  };

  const leftFadeClass =
    fadeSurface === "pill"
      ? "from-slate-200/95 via-slate-200/70 dark:from-[#242934] dark:via-[#242934]/75"
      : "from-[#f5f6f8] via-[#f5f6f8]/80 dark:from-[#121418] dark:via-[#121418]/80";

  const rightFadeClass =
    fadeSurface === "pill"
      ? "from-slate-200/95 via-slate-200/70 dark:from-[#242934] dark:via-[#242934]/75"
      : "from-[#f5f6f8] via-[#f5f6f8]/80 dark:from-[#121418] dark:via-[#121418]/80";

  return (
    <div className={cn("relative min-w-0", className)}>
      <div
        ref={scrollerRef}
        role={ariaLabel ? "navigation" : undefined}
        aria-label={ariaLabel}
        className={cn(
          "flex items-center overflow-x-auto no-scrollbar scroll-smooth",
          innerClassName
        )}
      >
        {children}
      </div>

      {/* Left overflow fade + scroll button */}
      <div
        aria-hidden={!canScrollLeft}
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 flex items-center pl-0.5 pr-5 bg-gradient-to-r to-transparent transition-opacity duration-150",
          leftFadeClass,
          fadeSurface === "pill" && "rounded-l-xl",
          canScrollLeft ? "opacity-100" : "opacity-0"
        )}
      >
        <button
          type="button"
          tabIndex={canScrollLeft ? 0 : -1}
          onClick={() => nudge(-1)}
          aria-label="Desplazar pestañas a la izquierda"
          className={cn(
            "pointer-events-auto inline-flex items-center justify-center w-6 h-6 rounded-full bg-card/95 border border-border text-muted-foreground hover:text-foreground shadow-xs transition-colors cursor-pointer",
            !canScrollLeft && "pointer-events-none"
          )}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right overflow fade + scroll button */}
      <div
        aria-hidden={!canScrollRight}
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 flex items-center pr-0.5 pl-5 bg-gradient-to-l to-transparent transition-opacity duration-150",
          rightFadeClass,
          fadeSurface === "pill" && "rounded-r-xl",
          canScrollRight ? "opacity-100" : "opacity-0"
        )}
      >
        <button
          type="button"
          tabIndex={canScrollRight ? 0 : -1}
          onClick={() => nudge(1)}
          aria-label="Desplazar pestañas a la derecha"
          className={cn(
            "pointer-events-auto inline-flex items-center justify-center w-6 h-6 rounded-full bg-card/95 border border-border text-muted-foreground hover:text-foreground shadow-xs transition-colors cursor-pointer",
            !canScrollRight && "pointer-events-none"
          )}
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
