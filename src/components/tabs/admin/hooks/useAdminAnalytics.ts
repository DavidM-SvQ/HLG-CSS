import { useState, useEffect, useMemo } from "react";
import { supabase } from "../../../../supabase";

export interface AnalyticsBarItem {
  name: string;
  vistas: number;
}

export interface AnalyticsExportItem {
  name: string;
  image_copy: number;
  text_copy: number;
  image_download: number;
  total: number;
}

export interface AnalyticsSummary {
  uniqueSessions: number;
  totalEvents: number;
  tabData: AnalyticsBarItem[];
  teamData: AnalyticsBarItem[];
  raceClasificacionData: AnalyticsBarItem[];
  raceStartlistData: AnalyticsBarItem[];
  exportsData: AnalyticsExportItem[];
}

interface AnalyticsEventRow {
  event_name: string;
  event_data?: Record<string, any> | null;
  session_id?: string | null;
  created_at: string;
}

interface ServerAnalyticsPayload {
  uniqueSessions?: number;
  totalEvents?: number;
  tabVisits?: Array<{ tab: string; vistas: number }>;
  teamVisits?: AnalyticsBarItem[];
  raceClasificacionVisits?: AnalyticsBarItem[];
  raceStartlistVisits?: AnalyticsBarItem[];
  exports?: AnalyticsExportItem[];
}

const TAB_LABELS: Record<string, string> = {
  season: "Temporada",
  "season-puntos": "Temporada (Puntos)",
  "season-victorias": "Temporada (Victorias)",
  "season-ciclistas": "Temporada (Ciclistas)",
  team: "Equipos",
  race: "Ranking",
  draft: "Draft",
  startlist: "Startlist",
  resultados: "Resultados",
};

const EMPTY_SUMMARY: AnalyticsSummary = {
  uniqueSessions: 0,
  totalEvents: 0,
  tabData: [],
  teamData: [],
  raceClasificacionData: [],
  raceStartlistData: [],
  exportsData: [],
};

function mapTabDisplayName(tab: string): string {
  return TAB_LABELS[tab] || tab;
}

function buildDateBounds(
  filterMode: "quick" | "daily" | "monthly" | "yearly",
  dateRange: "24h" | "7d" | "30d" | "year" | "all",
  startDate: string,
  endDate: string,
  selectedMonth: string,
  selectedYear: string
): { pStart: string | null; pEnd: string | null } {
  const now = new Date();

  if (filterMode === "quick") {
    if (dateRange === "all") return { pStart: null, pEnd: null };
    if (dateRange === "24h") {
      return { pStart: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(), pEnd: null };
    }
    if (dateRange === "7d") {
      return { pStart: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(), pEnd: null };
    }
    if (dateRange === "30d") {
      return { pStart: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(), pEnd: null };
    }
    if (dateRange === "year") {
      return { pStart: new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0).toISOString(), pEnd: null };
    }
  }

  if (filterMode === "daily") {
    let pStart: string | null = null;
    let pEnd: string | null = null;
    if (startDate) {
      const start = new Date(`${startDate}T00:00:00`);
      if (!isNaN(start.getTime())) pStart = start.toISOString();
    }
    if (endDate) {
      const end = new Date(`${endDate}T23:59:59.999`);
      if (!isNaN(end.getTime())) pEnd = end.toISOString();
    }
    return { pStart, pEnd };
  }

  if (filterMode === "monthly" && selectedMonth) {
    const [yearStr, monthStr] = selectedMonth.split("-");
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    if (!isNaN(year) && !isNaN(month)) {
      const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
      const end = new Date(year, month, 0, 23, 59, 59, 999);
      return { pStart: start.toISOString(), pEnd: end.toISOString() };
    }
  }

  if (filterMode === "yearly" && selectedYear) {
    const year = parseInt(selectedYear, 10);
    if (!isNaN(year)) {
      const start = new Date(year, 0, 1, 0, 0, 0, 0);
      const end = new Date(year, 11, 31, 23, 59, 59, 999);
      return { pStart: start.toISOString(), pEnd: end.toISOString() };
    }
  }

  return { pStart: null, pEnd: null };
}

