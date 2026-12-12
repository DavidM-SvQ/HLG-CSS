export type DateFilterType = "all" | "month" | "month_range" | "week" | "week_range" | "custom_range";

export const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export const MONTH_SHORT = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];

export interface WeekInfo {
  idx: number;
  label: string;
  monthIdx: number;
  weekNum: number;
}

export const WEEKS_LIST: WeekInfo[] = Array.from({ length: 48 }, (_, idx) => {
  const monthIdx = Math.floor(idx / 4);
  const weekNum = (idx % 4) + 1;
  return {
    idx,
    label: `${MONTH_SHORT[monthIdx]} S${weekNum}`,
    monthIdx,
    weekNum,
  };
});

export interface ParsedDateFilterState {
  type: DateFilterType;
  singleMonth: number;
  monthRangeStart: number;
  monthRangeEnd: number;
  singleWeek: number;
  weekRangeStart: number;
  weekRangeEnd: number;
  customStart: string;
  customEnd: string;
}

export function parseDateFilterValue(
  value: string,
  availableDateRange?: { minDate: string; maxDate: string }
): ParsedDateFilterState {
  const defaultYear = new Date().getFullYear();
  const defaultStart = availableDateRange?.minDate || `${defaultYear}-01-01`;
  const defaultEnd = availableDateRange?.maxDate || `${defaultYear}-12-31`;

  const base: ParsedDateFilterState = {
    type: "all",
    singleMonth: 0,
    monthRangeStart: 0,
    monthRangeEnd: 2,
    singleWeek: 0,
    weekRangeStart: 0,
    weekRangeEnd: 7,
    customStart: defaultStart,
    customEnd: defaultEnd,
  };

  if (!value || value === "all") return base;

  if (value.startsWith("custom_")) {
    const parts = value.split("_");
    return { ...base, type: "custom_range", customStart: parts[1] || defaultStart, customEnd: parts[2] || defaultEnd };
  }

  if (value.startsWith("mrange_")) {
    const parts = value.split("_");
    return {
      ...base,
      type: "month_range",
      monthRangeStart: parseInt(parts[1], 10) || 0,
      monthRangeEnd: parseInt(parts[2], 10) || 0,
    };
  }

  if (value.startsWith("wrange_")) {
    const parts = value.split("_");
    return {
      ...base,
      type: "week_range",
      weekRangeStart: parseInt(parts[1], 10) || 0,
      weekRangeEnd: parseInt(parts[2], 10) || 0,
    };
  }

  if (value.startsWith("w_")) {
    const parts = value.split("_");
    return { ...base, type: "week", singleWeek: parseInt(parts[1], 10) || 0 };
  }

  if (value.includes("-")) {
    const [start, end] = value.split("-").map(Number);
    return {
      ...base,
      type: "month_range",
      monthRangeStart: !isNaN(start) ? start : 0,
      monthRangeEnd: !isNaN(end) ? end : 2,
    };
  }

  const monthNum = parseInt(value, 10);
  if (!isNaN(monthNum) && monthNum >= 0 && monthNum <= 11) {
    return { ...base, type: "month", singleMonth: monthNum };
  }

  return base;
}

export function formatDateFilterDisplay(parsedState: ParsedDateFilterState): string {
  switch (parsedState.type) {
    case "all":
      return "Todo el rango de fechas";
    case "month":
      return `Mes: ${MONTH_NAMES[parsedState.singleMonth]}`;
    case "month_range":
      return `Meses: ${MONTH_SHORT[parsedState.monthRangeStart]} - ${MONTH_SHORT[parsedState.monthRangeEnd]}`;
    case "week": {
      const wInfo = WEEKS_LIST[parsedState.singleWeek];
      return `Semana: ${wInfo ? wInfo.label : `S${parsedState.singleWeek + 1}`}`;
    }
    case "week_range": {
      const startInfo = WEEKS_LIST[parsedState.weekRangeStart];
      const endInfo = WEEKS_LIST[parsedState.weekRangeEnd];
      return `Semanas: ${startInfo?.label || "S1"} - ${endInfo?.label || "S48"}`;
    }
    case "custom_range":
      return `${parsedState.customStart} al ${parsedState.customEnd}`;
    default:
      return "Filtro de fecha";
  }
}
