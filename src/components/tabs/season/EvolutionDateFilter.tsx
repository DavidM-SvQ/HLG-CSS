import React, { useState, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronDown, Check, X, RotateCcw } from "lucide-react";
import { Button } from "../../ui/button";
import { cn } from "../../../lib/utils";
import {
  DateFilterType,
  MONTH_NAMES,
  WEEKS_LIST,
  parseDateFilterValue,
  formatDateFilterDisplay,
} from "./evolution_date_filter/dateFilterParsing";
import { DateFilterTabPanels } from "./evolution_date_filter/DateFilterTabPanels";

export type { DateFilterType };

export interface EvolutionDateFilterProps {
  value: string;
  onChange: (newValue: string) => void;
  availableDateRange?: { minDate: string; maxDate: string };
  className?: string;
}

const FILTER_TABS: Array<{ id: DateFilterType; label: string }> = [
  { id: "all", label: "Todo" },
  { id: "month", label: "Mes" },
  { id: "month_range", label: "Rango Meses" },
  { id: "week", label: "Semana" },
  { id: "week_range", label: "Rango Sem." },
  { id: "custom_range", label: "Fechas" },
];

export const EvolutionDateFilter = React.memo(function EvolutionDateFilter({
  value,
  onChange,
  availableDateRange,
  className,
}: EvolutionDateFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const parsedState = useMemo(
    () => parseDateFilterValue(value, availableDateRange),
    [value, availableDateRange]
  );

  const [activeTab, setActiveTab] = useState<DateFilterType>(parsedState.type);
  const [selectedMonth, setSelectedMonth] = useState<number>(parsedState.singleMonth);
  const [rangeMonthStart, setRangeMonthStart] = useState<number>(parsedState.monthRangeStart);
  const [rangeMonthEnd, setRangeMonthEnd] = useState<number>(parsedState.monthRangeEnd);
  const [selectedWeek, setSelectedWeek] = useState<number>(parsedState.singleWeek);
  const [rangeWeekStart, setRangeWeekStart] = useState<number>(parsedState.weekRangeStart);
  const [rangeWeekEnd, setRangeWeekEnd] = useState<number>(parsedState.weekRangeEnd);
  const [customStart, setCustomStart] = useState<string>(parsedState.customStart);
  const [customEnd, setCustomEnd] = useState<string>(parsedState.customEnd);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(parsedState.type);
      setSelectedMonth(parsedState.singleMonth);
      setRangeMonthStart(parsedState.monthRangeStart);
      setRangeMonthEnd(parsedState.monthRangeEnd);
      setSelectedWeek(parsedState.singleWeek);
      setRangeWeekStart(parsedState.weekRangeStart);
      setRangeWeekEnd(parsedState.weekRangeEnd);
      setCustomStart(parsedState.customStart);
      setCustomEnd(parsedState.customEnd);
    }
  }, [isOpen, parsedState]);

  const displayText = useMemo(() => formatDateFilterDisplay(parsedState), [parsedState]);

  const currentSelectionPreview = useMemo(() => {
    switch (activeTab) {
      case "all":
        return "Toda la temporada completa";
      case "month":
        return `Mes: ${MONTH_NAMES[selectedMonth]}`;
      case "month_range": {
        const start = Math.min(rangeMonthStart, rangeMonthEnd);
        const end = Math.max(rangeMonthStart, rangeMonthEnd);
        return `Meses: ${MONTH_NAMES[start]} a ${MONTH_NAMES[end]}`;
      }
      case "week":
        return `Semana: ${WEEKS_LIST[selectedWeek]?.label || `S${selectedWeek + 1}`}`;
      case "week_range": {
        const start = Math.min(rangeWeekStart, rangeWeekEnd);
        const end = Math.max(rangeWeekStart, rangeWeekEnd);
        return `Semanas: ${WEEKS_LIST[start]?.label || "S1"} a ${WEEKS_LIST[end]?.label || "S48"}`;
      }
      case "custom_range":
        return `${customStart} al ${customEnd}`;
      default:
        return "";
    }
  }, [
    activeTab,
    selectedMonth,
    rangeMonthStart,
    rangeMonthEnd,
    selectedWeek,
    rangeWeekStart,
    rangeWeekEnd,
    customStart,
    customEnd,
  ]);

  const handleApply = useCallback(
    (tabToApply?: DateFilterType) => {
      const tab = tabToApply || activeTab;
      if (tab === "all") {
        onChange("all");
      } else if (tab === "month") {
        onChange(selectedMonth.toString());
      } else if (tab === "month_range") {
        const start = Math.min(rangeMonthStart, rangeMonthEnd);
        const end = Math.max(rangeMonthStart, rangeMonthEnd);
        onChange(`mrange_${start}_${end}`);
      } else if (tab === "week") {
        onChange(`w_${selectedWeek}`);
      } else if (tab === "week_range") {
        const start = Math.min(rangeWeekStart, rangeWeekEnd);
        const end = Math.max(rangeWeekStart, rangeWeekEnd);
        onChange(`wrange_${start}_${end}`);
      } else if (tab === "custom_range") {
        const start = customStart <= customEnd ? customStart : customEnd;
        const end = customStart <= customEnd ? customEnd : customStart;
        onChange(`custom_${start}_${end}`);
      }
      setIsOpen(false);
    },
    [
      activeTab,
      onChange,
      selectedMonth,
      rangeMonthStart,
      rangeMonthEnd,
      selectedWeek,
      rangeWeekStart,
      rangeWeekEnd,
      customStart,
      customEnd,
    ]
  );

  const handleResetToAll = useCallback(() => {
    onChange("all");
    setIsOpen(false);
  }, [onChange]);

  const handleApplyAll = useCallback(() => handleApply("all"), [handleApply]);

  return (
    <div className={cn("relative inline-block text-left w-full sm:w-auto", className)}>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "inline-flex items-center justify-between gap-2.5 px-3.5 py-2 text-sm font-semibold rounded-xl border transition-all shadow-xs cursor-pointer min-h-[38px] w-full sm:w-auto",
          parsedState.type !== "all"
            ? "bg-blue-50/90 text-blue-700 border-blue-200 hover:bg-blue-100/80 ring-2 ring-blue-500/10"
            : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50/80",
          isOpen && "ring-2 ring-blue-500/20 border-blue-500"
        )}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          <Calendar className={cn("w-4 h-4 shrink-0", parsedState.type !== "all" ? "text-blue-600" : "text-neutral-500")} />
          <span className="truncate">{displayText}</span>
        </div>
        <ChevronDown className={cn("w-4 h-4 text-neutral-400 shrink-0 transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      {isOpen &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={() => setIsOpen(false)}
          >
            <div
              className="relative w-full max-w-[490px] max-h-[92vh] sm:max-h-[85vh] bg-white border border-neutral-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-3.5 sm:p-4 border-b border-neutral-100 bg-neutral-50/90 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 bg-blue-100/80 text-blue-700 rounded-xl shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-neutral-900 truncate">Acotación de Fechas</h4>
                    <p className="text-[11px] text-neutral-500 truncate">Elige el periodo o rango de fechas a visualizar</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {parsedState.type !== "all" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleResetToAll}
                      className="h-7 px-2 text-xs text-neutral-600 hover:text-blue-600 border-neutral-200 rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Ver todo</span>
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                    aria-label="Cerrar ventana"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex gap-1 p-1.5 sm:p-2 bg-neutral-100/90 border-b border-neutral-200/60 text-xs overflow-x-auto no-scrollbar shrink-0">
                {FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      if (tab.id === "all") handleApply("all");
                    }}
                    className={cn(
                      "py-1.5 px-3 rounded-lg font-medium transition-all text-center whitespace-nowrap cursor-pointer shrink-0 flex-1",
                      activeTab === tab.id
                        ? "bg-white text-blue-600 font-bold shadow-xs"
                        : "text-neutral-600 hover:text-neutral-900"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-4 overflow-y-auto max-h-[55vh] sm:max-h-[340px] flex-1">
                <DateFilterTabPanels
                  activeTab={activeTab}
                  selectedMonth={selectedMonth}
                  setSelectedMonth={setSelectedMonth}
                  rangeMonthStart={rangeMonthStart}
                  setRangeMonthStart={setRangeMonthStart}
                  rangeMonthEnd={rangeMonthEnd}
                  setRangeMonthEnd={setRangeMonthEnd}
                  selectedWeek={selectedWeek}
                  setSelectedWeek={setSelectedWeek}
                  rangeWeekStart={rangeWeekStart}
                  setRangeWeekStart={setRangeWeekStart}
                  rangeWeekEnd={rangeWeekEnd}
                  setRangeWeekEnd={setRangeWeekEnd}
                  customStart={customStart}
                  setCustomStart={setCustomStart}
                  customEnd={customEnd}
                  setCustomEnd={setCustomEnd}
                  availableDateRange={availableDateRange}
                  onApplyAll={handleApplyAll}
                />
              </div>

              {activeTab !== "all" && (
                <div className="p-3 sm:p-3.5 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between gap-2 shrink-0">
                  <div className="text-[11px] text-neutral-500 font-medium truncate max-w-[170px] sm:max-w-none">
                    {currentSelectionPreview}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsOpen(false)}
                      className="text-xs rounded-xl cursor-pointer"
                    >
                      Cancelar
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleApply()}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded-xl px-4 flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Aplicar filtro</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
});