function aggregateClientEvents(events: AnalyticsEventRow[], excludeMyVisits: boolean): AnalyticsSummary {
  const filteredEvents = excludeMyVisits
    ? events.filter((e) => e.event_data?.is_admin !== true)
    : events;

  const uniqueSessions = new Set(filteredEvents.map((e) => e.session_id).filter(Boolean)).size;
  const tabVisits: Record<string, number> = {};
  const teamVisits: Record<string, number> = {};
  const raceClasificacionVisits: Record<string, number> = {};
  const raceStartlistVisits: Record<string, number> = {};
  const exportsByChart: Record<string, { image_copy: number; text_copy: number; image_download: number; total: number }> = {};

  filteredEvents.forEach((e) => {
    if (e.event_name === "page_view" && e.event_data?.page === "app_navigation") {
      if (e.event_data?.publicTab) {
        const tab = String(e.event_data.publicTab);
        tabVisits[tab] = (tabVisits[tab] || 0) + 1;
      }
      if (e.event_data?.selectedTeam) {
        const team = String(e.event_data.selectedTeam);
        teamVisits[team] = (teamVisits[team] || 0) + 1;
      }
      if (e.event_data?.selectedRace) {
        const race = String(e.event_data.selectedRace);
        if (e.event_data.publicTab === "resultados" || e.event_data.publicTab === "race") {
          raceClasificacionVisits[race] = (raceClasificacionVisits[race] || 0) + 1;
        } else if (e.event_data.publicTab === "startlist") {
          raceStartlistVisits[race] = (raceStartlistVisits[race] || 0) + 1;
        }
      }
    } else if (e.event_name === "export" && e.event_data?.item) {
      const item = String(e.event_data.item);
      const type = String(e.event_data.type || "");
      if (!exportsByChart[item]) {
        exportsByChart[item] = { image_copy: 0, text_copy: 0, image_download: 0, total: 0 };
      }
      if (type === "image_copy") exportsByChart[item].image_copy += 1;
      else if (type === "text_copy") exportsByChart[item].text_copy += 1;
      else if (type === "image_download") exportsByChart[item].image_download += 1;
      exportsByChart[item].total += 1;
    }
  });

  return {
    uniqueSessions,
    totalEvents: filteredEvents.length,
    tabData: Object.entries(tabVisits)
      .map(([tab, vistas]) => ({ name: mapTabDisplayName(tab), vistas }))
      .sort((a, b) => b.vistas - a.vistas),
    teamData: Object.entries(teamVisits)
      .map(([name, vistas]) => ({ name, vistas }))
      .sort((a, b) => b.vistas - a.vistas)
      .slice(0, 10),
    raceClasificacionData: Object.entries(raceClasificacionVisits)
      .map(([name, vistas]) => ({ name, vistas }))
      .sort((a, b) => b.vistas - a.vistas)
      .slice(0, 10),
    raceStartlistData: Object.entries(raceStartlistVisits)
      .map(([name, vistas]) => ({ name, vistas }))
      .sort((a, b) => b.vistas - a.vistas)
      .slice(0, 10),
    exportsData: Object.entries(exportsByChart)
      .map(([name, counts]) => ({ name, ...counts }))
      .sort((a, b) => b.total - a.total),
  };
}

export function useAdminAnalytics() {
  const [summary, setSummary] = useState<AnalyticsSummary>(EMPTY_SUMMARY);
  const [isServerAggregated, setIsServerAggregated] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [excludeMyVisits, setExcludeMyVisits] = useState(
    localStorage.getItem("admin_analytics_exclude") === "true"
  );

  const [filterMode, setFilterMode] = useState<"quick" | "daily" | "monthly" | "yearly">("quick");
  const [dateRange, setDateRange] = useState<"24h" | "7d" | "30d" | "year" | "all">("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());

  const toggleExcludeMyVisits = () => {
    const newVal = !excludeMyVisits;
    setExcludeMyVisits(newVal);
    localStorage.setItem("admin_analytics_exclude", String(newVal));
  };

  const bounds = useMemo(
    () => buildDateBounds(filterMode, dateRange, startDate, endDate, selectedMonth, selectedYear),
    [filterMode, dateRange, startDate, endDate, selectedMonth, selectedYear]
  );

  useEffect(() => {
    let cancelled = false;

    const fetchAnalytics = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // 1. Prefer server-side PostgreSQL RPC aggregation (no 1,000-row cap)
        const { data: rpcData, error: rpcError } = await supabase.rpc("get_analytics_summary", {
          p_start: bounds.pStart,
          p_end: bounds.pEnd,
          p_exclude_admin: excludeMyVisits,
        });

        if (!rpcError && rpcData && !cancelled) {
          const payload = rpcData as ServerAnalyticsPayload;
          setSummary({
            uniqueSessions: Number(payload.uniqueSessions || 0),
            totalEvents: Number(payload.totalEvents || 0),
            tabData: (payload.tabVisits || [])
              .map((row) => ({ name: mapTabDisplayName(row.tab), vistas: Number(row.vistas || 0) }))
              .sort((a, b) => b.vistas - a.vistas),
            teamData: (payload.teamVisits || []).map((row) => ({ name: row.name, vistas: Number(row.vistas || 0) })),
            raceClasificacionData: (payload.raceClasificacionVisits || []).map((row) => ({ name: row.name, vistas: Number(row.vistas || 0) })),
            raceStartlistData: (payload.raceStartlistVisits || []).map((row) => ({ name: row.name, vistas: Number(row.vistas || 0) })),
            exportsData: (payload.exports || []).map((row) => ({
              name: row.name,
              image_copy: Number(row.image_copy || 0),
              text_copy: Number(row.text_copy || 0),
              image_download: Number(row.image_download || 0),
              total: Number(row.total || 0),
            })),
          });
          setIsServerAggregated(true);
          return;
        }

        // 2. Fallback to date-filtered query if the RPC hasn't been deployed to Supabase yet
        const isMissingRpc =
          rpcError?.code === "PGRST202" ||
          rpcError?.code === "42883" ||
          rpcError?.message?.includes("get_analytics_summary");

        if (rpcError && !isMissingRpc) {
          throw rpcError;
        }

        let query = supabase
          .from("analytics_events")
          .select("event_name, event_data, session_id, created_at")
          .order("created_at", { ascending: false })
          .limit(10000);

        if (bounds.pStart) query = query.gte("created_at", bounds.pStart);
        if (bounds.pEnd) query = query.lte("created_at", bounds.pEnd);

        const { data, error: queryError } = await query;
        if (queryError) throw queryError;

        if (!cancelled) {
          setSummary(aggregateClientEvents((data as AnalyticsEventRow[]) || [], excludeMyVisits));
          setIsServerAggregated(false);
        }
      } catch (err: any) {
        if (cancelled) return;
        if (err?.code === "42P01" || err?.message?.includes("Could not find the table")) {
          setError("setup_required");
        } else {
          setError(err?.message || "Error al cargar analíticas");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void fetchAnalytics();
    return () => {
      cancelled = true;
    };
  }, [bounds.pStart, bounds.pEnd, excludeMyVisits]);

  return {
    summary,
    isServerAggregated,
    isLoading,
    error,
    excludeMyVisits,
    toggleExcludeMyVisits,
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
  };
}
