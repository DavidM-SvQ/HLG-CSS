import React from "react";
import { Calendar, Minus, Plus } from "lucide-react";
import { Button } from "../../../ui/button";
import { cn } from "../../../../lib/utils";
import {
  DateFilterType,
  MONTH_NAMES,
  MONTH_SHORT,
  WEEKS_LIST,
} from "./dateFilterParsing";

interface DateFilterTabPanelsProps {
  activeTab: DateFilterType;
  selectedMonth: number;
  setSelectedMonth: (val: number) => void;
  rangeMonthStart: number;
  setRangeMonthStart: (val: number) => void;
  rangeMonthEnd: number;
  setRangeMonthEnd: (val: number) => void;
  selectedWeek: number;
  setSelectedWeek: (val: number) => void;
  rangeWeekStart: number;
  setRangeWeekStart: React.Dispatch<React.SetStateAction<number>>;
  rangeWeekEnd: number;
  setRangeWeekEnd: React.Dispatch<React.SetStateAction<number>>;
  customStart: string;
  setCustomStart: (val: string) => void;
  customEnd: string;
  setCustomEnd: (val: string) => void;
  availableDateRange?: { minDate: string; maxDate: string };
  onApplyAll: () => void;
}

const MONTH_RANGE_PRESETS = [
  { label: "T1 (Ene-Mar)", start: 0, end: 2 },
  { label: "T2 (Abr-Jun)", start: 3, end: 5 },
  { label: "T3 (Jul-Sep)", start: 6, end: 8 },
  { label: "T4 (Oct-Dic)", start: 9, end: 11 },
  { label: "1º Semestre", start: 0, end: 5 },
  { label: "2º Semestre", start: 6, end: 11 },
];

const WEEK_RANGE_PRESETS = [
  { label: "S1 - S12 (T1)", start: 0, end: 11 },
  { label: "S13 - S24 (T2)", start: 12, end: 23 },
  { label: "S25 - S36 (T3)", start: 24, end: 35 },
  { label: "S37 - S48 (T4)", start: 36, end: 47 },
];

