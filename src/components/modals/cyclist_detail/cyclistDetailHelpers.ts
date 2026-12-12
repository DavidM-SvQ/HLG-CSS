export type CyclistSortColumn =
  | "fecha"
  | "carrera"
  | "categoria"
  | "tipo"
  | "etapa"
  | "posicion"
  | "puntos"
  | "ciclistaText"
  | "eqText"
  | "pos";

export interface CyclistDetailItem {
  ciclistaText: string;
  eqText: string;
  carrera: string;
  categoria: string;
  fecha: string;
  tipo: string;
  etapa: string;
  pos: string;
  puntos: number;
}

export interface NumericOpFilter {
  op: string;
  val: string;
}

export type RankTier = "gold" | "emerald" | "neutral" | "orange" | "red" | "none";

export interface RankSummary {
  text: string;
  tier: RankTier;
}

export function parseDetailDate(d: string): Date {
  if (!d) return new Date(0);
  const p = d.split(/[-/]/);
  if (p.length !== 3) return new Date(0);
  return new Date(parseInt(p[2], 10), parseInt(p[1], 10) - 1, parseInt(p[0], 10));
}

export function parseDetailDateMs(d: string): number {
  if (!d) return 0;
  const p = d.split(/[-/]/);
  if (p.length !== 3) return 0;
  return new Date(parseInt(p[2], 10), parseInt(p[1], 10) - 1, parseInt(p[0], 10)).getTime();
}

export function computeRoundRank(
  ciclista: string,
  ronda: string,
  cyclistRoundMap: Record<string, string>,
  cyclistMetadata: Record<string, any>
): RankSummary {
  if (ronda === "-") return { text: "-", tier: "none" };
  const cyclistsInRound = Object.keys(cyclistRoundMap).filter((c) => cyclistRoundMap[c] === ronda);
  if (cyclistsInRound.length === 0) return { text: "-", tier: "none" };

  const sortedByPoints = [...cyclistsInRound].sort((a, b) => {
    const ptsA = cyclistMetadata[a]?.puntosTotales || 0;
    const ptsB = cyclistMetadata[b]?.puntosTotales || 0;
    return ptsB - ptsA;
  });

  const idx = sortedByPoints.indexOf(ciclista);
  if (idx === -1) return { text: "-", tier: "none" };

  const rank = idx + 1;
  const text = `${rank} de ${cyclistsInRound.length}`;
  if (rank === 1) return { text, tier: "gold" };
  if (rank <= 5) return { text, tier: "emerald" };
  if (rank <= 14) return { text, tier: "neutral" };
  if (rank <= 19) return { text, tier: "orange" };
  return { text, tier: "red" };
}

export function computeGlobalRank(
  ciclista: string,
  ronda: string,
  sortedDraftCyclistsGlobal: string[]
): RankSummary {
  if (ronda === "-" || ronda === "No draft" || sortedDraftCyclistsGlobal.length === 0) {
    return { text: "-", tier: "none" };
  }
  const idx = sortedDraftCyclistsGlobal.indexOf(ciclista);
  if (idx === -1) return { text: "-", tier: "none" };

  const rank = idx + 1;
  const total = sortedDraftCyclistsGlobal.length;
  const pct = Math.max(1, Math.ceil((rank / total) * 100));
  const text = `#${rank} (Top ${pct}%)`;

  if (rank === 1) return { text, tier: "gold" };
  if (pct <= 10) return { text, tier: "emerald" };
  if (pct <= 50) return { text, tier: "neutral" };
  if (pct <= 80) return { text, tier: "orange" };
  return { text, tier: "red" };
}

export interface CyclistFilterCriteria {
  filterMode: "quick" | "daily" | "monthly" | "yearly";
  dateRange: "all" | "24h" | "7d" | "30d" | "year";
  startDate: string;
  endDate: string;
  selectedMonth: string;
  selectedYear: string;
  categoryFilter: string[];
  typeFilter: string[];
  posFilter: NumericOpFilter;
  pointsFilter: NumericOpFilter;
  sortCol: CyclistSortColumn;
  sortDir: "asc" | "desc";
}

