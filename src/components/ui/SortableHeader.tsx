import React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "../../lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

export type SortDirection = "asc" | "desc";

export interface SortableHeaderProps {
  /** Visible column header label */
  label: string;
  /** Column key used for sorting (omit to render a non-sortable header with tooltip) */
  sortKey?: string;
  /** Currently active sort column key */
  activeSortKey?: string | null;
  /** Current sort direction */
  sortDirection?: SortDirection;
  /** Callback when the user clicks the header to sort */
  onSort?: (key: string) => void;
  /** Plain-Spanish explanation of what the column represents */
  meaning: string;
  /** Plain-Spanish explanation of how the metric is calculated */
  formula?: string;
  /** Horizontal alignment of the column */
  align?: "left" | "center" | "right";
  /** Additional classes for the <th> element */
  className?: string;
}

/**
 * Reusable table header cell (<th>) that provides:
 * 1. Click-to-sort with visual ascending/descending/idle indicators
 * 2. Rich hover tooltip on the header text explaining what the column represents and how it is calculated
 */
export const SortableHeader: React.FC<SortableHeaderProps> = ({
  label,
  sortKey,
  activeSortKey,
  sortDirection = "desc",
  onSort,
  meaning,
  formula,
  align = "left",
  className,
}) => {
  const isSortable = Boolean(sortKey && onSort);
  const isActive = isSortable && activeSortKey === sortKey;

  const justifyClass =
    align === "right"
      ? "justify-end"
      : align === "center"
      ? "justify-center"
      : "justify-start";

  const alignClass =
    align === "right"
      ? "text-right"
      : align === "center"
      ? "text-center"
      : "text-left";

  const tooltipAlign =
    align === "right" ? "end" : align === "center" ? "center" : "start";

  const handleClick = () => {
    if (isSortable && sortKey && onSort) {
      onSort(sortKey);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isSortable && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <th
      scope="col"
      aria-sort={
        !isSortable
          ? undefined
          : isActive
          ? sortDirection === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
      onClick={isSortable ? handleClick : undefined}
      onKeyDown={isSortable ? handleKeyDown : undefined}
      tabIndex={isSortable ? 0 : undefined}
      className={cn(
        alignClass,
        "select-none transition-colors",
        isSortable &&
          "cursor-pointer hover:bg-slate-100/90 dark:hover:bg-[#2a303d]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500/50 group/th",
        isActive && "text-slate-900 dark:text-amber-300",
        className
      )}
    >
      <div className={cn("inline-flex items-center gap-1 max-w-full", justifyClass)}>
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                className={cn(
                  "inline-flex items-center gap-1 border-b border-dotted border-slate-400/70 dark:border-slate-500/70 pb-[1px] leading-tight",
                  isSortable && "cursor-pointer",
                  !isSortable && "cursor-help"
                )}
              >
                {label}
              </span>
            }
          />
          <TooltipContent
            side="top"
            align={tooltipAlign}
            sideOffset={8}
            className="w-64 sm:w-72 max-w-[85vw] flex-col items-start gap-1.5 rounded-xl bg-slate-900 dark:bg-[#0f1117] text-slate-100 border border-slate-700/80 dark:border-slate-700 px-3.5 py-2.5 shadow-xl text-left normal-case tracking-normal font-normal leading-relaxed"
          >
            <span className="font-bold text-amber-300 text-xs block">
              {label}
            </span>
            <span className="text-[11px] text-slate-200 block">
              <strong className="text-white font-semibold">Qué representa:</strong>{" "}
              {meaning}
            </span>
            {formula && (
              <span className="text-[11px] text-slate-300 block border-t border-slate-700/70 pt-1.5 w-full">
                <strong className="text-amber-200 font-semibold">Cómo se calcula:</strong>{" "}
                {formula}
              </span>
            )}
            {isSortable && (
              <span className="text-[10px] text-slate-400 block pt-0.5">
                Pulsa en la cabecera para ordenar {isActive ? (sortDirection === "asc" ? "descendente" : "ascendente") : "por esta columna"}.
              </span>
            )}
          </TooltipContent>
        </Tooltip>

        {isSortable && (
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex shrink-0 copy-button-ignore transition-opacity",
              isActive
                ? "text-amber-600 dark:text-amber-400 opacity-100"
                : "text-slate-400 dark:text-slate-500 opacity-40 group-hover/th:opacity-100"
            )}
          >
            {isActive ? (
              sortDirection === "asc" ? (
                <ArrowUp className="w-3.5 h-3.5" />
              ) : (
                <ArrowDown className="w-3.5 h-3.5" />
              )
            ) : (
              <ArrowUpDown className="w-3 h-3" />
            )}
          </span>
        )}
      </div>
    </th>
  );
};
