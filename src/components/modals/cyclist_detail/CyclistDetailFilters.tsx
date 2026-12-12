import React, { useState, useMemo } from "react";
import { SlidersHorizontal, ChevronDown, RotateCcw } from "lucide-react";
import { cn } from "../../../lib/utils";
import { MultiSelect } from "../../ui/multi-select";
import { NumericOpFilter } from "./cyclistDetailHelpers";

interface FilterOption {
  value: string;
  label: string;
}

interface CyclistDetailFiltersProps {
  filterMode: "quick" | "daily" | "monthly" | "yearly";
  setFilterMode: (mode: "quick" | "daily" | "monthly" | "yearly") => void;
  dateRange: "all" | "24h" | "7d" | "30d" | "year";
  setDateRange: (range: "all" | "24h" | "7d" | "30d" | "year") => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  selectedMonth: string;
  setSelectedMonth: (val: string) => void;
  selectedYear: string;
  setSelectedYear: (val: string) => void;
  filterOptionsCat: FilterOption[];
  categoryFilter: string[];
  setCategoryFilter: (vals: string[]) => void;
  filterOptionsType: FilterOption[];
  typeFilter: string[];
  setTypeFilter: (vals: string[]) => void;
  localPosFilter: NumericOpFilter;
  setLocalPosFilter: (val: NumericOpFilter) => void;
  localPointsFilterAdv: NumericOpFilter;
  setLocalPointsFilterAdv: (val: NumericOpFilter) => void;
  onResetFilters: () => void;
}

const RECENT_YEARS = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