export function filterAndSortCyclistItems(
  items: CyclistDetailItem[],
  criteria: CyclistFilterCriteria
): CyclistDetailItem[] {
  const {
    filterMode,
    dateRange,
    startDate,
    endDate,
    selectedMonth,
    selectedYear,
    categoryFilter,
    typeFilter,
    posFilter,
    pointsFilter,
    sortCol,
    sortDir,
  } = criteria;

  const nowMs = Date.now();
  const currentYear = new Date().getFullYear();

  const filtered = items.filter((it) => {
    const eventDate = parseDetailDate(it.fecha);

    if (filterMode === "quick" && dateRange !== "all") {
      const diffDays = (nowMs - eventDate.getTime()) / (1000 * 60 * 60 * 24);
      switch (dateRange) {
        case "24h":
          if (diffDays > 1) return false;
          break;
        case "7d":
          if (diffDays > 7) return false;
          break;
        case "30d":
          if (diffDays > 30) return false;
          break;
        case "year":
          if (eventDate.getFullYear() !== currentYear) return false;
          break;
      }
    } else if (filterMode === "daily") {
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        if (eventDate < start) return false;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (eventDate > end) return false;
      }
    } else if (filterMode === "monthly" && selectedMonth) {
      const [year, month] = selectedMonth.split("-");
      if (
        eventDate.getFullYear() !== parseInt(year, 10) ||
        eventDate.getMonth() + 1 !== parseInt(month, 10)
      ) {
        return false;
      }
    } else if (filterMode === "yearly" && selectedYear) {
      if (eventDate.getFullYear() !== parseInt(selectedYear, 10)) return false;
    }

    if (categoryFilter.length > 0 && !categoryFilter.includes(it.categoria)) return false;
    if (typeFilter.length > 0 && !typeFilter.includes(it.tipo)) return false;

    if (posFilter.val !== "") {
      const posVal = parseFloat(it.pos);
      const filterVal = parseFloat(posFilter.val);
      if (!isNaN(posVal) && !isNaN(filterVal)) {
        if (posFilter.op === "=" && posVal !== filterVal) return false;
        if (posFilter.op === "<" && posVal >= filterVal) return false;
        if (posFilter.op === ">" && posVal <= filterVal) return false;
        if (posFilter.op === "<=" && posVal > filterVal) return false;
        if (posFilter.op === ">=" && posVal < filterVal) return false;
      } else if (it.pos !== posFilter.val) {
        return false;
      }
    }

    if (pointsFilter.val !== "") {
      const filterVal = parseFloat(pointsFilter.val);
      if (!isNaN(filterVal)) {
        if (pointsFilter.op === "=" && it.puntos !== filterVal) return false;
        if (pointsFilter.op === "<" && it.puntos >= filterVal) return false;
        if (pointsFilter.op === ">" && it.puntos <= filterVal) return false;
        if (pointsFilter.op === "<=" && it.puntos > filterVal) return false;
        if (pointsFilter.op === ">=" && it.puntos < filterVal) return false;
      }
    }

    return true;
  });

  filtered.sort((a, b) => {
    let valA: any = a[sortCol as keyof CyclistDetailItem] ?? "";
    let valB: any = b[sortCol as keyof CyclistDetailItem] ?? "";

    if (sortCol === "puntos") {
      valA = Number(valA) || 0;
      valB = Number(valB) || 0;
    } else if (sortCol === "pos" || sortCol === "etapa") {
      valA = parseFloat(valA) || 999999;
      valB = parseFloat(valB) || 999999;
    } else if (sortCol === "fecha") {
      valA = parseDetailDateMs(String(valA));
      valB = parseDetailDateMs(String(valB));
    } else {
      valA = String(valA).toLowerCase();
      valB = String(valB).toLowerCase();
    }

    if (valA < valB) return sortDir === "asc" ? -1 : 1;
    if (valA > valB) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  return filtered;
}