export const DateFilterTabPanels = React.memo(function DateFilterTabPanels({
  activeTab,
  selectedMonth,
  setSelectedMonth,
  rangeMonthStart,
  setRangeMonthStart,
  rangeMonthEnd,
  setRangeMonthEnd,
  selectedWeek,
  setSelectedWeek,
  rangeWeekStart,
  setRangeWeekStart,
  rangeWeekEnd,
  setRangeWeekEnd,
  customStart,
  setCustomStart,
  customEnd,
  setCustomEnd,
  availableDateRange,
  onApplyAll,
}: DateFilterTabPanelsProps) {
  if (activeTab === "all") {
    return (
      <div className="text-center py-6 space-y-3">
        <div className="inline-flex p-3 bg-blue-50 text-blue-600 rounded-full">
          <Calendar className="w-7 h-7" />
        </div>
        <div>
          <h5 className="font-bold text-neutral-800 text-sm">Visualizar temporada completa</h5>
          <p className="text-xs text-neutral-500 max-w-xs mx-auto mt-1">
            Muestra la evolución completa desde el primer registro hasta el último disponible sin cortes de fecha.
          </p>
        </div>
        <div className="pt-2">
          <Button
            onClick={onApplyAll}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs px-5 py-2 rounded-xl shadow-xs cursor-pointer"
          >
            Confirmar rango completo
          </Button>
        </div>
      </div>
    );
  }

  if (activeTab === "month") {
    return (
      <div className="space-y-3">
        <p className="text-xs font-semibold text-neutral-600">Selecciona el mes individual:</p>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {MONTH_NAMES.map((name, idx) => {
            const isSelected = selectedMonth === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedMonth(idx)}
                className={cn(
                  "py-2.5 px-2 rounded-xl text-xs font-medium border text-center transition-all cursor-pointer",
                  isSelected
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm font-bold scale-[1.02]"
                    : "bg-white text-neutral-700 border-neutral-200 hover:border-blue-300 hover:bg-blue-50/50"
                )}
              >
                {name}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeTab === "month_range") {
    return (
      <div className="space-y-4">
        <div>
          <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1.5">
            Atajos rápidos (Trimestres y Semestres)
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {MONTH_RANGE_PRESETS.map((preset, idx) => {
              const isMatch = rangeMonthStart === preset.start && rangeMonthEnd === preset.end;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setRangeMonthStart(preset.start);
                    setRangeMonthEnd(preset.end);
                  }}
                  className={cn(
                    "py-1.5 px-1 rounded-lg text-[11px] border text-center transition-all cursor-pointer font-medium",
                    idx >= 4 ? "col-span-2" : "col-span-1",
                    isMatch
                      ? "bg-blue-600 text-white border-blue-600 font-bold shadow-xs"
                      : "bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-neutral-100">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-neutral-600">Mes de inicio:</span>
              <span className="font-bold text-blue-600">{MONTH_NAMES[rangeMonthStart]}</span>
            </div>
            <div className="grid grid-cols-6 gap-1">
              {MONTH_SHORT.map((name, idx) => (
                <button
                  key={`start-${idx}`}
                  type="button"
                  onClick={() => setRangeMonthStart(idx)}
                  className={cn(
                    "py-1 text-[11px] font-medium rounded-lg border text-center transition-all cursor-pointer",
                    rangeMonthStart === idx
                      ? "bg-blue-600 text-white border-blue-600 font-bold shadow-xs"
                      : "bg-white text-neutral-700 border-neutral-200 hover:bg-blue-50/50"
                  )}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-neutral-600">Mes de fin:</span>
              <span className="font-bold text-blue-600">{MONTH_NAMES[rangeMonthEnd]}</span>
            </div>
            <div className="grid grid-cols-6 gap-1">
              {MONTH_SHORT.map((name, idx) => (
                <button
                  key={`end-${idx}`}
                  type="button"
                  onClick={() => setRangeMonthEnd(idx)}
                  className={cn(
                    "py-1 text-[11px] font-medium rounded-lg border text-center transition-all cursor-pointer",
                    rangeMonthEnd === idx
                      ? "bg-blue-600 text-white border-blue-600 font-bold shadow-xs"
                      : "bg-white text-neutral-700 border-neutral-200 hover:bg-blue-50/50"
                  )}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div className="p-2.5 bg-blue-50/70 rounded-xl border border-blue-100 text-center">
            <span className="text-xs font-bold text-blue-700">
              Abarca: {MONTH_NAMES[Math.min(rangeMonthStart, rangeMonthEnd)]} hasta{" "}
              {MONTH_NAMES[Math.max(rangeMonthStart, rangeMonthEnd)]}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === "week") {
    return (
      <div className="space-y-3">
        <p className="text-xs font-semibold text-neutral-600">
          Selecciona la semana ({WEEKS_LIST[selectedWeek]?.label}):
        </p>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[220px] overflow-y-auto pr-1">
          {WEEKS_LIST.map((w) => {
            const isSelected = selectedWeek === w.idx;
            return (
              <button
                key={w.idx}
                type="button"
                onClick={() => setSelectedWeek(w.idx)}
                className={cn(
                  "py-2 px-1 rounded-lg text-[11px] border text-center transition-all cursor-pointer font-medium",
                  isSelected
                    ? "bg-blue-600 text-white border-blue-600 font-bold shadow-xs scale-[1.02]"
                    : "bg-white text-neutral-700 border-neutral-200 hover:border-blue-300 hover:bg-blue-50/50"
                )}
              >
                {w.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeTab === "week_range") {
    return (
      <div className="space-y-4">
        <div>
          <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1.5">
            Atajos rápidos por bloques de semanas
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {WEEK_RANGE_PRESETS.map((preset, idx) => {
              const isMatch = rangeWeekStart === preset.start && rangeWeekEnd === preset.end;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setRangeWeekStart(preset.start);
                    setRangeWeekEnd(preset.end);
                  }}
                  className={cn(
                    "py-1.5 px-2 rounded-lg text-[11px] border text-center transition-all cursor-pointer font-medium",
                    isMatch
                      ? "bg-blue-600 text-white border-blue-600 font-bold shadow-xs"
                      : "bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-neutral-100">
          <div className="bg-neutral-50 p-2.5 rounded-xl border border-neutral-200/80">
            <span className="text-[11px] font-semibold text-neutral-500 block mb-1">Semana inicio:</span>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setRangeWeekStart((prev) => Math.max(0, prev - 1))}
                className="p-1.5 bg-white border border-neutral-200 rounded-lg text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-bold text-sm text-neutral-800">
                {WEEKS_LIST[rangeWeekStart]?.label || `S${rangeWeekStart + 1}`}
              </span>
              <button
                type="button"
                onClick={() => setRangeWeekStart((prev) => Math.min(47, prev + 1))}
                className="p-1.5 bg-white border border-neutral-200 rounded-lg text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="bg-neutral-50 p-2.5 rounded-xl border border-neutral-200/80">
            <span className="text-[11px] font-semibold text-neutral-500 block mb-1">Semana fin:</span>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setRangeWeekEnd((prev) => Math.max(0, prev - 1))}
                className="p-1.5 bg-white border border-neutral-200 rounded-lg text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-bold text-sm text-neutral-800">
                {WEEKS_LIST[rangeWeekEnd]?.label || `S${rangeWeekEnd + 1}`}
              </span>
              <button
                type="button"
                onClick={() => setRangeWeekEnd((prev) => Math.min(47, prev + 1))}
                className="p-1.5 bg-white border border-neutral-200 rounded-lg text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="p-2.5 bg-blue-50/70 rounded-xl border border-blue-100 text-center">
          <span className="text-xs font-bold text-blue-700">
            Abarca: {WEEKS_LIST[Math.min(rangeWeekStart, rangeWeekEnd)]?.label} hasta{" "}
            {WEEKS_LIST[Math.max(rangeWeekStart, rangeWeekEnd)]?.label}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold text-neutral-600">Rango personalizado por días:</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-neutral-500 block mb-1">Fecha inicio:</label>
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="w-full text-xs bg-white border border-neutral-200 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-xs"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-neutral-500 block mb-1">Fecha fin:</label>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="w-full text-xs bg-white border border-neutral-200 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-xs"
          />
        </div>
      </div>
      {availableDateRange && (
        <p className="text-[11px] text-neutral-400">
          Fechas registradas en la app: {availableDateRange.minDate} al {availableDateRange.maxDate}
        </p>
      )}
    </div>
  );
});
