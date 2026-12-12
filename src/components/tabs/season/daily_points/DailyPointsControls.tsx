import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../../../lib/utils";
import { DateOption } from "../hooks/useDailyEvolutionData";

interface DailyPointsControlsProps {
  availableDates: string[];
  dateOptions: DateOption[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  comparisonMode: "single" | "range";
  onChangeComparisonMode: (mode: "single" | "range") => void;
  rangeStartDate: string;
  onChangeRangeStartDate: (date: string) => void;
  hasPrevDate: boolean;
  hasNextDate: boolean;
  onPrevDate: () => void;
  onNextDate: () => void;
  formatDisplayDate: (date: string) => string;
}

export const DailyPointsControls = React.memo(function DailyPointsControls({
  availableDates,
  dateOptions,
  selectedDate,
  onSelectDate,
  comparisonMode,
  onChangeComparisonMode,
  rangeStartDate,
  onChangeRangeStartDate,
  hasPrevDate,
  hasNextDate,
  onPrevDate,
  onNextDate,
  formatDisplayDate,
}: DailyPointsControlsProps) {
  return (
    <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs w-full max-w-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onPrevDate}
              disabled={!hasPrevDate}
              className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Día de competición anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="relative">
              <select
                value={selectedDate}
                onChange={(e) => onSelectDate(e.target.value)}
                className="pl-2.5 pr-8 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
              >
                {dateOptions.map((opt) => (
                  <option key={opt.date} value={opt.date}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onNextDate}
              disabled={!hasNextDate}
              className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="Día de competición siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
            <button
              type="button"
              onClick={() => onChangeComparisonMode("single")}
              className={cn(
                "px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer text-[11px]",
                comparisonMode === "single"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-amber-300 shadow-2xs font-bold"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
              )}
            >
              Jornada individual
            </button>
            <button
              type="button"
              onClick={() => onChangeComparisonMode("range")}
              className={cn(
                "px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer text-[11px]",
                comparisonMode === "range"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-amber-300 shadow-2xs font-bold"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
              )}
            >
              Comparar con fecha inicio
            </button>
          </div>

          {comparisonMode === "range" && (
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 animate-in fade-in">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Desde:</span>
              <select
                value={rangeStartDate}
                onChange={(e) => onChangeRangeStartDate(e.target.value)}
                className="px-2 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-medium text-slate-800 dark:text-slate-100 shadow-2xs cursor-pointer"
              >
                {availableDates
                  .filter((d) => d <= selectedDate)
                  .map((d) => (
                    <option key={d} value={d}>
                      {formatDisplayDate(d)}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