export const CyclistDetailFilters = React.memo(function CyclistDetailFilters({
  filterMode,
  setFilterMode,
  dateRange,
  setDateRange,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  selectedMonth,
  setSelectedMonth,
  selectedYear,
  setSelectedYear,
  filterOptionsCat,
  categoryFilter,
  setCategoryFilter,
  filterOptionsType,
  typeFilter,
  setTypeFilter,
  localPosFilter,
  setLocalPosFilter,
  localPointsFilterAdv,
  setLocalPointsFilterAdv,
  onResetFilters,
}: CyclistDetailFiltersProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filterMode === "quick" && dateRange !== "all") count++;
    if (filterMode === "daily" && (startDate || endDate)) count++;
    if (filterMode === "monthly" && selectedMonth) count++;
    if (filterMode === "yearly") count++;
    if (categoryFilter.length > 0) count++;
    if (typeFilter.length > 0) count++;
    if (localPosFilter.val.trim() !== "") count++;
    if (localPointsFilterAdv.val.trim() !== "") count++;
    return count;
  }, [
    filterMode,
    dateRange,
    startDate,
    endDate,
    selectedMonth,
    categoryFilter.length,
    typeFilter.length,
    localPosFilter.val,
    localPointsFilterAdv.val,
  ]);

  const inputBase =
    "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 hover:border-slate-300 dark:hover:border-slate-600 transition-colors";

  return (
    <div className="bg-slate-50/80 dark:bg-slate-900/70 rounded-xl border border-slate-200/80 dark:border-slate-800 mt-4 mb-2 copy-button-ignore">
      {/* Mobile collapsible header */}
      <div className="flex sm:hidden items-center justify-between px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setIsMobileOpen((prev) => !prev)}
          className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          aria-expanded={isMobileOpen}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>
            Filtros {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ""}
          </span>
          <ChevronDown
            className={cn(
              "w-3.5 h-3.5 text-slate-400 transition-transform",
              isMobileOpen && "rotate-180"
            )}
          />
        </button>

        {activeFiltersCount > 0 && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Limpiar</span>
          </button>
        )}
      </div>

      {/* Filter body (collapsible on mobile, always visible on sm+) */}
      <div
        className={cn(
          "flex-col gap-4 p-4 border-t border-slate-200/80 dark:border-slate-800 sm:border-t-0",
          isMobileOpen ? "flex" : "hidden sm:flex"
        )}
      >
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-4">
          <div className="flex flex-col gap-1.5 w-full sm:w-auto">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Fecha (Compuesto)
            </span>
            <div className="flex bg-slate-200/75 dark:bg-slate-800 p-1 rounded-lg w-full sm:w-auto overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] gap-0.5">
              {(
                [
                  { id: "quick", label: "Atajos" },
                  { id: "daily", label: "Diario" },
                  { id: "monthly", label: "Mensual" },
                  { id: "yearly", label: "Anual" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={cn(
                    "px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap flex-1 sm:flex-none cursor-pointer",
                    filterMode === tab.id
                      ? "bg-white dark:bg-slate-900 text-slate-950 dark:text-amber-300 shadow-2xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 md:gap-4 items-center w-full sm:w-auto mt-1 sm:mt-5">
            {filterMode === "quick" && (
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as any)}
                className={inputBase}
              >
                <option value="24h">Últimas 24h</option>
                <option value="7d">Últimos 7 días</option>
                <option value="30d">Últimos 30 días</option>
                <option value="year">Este año</option>
                <option value="all">Histórico completo</option>
              </select>
            )}

            {filterMode === "daily" && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={cn(inputBase, "flex-1 md:flex-none min-w-[120px]")}
                />
                <span className="text-slate-500 dark:text-slate-400 text-xs font-medium">hasta</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={cn(inputBase, "flex-1 md:flex-none min-w-[120px]")}
                />
              </div>
            )}

            {filterMode === "monthly" && (
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className={inputBase}
              />
            )}

            {filterMode === "yearly" && (
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className={inputBase}
              >
                {RECENT_YEARS.map((y) => (
                  <option key={y} value={y.toString()}>
                    {y}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Categoría
            </span>
            <MultiSelect
              options={filterOptionsCat}
              value={categoryFilter}
              onChange={setCategoryFilter}
              placeholder="Categorías"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Tipo
            </span>
            <MultiSelect
              options={filterOptionsType}
              value={typeFilter}
              onChange={setTypeFilter}
              placeholder="Tipos"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Posición
            </span>
            <div className="flex items-center shadow-2xs rounded-md">
              <select
                value={localPosFilter.op}
                onChange={(e) => setLocalPosFilter({ ...localPosFilter, op: e.target.value })}
                className="px-2 py-1.5 border border-r-0 border-slate-200 dark:border-slate-700 rounded-l-md text-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none w-12 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
              >
                <option value="=">=</option>
                <option value="<">&lt;</option>
                <option value=">">&gt;</option>
                <option value="<=">&le;</option>
                <option value=">=">&ge;</option>
              </select>
              <input
                type="text"
                value={localPosFilter.val}
                onChange={(e) => setLocalPosFilter({ ...localPosFilter, val: e.target.value })}
                placeholder="Ej: 1"
                className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-r-md text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 w-20 outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Puntos
            </span>
            <div className="flex items-center shadow-2xs rounded-md">
              <select
                value={localPointsFilterAdv.op}
                onChange={(e) => setLocalPointsFilterAdv({ ...localPointsFilterAdv, op: e.target.value })}
                className="px-2 py-1.5 border border-r-0 border-slate-200 dark:border-slate-700 rounded-l-md text-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none w-12 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
              >
                <option value="=">=</option>
                <option value="<">&lt;</option>
                <option value=">">&gt;</option>
                <option value="<=">&le;</option>
                <option value=">=">&ge;</option>
              </select>
              <input
                type="number"
                value={localPointsFilterAdv.val}
                onChange={(e) => setLocalPointsFilterAdv({ ...localPointsFilterAdv, val: e.target.value })}
                placeholder="Ej: 10"
                className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-r-md text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 w-20 outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>
          </div>

          <div className="ml-auto flex items-center">
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-1.5 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
            >
              Limpiar Filtros
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

