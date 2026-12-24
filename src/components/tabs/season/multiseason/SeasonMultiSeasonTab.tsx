import React, { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
} from "recharts";
import {
  RefreshCw,
  Search,
  ChevronUp,
  ChevronDown,
  ChevronsUp,
  ChevronsDown,
  Minus,
  Info,
  Check,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "../../../../lib/utils";
import { formatNumberSpanish, normalizeStr } from "../../../../lib/data-processing";
import { useTheme } from "../../../../lib/theme/ThemeContext";
import {
  useIsMyTeam,
  useMyTeamStore,
  MY_TEAM_ROW_CLASS,
} from "../../../../lib/stores/useMyTeamStore";
import { useTableSort, compareNumbers, compareStrings } from "../../../../hooks/useTableSort";
import { ReportCard } from "../../../ui/ReportCard";
import { MetricKpiCard } from "../../../ui/MetricKpiCard";
import { EmptyState } from "../../../ui/EmptyState";
import { SortableHeader } from "../../../ui/SortableHeader";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";
import { MetricExplanationBox } from "../../draft/strategy/MetricExplanationBox";
import { MetricInfoHint } from "../../draft/strategy/MetricInfoHint";
import {
  PixelTimeline,
  PixelTeamUsers,
  PixelBike,
  PixelCalendar,
  PixelBarChart,
  PixelTrophy,
  PixelMedal,
  PixelStar,
  PixelFire,
} from "../../../ui/PixelArtIcons";
import { MultiSeasonHowItWorksCard } from "./MultiSeasonHowItWorksCard";
import {
  useMultiSeasonBundles,
  buildEntityCatalog,
  computeMultiSeasonAnalysis,
  formatDoySpanish,
  monthDayToDoy,
  MONTH_START_DOY,
  MONTH_LABELS_SHORT,
  MULTI_SEASON_CATEGORY_OPTIONS,
  SEASON_CHART_COLORS,
  type MultiSeasonCategoryFilter,
} from "./useMultiSeasonData";

type InterSeasonSortKey =
  | "primaryRank"
  | "rankDiff"
  | "label"
  | "primaryPts"
  | "basePts"
  | "deltaPts"
  | "deltaPct"
  | "primaryWins";

const INTER_SEASON_ASC_KEYS: readonly InterSeasonSortKey[] = [
  "primaryRank",
  "label",
];

const CUTOFF_PRESETS: Array<{ id: string; label: string; doy: number }> = [
  { id: "spring", label: "Fin Primavera (30 Abr)", doy: monthDayToDoy(4, 30) },
  { id: "giro", label: "Post-Giro (31 May)", doy: monthDayToDoy(5, 31) },
  { id: "tour", label: "Post-Tour (31 Jul)", doy: monthDayToDoy(7, 31) },
  { id: "vuelta", label: "Post-Vuelta (15 Sep)", doy: monthDayToDoy(9, 15) },
  { id: "full", label: "Año completo (31 Dic)", doy: 366 },
];

export const SeasonMultiSeasonTab: React.FC = () => {
  const { isDark } = useTheme();
  const isMyTeamFn = useIsMyTeam();
  const favoriteTeamName = useMyTeamStore((s) => s.favoriteTeamName);

  const { bundles, loadingOthers, refreshSeasons } = useMultiSeasonBundles();

  const bundlesWithData = useMemo(
    () => bundles.filter((b) => b.hasData),
    [bundles]
  );

  const [entityMode, setEntityMode] = useState<"team" | "cyclist">("team");
  const [selectedSeasonIds, setSelectedSeasonIds] = useState<string[]>([]);
  const [selectedEntityKey, setSelectedEntityKey] = useState<string>("");
  const [cyclistSearch, setCyclistSearch] = useState<string>("");
  const [categoryFilter, setCategoryFilter] =
    useState<MultiSeasonCategoryFilter>("all");
  const [customCutoffDoy, setCustomCutoffDoy] = useState<number | null>(null);
  const [clipChartToCutoff, setClipChartToCutoff] = useState(false);
  const [showLeagueAverage, setShowLeagueAverage] = useState(true);
  const [isCopyingCurveText, setIsCopyingCurveText] = useState(false);
  const [isCopyingRankingText, setIsCopyingRankingText] = useState(false);

  const tableSort = useTableSort<InterSeasonSortKey>(
    "primaryPts",
    "desc",
    INTER_SEASON_ASC_KEYS
  );

  // Sync default selected seasons whenever available data bundles change
  useEffect(() => {
    if (bundlesWithData.length === 0) return;
    setSelectedSeasonIds((prev) => {
      const validPrev = prev.filter((id) =>
        bundlesWithData.some((b) => b.seasonId === id)
      );
      if (validPrev.length >= 2) return validPrev;
      // Default to the most recent seasons with data (up to 3)
      return bundlesWithData.slice(0, 3).map((b) => b.seasonId);
    });
  }, [bundlesWithData]);

  // Anchor default cutoff strictly to the earliest "last uploaded race date" among the active seasons
  // (never today's clock date, avoiding race/date mismatches when updates arrive 4-5 days later).
  const autoCutoffAnchor = useMemo(() => {
    const activeSelected = bundlesWithData.filter(
      (b) => selectedSeasonIds.includes(b.seasonId) && b.maxDayOfYear > 0
    );
    const pool =
      activeSelected.length > 0
        ? activeSelected
        : bundlesWithData.filter((b) => b.maxDayOfYear > 0);
    if (pool.length === 0) {
      return { doy: 366, seasonId: null as string | null, raceName: null as string | null };
    }
    let anchor = pool[0];
    for (let i = 1; i < pool.length; i++) {
      if (pool[i].maxDayOfYear < anchor.maxDayOfYear) {
        anchor = pool[i];
      }
    }
    return {
      doy: anchor.maxDayOfYear,
      seasonId: anchor.seasonId,
      raceName: anchor.maxRaceName,
    };
  }, [bundlesWithData, selectedSeasonIds]);

  const autoCutoffDoy = autoCutoffAnchor.doy;
  const cutoffDoy = customCutoffDoy ?? autoCutoffDoy;
  const isUsingAutoCutoff = customCutoffDoy === null || cutoffDoy === autoCutoffDoy;

  // Build entity catalog across currently loaded seasons
  const entityCatalog = useMemo(
    () => buildEntityCatalog(bundlesWithData, entityMode),
    [bundlesWithData, entityMode]
  );

  // Default selected entity: Favorite team (in team mode) or #1 overall
  useEffect(() => {
    if (entityCatalog.length === 0) {
      setSelectedEntityKey("");
      return;
    }
    const exists = entityCatalog.some((e) => e.key === selectedEntityKey);
    if (exists) return;

    if (entityMode === "team" && favoriteTeamName) {
      const fav = entityCatalog.find((e) =>
        isMyTeamFn(e.label, e.secondaryLabel, ...e.aliases)
      );
      if (fav) {
        setSelectedEntityKey(fav.key);
        return;
      }
    }
    setSelectedEntityKey(entityCatalog[0].key);
  }, [entityCatalog, selectedEntityKey, entityMode, favoriteTeamName, isMyTeamFn]);

  const filteredEntityOptions = useMemo(() => {
    if (entityMode === "team" || !cyclistSearch.trim()) {
      return entityCatalog.slice(0, 120);
    }
    const q = normalizeStr(cyclistSearch);
    return entityCatalog
      .filter(
        (e) =>
          normalizeStr(e.label).includes(q) ||
          normalizeStr(e.secondaryLabel || "").includes(q)
      )
      .slice(0, 80);
  }, [entityCatalog, entityMode, cyclistSearch]);

  const selectedEntity = useMemo(
    () => entityCatalog.find((e) => e.key === selectedEntityKey) || null,
    [entityCatalog, selectedEntityKey]
  );

  const analysis = useMemo(
    () =>
      computeMultiSeasonAnalysis({
        bundles: bundlesWithData,
        selectedSeasonIds,
        entityMode,
        entityOption: selectedEntity,
        cutoffDoy,
        categoryFilter,
        clipChartToCutoff,
        showLeagueAverage,
      }),
    [
      bundlesWithData,
      selectedSeasonIds,
      entityMode,
      selectedEntity,
      cutoffDoy,
      categoryFilter,
      clipChartToCutoff,
      showLeagueAverage,
    ]
  );

  const activeSelectedBundles = useMemo(
    () => bundlesWithData.filter((b) => selectedSeasonIds.includes(b.seasonId)),
    [bundlesWithData, selectedSeasonIds]
  );

  const primaryMetric = analysis.seasonMetrics[0] || null;
  const baseMetric =
    analysis.seasonMetrics.length >= 2 ? analysis.seasonMetrics[1] : null;
  const hasMultiSeasonData = activeSelectedBundles.length >= 2;

  // Best month for primary season up to cutoff
  const bestMonthPrimary = useMemo(() => {
    if (!primaryMetric || analysis.monthlyData.length === 0) return null;
    const key = `s_${primaryMetric.seasonId}`;
    let bestName = "";
    let bestPts = 0;
    analysis.monthlyData.forEach((row) => {
      const val = Number(row[key]) || 0;
      if (val > bestPts) {
        bestPts = val;
        bestName = String(row.monthFull || row.month);
      }
    });
    return bestPts > 0 ? { month: bestName, pts: bestPts } : null;
  }, [primaryMetric, analysis.monthlyData]);

  // Sorted league-wide inter-season rows
  const sortedInterSeasonRows = useMemo(() => {
    const dir = tableSort.sortDir === "asc" ? 1 : -1;
    return [...analysis.interSeasonRows].sort((a, b) => {
      let cmp = 0;
      switch (tableSort.sortKey) {
        case "primaryRank":
          cmp = compareNumbers(a.primaryRank ?? 9999, b.primaryRank ?? 9999);
          break;
        case "rankDiff":
          cmp = compareNumbers(a.rankDiff ?? -9999, b.rankDiff ?? -9999);
          break;
        case "label":
          cmp = compareStrings(a.label, b.label);
          break;
        case "primaryPts":
          cmp = compareNumbers(a.primaryPts, b.primaryPts);
          break;
        case "basePts":
          cmp = compareNumbers(a.basePts ?? -1, b.basePts ?? -1);
          break;
        case "deltaPts":
          cmp = compareNumbers(a.deltaPts ?? -999999, b.deltaPts ?? -999999);
          break;
        case "deltaPct":
          cmp = compareNumbers(a.deltaPct ?? -999999, b.deltaPct ?? -999999);
          break;
        case "primaryWins":
          cmp = compareNumbers(a.primaryWins, b.primaryWins);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(b.primaryPts, a.primaryPts);
    });
  }, [analysis.interSeasonRows, tableSort.sortKey, tableSort.sortDir]);

  const toggleSeasonSelection = (seasonId: string) => {
    setSelectedSeasonIds((prev) => {
      if (prev.includes(seasonId)) {
        if (prev.length === 1) return prev; // keep at least 1 selected
        return prev.filter((id) => id !== seasonId);
      }
      return [...prev, seasonId];
    });
  };

  const handleSelectMyTeam = () => {
    if (!favoriteTeamName) return;
    setEntityMode("team");
    const fav = buildEntityCatalog(bundlesWithData, "team").find((e) =>
      isMyTeamFn(e.label, e.secondaryLabel, ...e.aliases)
    );
    if (fav) {
      setSelectedEntityKey(fav.key);
      toast.success(`Mostrando evolución de ${fav.label}`);
    }
  };

  const handleCopyCurveSummary = async () => {
    if (!selectedEntity || analysis.seasonMetrics.length === 0) return;
    try {
      setIsCopyingCurveText(true);
      const catLabel =
        MULTI_SEASON_CATEGORY_OPTIONS.find((c) => c.id === categoryFilter)
          ?.label || "Todas";
      const lines = analysis.seasonMetrics.map((m) => {
        const delta =
          m.deltaPtsVsBase !== null
            ? ` (${m.deltaPtsVsBase >= 0 ? "+" : ""}${formatNumberSpanish(
                m.deltaPtsVsBase
              )} pts${
                m.deltaPctVsBase !== null
                  ? ` / ${m.deltaPctVsBase >= 0 ? "+" : ""}${m.deltaPctVsBase.toFixed(1)}%`
                  : ""
              })`
            : "";
        const rankStr =
          m.rankAtCutoff !== null ? ` · Pos #${m.rankAtCutoff}` : "";
        return `• ${m.seasonId}: ${formatNumberSpanish(m.ptsAtCutoff)} pts al ${formatDoySpanish(
          cutoffDoy
        )}${delta}${rankStr} · Total año: ${formatNumberSpanish(m.ptsFullSeason)} pts`;
      });

      const text = [
        `📈 COMPARADOR MULTI-TEMPORADA — ${selectedEntity.label}`,
        `Corte: ${formatDoySpanish(cutoffDoy)} · Categoría: ${catLabel}`,
        "",
        ...lines,
      ].join("\n");

      await navigator.clipboard.writeText(text);
      toast.success("Resumen multi-temporada copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el resumen");
    } finally {
      setTimeout(() => setIsCopyingCurveText(false), 1200);
    }
  };

  const handleCopyRankingText = async () => {
    if (!sortedInterSeasonRows.length) return;
    try {
      setIsCopyingRankingText(true);
      const header = hasMultiSeasonData
        ? `📊 COMPARATIVA INTERANUAL AL ${formatDoySpanish(cutoffDoy).toUpperCase()} (${analysis.primarySeasonId} vs ${analysis.baseSeasonId})`
        : `📊 RANKING AL ${formatDoySpanish(cutoffDoy).toUpperCase()} (${analysis.primarySeasonId})`;
      const lines = sortedInterSeasonRows.slice(0, 20).map((r, i) => {
        if (hasMultiSeasonData && r.basePts !== null && r.deltaPts !== null) {
          return `${i + 1}. ${r.label}: ${formatNumberSpanish(r.primaryPts)} pts vs ${formatNumberSpanish(
            r.basePts
          )} pts (${r.deltaPts >= 0 ? "+" : ""}${formatNumberSpanish(r.deltaPts)})`;
        }
        return `${i + 1}. ${r.label}: ${formatNumberSpanish(r.primaryPts)} pts`;
      });
      await navigator.clipboard.writeText([header, "", ...lines].join("\n"));
      toast.success("Tabla interanual copiada al portapapeles");
    } catch {
      toast.error("No se pudo copiar la tabla");
    } finally {
      setTimeout(() => setIsCopyingRankingText(false), 1200);
    }
  };

  const axisTickColor = isDark ? "#94a3b8" : "#64748b";
  const gridStroke = isDark ? "#2a303d" : "#e2e8f0";
  const tooltipBg = isDark ? "#15181e" : "#ffffff";
  const tooltipBorder = isDark ? "#2f3644" : "#e2e8f0";

  // Custom tooltip for the cumulative curve chart
  const renderCurveTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const point = payload[0]?.payload;
    if (!point) return null;

    const primaryKey = primaryMetric ? `s_${primaryMetric.seasonId}` : null;
    const baseKey = baseMetric ? `s_${baseMetric.seasonId}` : null;
    const pVal =
      primaryKey && typeof point[primaryKey] === "number"
        ? point[primaryKey]
        : null;
    const bVal =
      baseKey && typeof point[baseKey] === "number" ? point[baseKey] : null;
    const diff = pVal !== null && bVal !== null ? pVal - bVal : null;

    return (
      <div
        className="rounded-xl border shadow-xl px-3.5 py-2.5 text-xs min-w-[205px]"
        style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
      >
        <div className="font-extrabold text-slate-900 dark:text-slate-100 pb-1.5 mb-1.5 border-b border-slate-100 dark:border-[#262c38] flex items-center justify-between gap-3">
          <span>{point.dateLabel}</span>
          <span className="text-[10px] font-mono uppercase text-slate-400">
            Acumulado
          </span>
        </div>
        <div className="space-y-1">
          {payload.map((entry: any) => {
            if (entry.value === null || entry.value === undefined) return null;
            return (
              <div
                key={entry.dataKey}
                className="flex items-center justify-between gap-4"
              >
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: entry.color }}
                  />
                  {entry.name}
                </span>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                  {formatNumberSpanish(Number(entry.value))} pts
                </span>
              </div>
            );
          })}
        </div>
        {diff !== null && primaryMetric && baseMetric && (
          <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-[#262c38] flex items-center justify-between gap-2 font-mono tabular-nums">
            <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400">
              Δ {primaryMetric.seasonId} vs {baseMetric.seasonId}
            </span>
            <span
              className={cn(
                "font-bold text-xs",
                diff > 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : diff < 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-slate-500"
              )}
            >
              {diff > 0 ? "+" : ""}
              {formatNumberSpanish(diff)} pts
            </span>
          </div>
        )}
      </div>
    );
  };

  // Delta vs league average fallback when only 1 season has data
  const deltaVsLeagueAvg =
    !hasMultiSeasonData &&
    primaryMetric &&
    entityMode === "team" &&
    analysis.leagueAvgAtCutoff !== null
      ? primaryMetric.ptsAtCutoff - analysis.leagueAvgAtCutoff
      : null;

  const deltaPctVsLeagueAvg =
    deltaVsLeagueAvg !== null &&
    analysis.leagueAvgAtCutoff &&
    analysis.leagueAvgAtCutoff > 0
      ? (deltaVsLeagueAvg / analysis.leagueAvgAtCutoff) * 100
      : null;

  return (
    <div className="space-y-6">
      {/* 1. Always-clear On-Web Explanation Card */}
      <MultiSeasonHowItWorksCard />

      {/* 2. Season Availability & Control Deck */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] p-4 sm:p-5 shadow-2xs space-y-5">
        {/* Top Row: Loaded Seasons Status + Toggle Chips */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#262c38]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <PixelCalendar className="w-4 h-4 shrink-0" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Temporadas disponibles para comparar
              </span>
              <MetricInfoHint
                description="Activa o desactiva las temporadas que quieres superponer en las gráficas. Las temporadas sin resultados cargados todavía aparecen atenuadas hasta que el administrador suba sus primeros resultados."
                align="left"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {bundles.map((b) => {
                const isSelected = selectedSeasonIds.includes(b.seasonId);
                const activeIdx = activeSelectedBundles.findIndex(
                  (ab) => ab.seasonId === b.seasonId
                );
                const chipColor =
                  activeIdx >= 0
                    ? SEASON_CHART_COLORS[activeIdx % SEASON_CHART_COLORS.length]
                    : undefined;

                return (
                  <button
                    key={b.seasonId}
                    type="button"
                    disabled={!b.hasData}
                    onClick={() => toggleSeasonSelection(b.seasonId)}
                    className={cn(
                      "inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all",
                      !b.hasData
                        ? "border-dashed border-slate-200 dark:border-[#2f3644] bg-slate-50/70 dark:bg-[#15181e]/60 text-slate-400 dark:text-slate-500 cursor-not-allowed"
                        : isSelected
                        ? "border-slate-300 dark:border-amber-400/40 bg-slate-900 dark:bg-[#242934] text-white dark:text-slate-100 shadow-2xs cursor-pointer"
                        : "border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] text-slate-600 dark:text-slate-300 hover:border-amber-300 dark:hover:border-amber-400/40 cursor-pointer"
                    )}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: !b.hasData
                          ? "#94a3b8"
                          : isSelected && chipColor
                          ? chipColor
                          : "#cbd5e1",
                      }}
                    />
                    <span>{b.seasonId}</span>
                    <span
                      className={cn(
                        "font-mono font-normal text-[11px]",
                        isSelected && b.hasData
                          ? "text-slate-300 dark:text-slate-400"
                          : "text-slate-400 dark:text-slate-500"
                      )}
                    >
                      {b.hasData
                        ? `${b.raceCount} carr. · hasta ${b.maxDateLabel}`
                        : b.maxDateLabel}
                    </span>
                    {isSelected && b.hasData && (
                      <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={refreshSeasons}
            disabled={loadingOthers}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#242934] hover:bg-slate-100 dark:hover:bg-[#2e3442] text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0 self-start lg:self-center disabled:opacity-60"
          >
            <RefreshCw
              className={cn("w-3.5 h-3.5", loadingOthers && "animate-spin")}
            />
            <span>
              {loadingOthers ? "Comprobando temporadas..." : "Actualizar temporadas"}
            </span>
          </button>
        </div>

        {/* Helpful Info Banner when only 1 season has results so far */}
        {bundlesWithData.length === 1 && !loadingOthers && (
          <div className="rounded-xl border border-sky-200/90 dark:border-sky-500/30 bg-sky-50/75 dark:bg-sky-500/10 px-4 py-3 flex items-start gap-3 text-xs text-sky-950 dark:text-sky-100">
            <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5 leading-relaxed">
              <p className="font-bold">
                Actualmente solo la temporada {bundlesWithData[0].seasonId} tiene resultados cargados.
              </p>
              <p className="text-sky-900/85 dark:text-sky-200/85">
                Ya puedes explorar la curva acumulada por calendario de cualquier mánager o
                ciclista y compararla frente a la{" "}
                <strong>Media de la Liga</strong> a cualquier fecha del año. En cuanto se
                suban los primeros resultados de{" "}
                <strong>
                  {bundles.find((b) => !b.hasData)?.seasonId || "otra temporada"}
                </strong>
                , su curva aparecerá superpuesta automáticamente sobre las mismas fechas{" "}
                <code className="font-mono text-[11px] bg-sky-100 dark:bg-sky-500/20 px-1 rounded">
                  DD/MM
                </code>
                .
              </p>
            </div>
          </div>
        )}

        {/* Controls Grid: Mode, Entity, Category */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          {/* Entity Mode Toggle */}
          <div className="md:col-span-3 space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Comparar por
            </label>
            <div className="grid grid-cols-2 bg-slate-100 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => {
                  setEntityMode("team");
                  setCyclistSearch("");
                }}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  entityMode === "team"
                    ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                <PixelTeamUsers className="w-4 h-4 shrink-0" />
                <span>Mánager</span>
              </button>
              <button
                type="button"
                onClick={() => setEntityMode("cyclist")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  entityMode === "cyclist"
                    ? "bg-white dark:bg-[#1a1d24] text-slate-950 dark:text-amber-300 shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                <PixelBike className="w-4 h-4 shrink-0" />
                <span>Ciclista</span>
              </button>
            </div>
          </div>

          {/* Entity Picker */}
          <div className="md:col-span-5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="multiseason-entity-select"
                className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                {entityMode === "team" ? "Equipo / Mánager" : "Ciclista"}
              </label>
              {favoriteTeamName && entityMode === "team" && (
                <button
                  type="button"
                  onClick={handleSelectMyTeam}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                >
                  <PixelStar className="w-3 h-3" />
                  <span>Ir a Mi Equipo</span>
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              {entityMode === "cyclist" && (
                <div className="relative sm:w-44 shrink-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={cyclistSearch}
                    onChange={(e) => setCyclistSearch(e.target.value)}
                    placeholder="Filtrar ciclista..."
                    className="w-full h-10 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#15181e] text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                  />
                </div>
              )}

              <select
                id="multiseason-entity-select"
                value={selectedEntityKey}
                onChange={(e) => setSelectedEntityKey(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#15181e] text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/40 cursor-pointer min-w-0"
              >
                {filteredEntityOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                    {opt.secondaryLabel ? ` (${opt.secondaryLabel})` : ""} —{" "}
                    {formatNumberSpanish(Math.round(opt.totalPointsAllSeasons))} pts
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Filter */}
          <div className="md:col-span-4 space-y-1.5">
            <label
              htmlFor="multiseason-category-select"
              className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block"
            >
              Filtro de categoría de carrera
            </label>
            <select
              id="multiseason-category-select"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as MultiSeasonCategoryFilter)
              }
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#15181e] text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/40 cursor-pointer"
            >
              {MULTI_SEASON_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cutoff Date Interactive Slider */}
        <div className="pt-4 border-t border-slate-100 dark:border-[#262c38] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Fecha de corte del calendario:
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCustomCutoffDoy(Math.max(1, cutoffDoy - 1))}
                  disabled={cutoffDoy <= 1}
                  title="Retroceder 1 día"
                  className="px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#242934] hover:bg-slate-100 dark:hover:bg-[#2e3442] text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
                >
                  −1d
                </button>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-400/20 border border-amber-300/80 dark:border-amber-400/35 text-xs font-black font-mono text-amber-900 dark:text-amber-300">
                  {formatDoySpanish(cutoffDoy)}
                </span>
                <button
                  type="button"
                  onClick={() => setCustomCutoffDoy(Math.min(366, cutoffDoy + 1))}
                  disabled={cutoffDoy >= 366}
                  title="Avanzar 1 día"
                  className="px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-[#343b4a] bg-slate-50 dark:bg-[#242934] hover:bg-slate-100 dark:hover:bg-[#2e3442] text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
                >
                  +1d
                </button>
              </div>
              {isUsingAutoCutoff && autoCutoffAnchor.raceName && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/90 dark:border-emerald-500/30 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  Última carrera cargada: {autoCutoffAnchor.raceName}
                </span>
              )}
              <MetricInfoHint
                description="Por defecto se ajusta automáticamente a la última fecha con resultados cargados (nunca a la fecha de hoy del reloj), evitando desfases si tardas varios días en actualizar carreras recientes. Usa −1d/+1d o el deslizador para ajustar al día exacto."
                align="left"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              {entityMode === "team" && (
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showLeagueAverage}
                    onChange={(e) => setShowLeagueAverage(e.target.checked)}
                    className="rounded border-slate-300 text-amber-500 focus:ring-amber-400 cursor-pointer"
                  />
                  <span>Mostrar Media de la Liga</span>
                </label>
              )}
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={clipChartToCutoff}
                  onChange={(e) => setClipChartToCutoff(e.target.checked)}
                  className="rounded border-slate-300 text-amber-500 focus:ring-amber-400 cursor-pointer"
                />
                <span>Recortar gráfica al corte</span>
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <input
              type="range"
              min={1}
              max={366}
              step={1}
              value={cutoffDoy}
              aria-label="Seleccionar fecha de corte del calendario"
              onChange={(e) => {
                const next = Number(e.target.value);
                setCustomCutoffDoy(next === autoCutoffDoy ? null : next);
              }}
              className="w-full accent-amber-500 cursor-pointer h-2 rounded-lg"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400 dark:text-slate-500 px-0.5 select-none">
              {MONTH_LABELS_SHORT.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
          </div>

          {/* Per-season race count transparency strip up to cutoff */}
          {analysis.seasonMetrics.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Carreras incluidas hasta el {formatDoySpanish(cutoffDoy)}:
              </span>
              {analysis.seasonMetrics.map((m) => (
                <span
                  key={m.seasonId}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[#242934] border border-slate-200/80 dark:border-[#343b4a] font-mono tabular-nums text-slate-700 dark:text-slate-200"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: m.color }}
                  />
                  <strong>{m.seasonId}:</strong> {m.seasonRacesAtCutoff} carr.
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCustomCutoffDoy(null)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer",
                isUsingAutoCutoff
                  ? "bg-amber-500 text-white border-amber-500"
                  : "bg-slate-50 dark:bg-[#242934] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#343b4a] hover:border-amber-400"
              )}
            >
              Última fecha disputada ({formatDoySpanish(autoCutoffDoy)})
            </button>
            {CUTOFF_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  setCustomCutoffDoy(
                    preset.doy === autoCutoffDoy ? null : preset.doy
                  )
                }
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer",
                  !isUsingAutoCutoff && cutoffDoy === preset.doy
                    ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 border-slate-900 dark:border-amber-400 font-bold"
                    : "bg-slate-50 dark:bg-[#242934] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#343b4a] hover:border-slate-400"
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty Fallback if literally 0 seasons have data */}
      {bundlesWithData.length === 0 || !primaryMetric ? (
        <EmptyState
          icon={PixelTimeline}
          title="Sin datos temporales suficientes"
          description="Cuando existan carreras con fechas y resultados cargados podrás comparar la evolución acumulada entre temporadas."
        />
      ) : (
        <>
          {/* 3. KPI Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricKpiCard
              variant="amber"
              icon={<PixelTrophy variant="gold" className="w-5 h-5" />}
              title={
                <span className="inline-flex items-center gap-1">
                  <span>
                    Puntos {primaryMetric.seasonId} (al {formatDoySpanish(cutoffDoy)})
                  </span>
                  <MetricInfoHint description="Puntos acumulados hasta la fecha de corte seleccionada en la temporada principal, respetando el filtro de categoría activo." />
                </span>
              }
              value={formatNumberSpanish(primaryMetric.ptsAtCutoff)}
              unit="pts"
              badge={
                primaryMetric.ptsFullSeason > primaryMetric.ptsAtCutoff
                  ? `Total: ${formatNumberSpanish(primaryMetric.ptsFullSeason)}`
                  : undefined
              }
              subtitle={`${primaryMetric.racesScoredAtCutoff} carreras puntuando · ${primaryMetric.winsAtCutoff} victorias`}
            />

            {hasMultiSeasonData && baseMetric ? (
              <MetricKpiCard
                variant={
                  (primaryMetric.deltaPtsVsBase ?? 0) >= 0 ? "emerald" : "rose"
                }
                icon={<PixelTimeline className="w-5 h-5" />}
                title={
                  <span className="inline-flex items-center gap-1">
                    <span>
                      Ritmo vs {baseMetric.seasonId} ({formatDoySpanish(cutoffDoy)})
                    </span>
                    <MetricInfoHint description="Diferencia exacta de puntos acumulados entre la temporada principal y la temporada de referencia a la misma fecha del calendario." />
                  </span>
                }
                value={`${
                  (primaryMetric.deltaPtsVsBase ?? 0) >= 0 ? "+" : ""
                }${formatNumberSpanish(primaryMetric.deltaPtsVsBase ?? 0)}`}
                unit="pts"
                trend={
                  primaryMetric.deltaPctVsBase !== null
                    ? {
                        value: `${
                          primaryMetric.deltaPctVsBase >= 0 ? "+" : ""
                        }${primaryMetric.deltaPctVsBase.toFixed(1)}%`,
                        isPositive: primaryMetric.deltaPctVsBase > 0,
                        isNeutral: Math.abs(primaryMetric.deltaPctVsBase) < 0.05,
                      }
                    : undefined
                }
                subtitle={`En ${baseMetric.seasonId} llevaba ${formatNumberSpanish(
                  baseMetric.ptsAtCutoff
                )} pts a esta fecha`}
              />
            ) : (
              <MetricKpiCard
                variant={
                  deltaVsLeagueAvg !== null
                    ? deltaVsLeagueAvg >= 0
                      ? "emerald"
                      : "rose"
                    : "blue"
                }
                icon={<PixelBarChart className="w-5 h-5" />}
                title={
                  <span className="inline-flex items-center gap-1">
                    <span>
                      {entityMode === "team"
                        ? "Vs Media de la Liga"
                        : "Puntos por Carrera"}
                    </span>
                    <MetricInfoHint
                      description={
                        entityMode === "team"
                          ? "Al existir solo una temporada con resultados por ahora, compara tus puntos al corte frente a la media de todos los equipos de la liga en esa misma fecha."
                          : "Media de puntos conseguidos por cada carrera puntuada hasta la fecha de corte."
                      }
                    />
                  </span>
                }
                value={
                  deltaVsLeagueAvg !== null
                    ? `${deltaVsLeagueAvg >= 0 ? "+" : ""}${formatNumberSpanish(
                        deltaVsLeagueAvg
                      )}`
                    : primaryMetric.ppcAtCutoff.toFixed(1)
                }
                unit={deltaVsLeagueAvg !== null ? "pts" : "pts/carr"}
                trend={
                  deltaPctVsLeagueAvg !== null
                    ? {
                        value: `${
                          deltaPctVsLeagueAvg >= 0 ? "+" : ""
                        }${deltaPctVsLeagueAvg.toFixed(1)}%`,
                        isPositive: deltaPctVsLeagueAvg > 0,
                        isNeutral: Math.abs(deltaPctVsLeagueAvg) < 0.05,
                      }
                    : undefined
                }
                subtitle={
                  analysis.leagueAvgAtCutoff !== null && entityMode === "team"
                    ? `Media liga al ${formatDoySpanish(
                        cutoffDoy
                      )}: ${formatNumberSpanish(analysis.leagueAvgAtCutoff)} pts`
                    : `${primaryMetric.racesScoredAtCutoff} pruebas puntuando`
                }
              />
            )}

            <MetricKpiCard
              variant="blue"
              icon={<PixelMedal place={1} className="w-5 h-5" />}
              title={
                <span className="inline-flex items-center gap-1">
                  <span>Posición al corte</span>
                  <MetricInfoHint description="Puesto exacto que ocupaba este mánager o ciclista en la clasificación recalculada únicamente hasta la fecha de corte elegida." />
                </span>
              }
              value={
                primaryMetric.rankAtCutoff !== null
                  ? `#${primaryMetric.rankAtCutoff}`
                  : "—"
              }
              unit={
                primaryMetric.totalEntitiesInSeason > 0
                  ? `/ ${primaryMetric.totalEntitiesInSeason}`
                  : undefined
              }
              trend={
                primaryMetric.rankDiffVsBase !== null
                  ? {
                      value: `${
                        primaryMetric.rankDiffVsBase > 0 ? "+" : ""
                      }${primaryMetric.rankDiffVsBase} pos`,
                      isPositive: primaryMetric.rankDiffVsBase > 0,
                      isNeutral: primaryMetric.rankDiffVsBase === 0,
                    }
                  : undefined
              }
              subtitle={
                baseMetric && baseMetric.rankAtCutoff !== null
                  ? `En ${baseMetric.seasonId} iba #${baseMetric.rankAtCutoff} a esta fecha`
                  : `Ranking de ${primaryMetric.seasonId} al ${formatDoySpanish(
                      cutoffDoy
                    )}`
              }
            />

            <MetricKpiCard
              variant="purple"
              icon={<PixelFire className="w-5 h-5" />}
              title={
                <span className="inline-flex items-center gap-1">
                  <span>Pico de rendimiento</span>
                  <MetricInfoHint description="Carrera y mes que más puntos han aportado hasta la fecha de corte en la temporada principal." />
                </span>
              }
              value={
                <span className="text-base sm:text-lg font-extrabold truncate block">
                  {primaryMetric.bestRaceName || "Sin resultados"}
                </span>
              }
              badge={
                primaryMetric.bestRacePts > 0
                  ? `${formatNumberSpanish(primaryMetric.bestRacePts)} pts`
                  : undefined
              }
              subtitle={
                bestMonthPrimary
                  ? `Mejor mes: ${bestMonthPrimary.month} (${formatNumberSpanish(
                      bestMonthPrimary.pts
                    )} pts)`
                  : "Aún sin puntos en el periodo filtrado"
              }
            />
          </div>

          {/* 4. Main Cumulative Curve Chart */}
          <ReportCard
            title={`Curva Acumulada Comparada — ${selectedEntity?.label || ""}`}
            subtitle={`Alineación día/mes (Ene → Dic) · Fecha de corte: ${formatDoySpanish(
              cutoffDoy
            )} · ${
              MULTI_SEASON_CATEGORY_OPTIONS.find((c) => c.id === categoryFilter)
                ?.label
            }`}
            icon={<PixelTimeline className="w-5 h-5" />}
            filename={`comparador-multitemporada-${normalizeStr(
              selectedEntity?.label || "entidad"
            )}`}
            toolbarProps={{
              onCopyText: handleCopyCurveSummary,
              isTextCopying: isCopyingCurveText,
            }}
            headerExtra={
              selectedEntity &&
              entityMode === "team" &&
              isMyTeamFn(
                selectedEntity.label,
                selectedEntity.secondaryLabel,
                ...selectedEntity.aliases
              ) ? (
                <MyTeamBadge compact={false} />
              ) : undefined
            }
          >
            <MetricExplanationBox
              meaning="Superpone la curva de puntos acumulados del mánager o ciclista elegido a lo largo del año calendario (de enero a diciembre). La línea vertical discontinua señala la fecha de corte seleccionada para comparar todas las temporadas exactamente a la misma altura del calendario."
              formula="Puntos acumulados(t) = suma de puntos obtenidos en carreras con fecha ≤ t (proyectando cada fecha DD/MM sobre un calendario común de 366 días). Cada temporada termina su trazo en la última carrera disputada."
            />

            <div className="p-4 sm:p-6">
              {/* Inline Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex flex-wrap items-center gap-3">
                  {analysis.seasonMetrics.map((m) => (
                    <div
                      key={m.seasonId}
                      className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#21252f] border border-slate-200/80 dark:border-[#2f3644] text-xs"
                    >
                      <span
                        className="w-3 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: m.color }}
                      />
                      <span className="font-extrabold text-slate-900 dark:text-slate-100">
                        {m.seasonId}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {formatNumberSpanish(m.ptsAtCutoff)} pts
                      </span>
                      {m.deltaPtsVsBase !== null && (
                        <span
                          className={cn(
                            "font-mono tabular-nums text-[11px] font-bold",
                            m.deltaPtsVsBase >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          )}
                        >
                          ({m.deltaPtsVsBase >= 0 ? "+" : ""}
                          {formatNumberSpanish(m.deltaPtsVsBase)})
                        </span>
                      )}
                    </div>
                  ))}
                  {showLeagueAverage &&
                    entityMode === "team" &&
                    analysis.leagueAvgAtCutoff !== null && (
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50/70 dark:bg-[#15181e] border border-dashed border-slate-300 dark:border-[#343b4a] text-xs">
                        <span className="w-3 h-0.5 border-t-2 border-dashed border-slate-500 dark:border-slate-400" />
                        <span className="font-semibold text-slate-600 dark:text-slate-300">
                          Media Liga {primaryMetric.seasonId}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatNumberSpanish(analysis.leagueAvgAtCutoff)} pts
                        </span>
                      </div>
                    )}
                </div>
              </div>

              <div className="h-[340px] sm:h-[390px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={analysis.curveData}
                    margin={{ top: 14, right: 18, left: 6, bottom: 8 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={gridStroke}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="doy"
                      type="number"
                      domain={[1, clipChartToCutoff ? cutoffDoy : 366]}
                      ticks={MONTH_START_DOY.filter(
                        (d) => !clipChartToCutoff || d <= cutoffDoy
                      )}
                      tickFormatter={(val: number) => {
                        const idx = MONTH_START_DOY.indexOf(val);
                        return idx >= 0
                          ? MONTH_LABELS_SHORT[idx]
                          : formatDoySpanish(val);
                      }}
                      tick={{ fill: axisTickColor, fontSize: 11, fontWeight: 600 }}
                      axisLine={{ stroke: gridStroke }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: axisTickColor, fontSize: 11 }}
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)
                      }
                      axisLine={false}
                      tickLine={false}
                      width={48}
                    />
                    <RechartsTooltip content={renderCurveTooltip} />

                    {/* Cutoff vertical reference line */}
                    <ReferenceLine
                      x={cutoffDoy}
                      stroke="#f59e0b"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      label={{
                        value: `Corte: ${formatDoySpanish(cutoffDoy)}`,
                        position: "insideTopRight",
                        fill: isDark ? "#fcd34d" : "#b45309",
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />

                    {/* League Average dashed line */}
                    {showLeagueAverage && entityMode === "team" && (
                      <Line
                        type="monotone"
                        dataKey="leagueAvg"
                        name={`Media Liga ${primaryMetric.seasonId}`}
                        stroke={isDark ? "#94a3b8" : "#64748b"}
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        dot={false}
                        activeDot={{ r: 4 }}
                        connectNulls={false}
                      />
                    )}

                    {/* Season Lines */}
                    {analysis.seasonMetrics.map((m, idx) => (
                      <Line
                        key={m.seasonId}
                        type="monotone"
                        dataKey={`s_${m.seasonId}`}
                        name={`Temporada ${m.seasonId}`}
                        stroke={m.color}
                        strokeWidth={idx === 0 ? 3 : 2.4}
                        dot={false}
                        activeDot={{
                          r: 5,
                          strokeWidth: 2,
                          stroke: isDark ? "#1a1d24" : "#ffffff",
                        }}
                        connectNulls={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </ReportCard>

          {/* 5. Monthly Breakdown Bar Chart + Season-by-Season Table */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Monthly Rhythm Bar Chart */}
            <div className="xl:col-span-6">
              <ReportCard
                title="Ritmo Mensual Comparado"
                subtitle={`Puntos sumados por mes · ${selectedEntity?.label || ""}`}
                icon={<PixelBarChart className="w-5 h-5" />}
                filename={`ritmo-mensual-${normalizeStr(
                  selectedEntity?.label || "entidad"
                )}`}
                className="h-full"
              >
                <MetricExplanationBox
                  meaning="Muestra cuántos puntos sumó en cada mes del año (de enero a diciembre) en cada temporada seleccionada, para detectar rápidamente en qué bloque del calendario (primavera, Grandes Vueltas o final de año) se marcó la diferencia."
                  formula="Suma mensual = total de puntos en carreras cuya fecha cae dentro de cada mes natural."
                />
                <div className="p-4 sm:p-5 h-[310px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analysis.monthlyData}
                      margin={{ top: 10, right: 10, left: 0, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={gridStroke}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="month"
                        tick={{ fill: axisTickColor, fontSize: 11, fontWeight: 600 }}
                        axisLine={{ stroke: gridStroke }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: axisTickColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={42}
                      />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: tooltipBg,
                          borderColor: tooltipBorder,
                          borderRadius: "12px",
                          fontSize: "12px",
                        }}
                        formatter={(value: any, name: any) => [
                          `${formatNumberSpanish(Number(value) || 0)} pts`,
                          name,
                        ]}
                      />
                      {analysis.seasonMetrics.map((m) => (
                        <Bar
                          key={m.seasonId}
                          dataKey={`s_${m.seasonId}`}
                          name={`Temp. ${m.seasonId}`}
                          fill={m.color}
                          radius={[4, 4, 0, 0]}
                          maxBarSize={26}
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ReportCard>
            </div>

            {/* Season-by-Season Breakdown Card */}
            <div className="xl:col-span-6">
              <ReportCard
                title={`Desglose por Temporada (al ${formatDoySpanish(cutoffDoy)})`}
                subtitle={`${selectedEntity?.label || ""} · Resumen comparativo`}
                icon={<PixelCalendar className="w-5 h-5" />}
                filename={`desglose-temporadas-${normalizeStr(
                  selectedEntity?.label || "entidad"
                )}`}
                bodyClassName="p-0 sm:p-0 overflow-x-auto"
                className="h-full"
              >
                <MetricExplanationBox
                  meaning="Compara temporada a temporada los puntos acumulados hasta la fecha de corte, la posición real en esa fecha, victorias, media por carrera y el mejor rendimiento individual."
                  formula="P/C = Puntos al corte ÷ Carreras puntuadas al corte · Total año = suma completa de toda la temporada."
                />

                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm text-left min-w-[540px]">
                    <thead className="bg-slate-50/90 dark:bg-[#21252f]/90 text-slate-500 dark:text-slate-400 text-[11px] uppercase font-bold border-b border-slate-200 dark:border-[#2f3644]">
                      <tr>
                        <th className="px-4 py-3">Temporada</th>
                        <th className="px-3 py-3 text-right">Pts Corte</th>
                        {hasMultiSeasonData && (
                          <th className="px-3 py-3 text-right">Δ vs Base</th>
                        )}
                        <th className="px-3 py-3 text-center">Pos. Corte</th>
                        <th className="px-3 py-3 text-center">Vic</th>
                        <th className="px-3 py-3 text-right">P/C</th>
                        <th className="px-4 py-3 text-right">Total Año</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#262c38]">
                      {analysis.seasonMetrics.map((m) => (
                        <tr
                          key={m.seasonId}
                          className="hover:bg-slate-50/80 dark:hover:bg-[#21252f]/60 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: m.color }}
                              />
                              <div>
                                <div className="font-extrabold text-slate-900 dark:text-slate-100">
                                  {m.seasonId}
                                </div>
                                <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-[160px]">
                                  {entityMode === "cyclist"
                                    ? m.mvpOrOwnerLabel
                                      ? `${m.mvpOrOwnerLabel}${
                                          m.draftRoundLabel
                                            ? ` (${m.draftRoundLabel})`
                                            : ""
                                        }`
                                      : "Sin datos"
                                    : m.mvpOrOwnerLabel
                                    ? `MVP: ${m.mvpOrOwnerLabel}`
                                    : `Hasta ${m.maxDateLabel}`}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums font-black text-slate-900 dark:text-amber-300">
                            {formatNumberSpanish(m.ptsAtCutoff)}
                          </td>
                          {hasMultiSeasonData && (
                            <td className="px-3 py-3 text-right font-mono tabular-nums text-xs font-bold">
                              {m.deltaPtsVsBase !== null ? (
                                <span
                                  className={cn(
                                    m.deltaPtsVsBase > 0
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : m.deltaPtsVsBase < 0
                                      ? "text-rose-600 dark:text-rose-400"
                                      : "text-slate-400"
                                  )}
                                >
                                  {m.deltaPtsVsBase > 0 ? "+" : ""}
                                  {formatNumberSpanish(m.deltaPtsVsBase)}
                                </span>
                              ) : (
                                <span className="text-[10px] uppercase text-slate-400 font-sans">
                                  Base
                                </span>
                              )}
                            </td>
                          )}
                          <td className="px-3 py-3 text-center font-mono tabular-nums font-bold text-slate-700 dark:text-slate-200">
                            {m.rankAtCutoff !== null ? `#${m.rankAtCutoff}` : "—"}
                          </td>
                          <td className="px-3 py-3 text-center font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {m.winsAtCutoff}
                          </td>
                          <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {m.ppcAtCutoff.toFixed(1)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                            {formatNumberSpanish(m.ptsFullSeason)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </ReportCard>
            </div>
          </div>

          {/* 6. League-Wide Inter-Season Comparison Table */}
          <ReportCard
            title={
              hasMultiSeasonData
                ? `Comparativa Global al ${formatDoySpanish(cutoffDoy)} (${
                    analysis.primarySeasonId
                  } vs ${analysis.baseSeasonId})`
                : `Clasificación Global al ${formatDoySpanish(cutoffDoy)} (${
                    analysis.primarySeasonId
                  })`
            }
            subtitle={
              entityMode === "team"
                ? "Pulsa cualquier equipo para cargar su curva comparativa arriba"
                : "Top 40 ciclistas · Pulsa cualquier corredor para inspeccionar su curva arriba"
            }
            icon={<PixelTrophy variant="gold" className="w-5 h-5" />}
            filename={`comparativa-global-multitemporada-${analysis.primarySeasonId || "season"}`}
            bodyClassName="p-0 sm:p-0 overflow-x-auto"
            toolbarProps={{
              onCopyText: handleCopyRankingText,
              isTextCopying: isCopyingRankingText,
            }}
          >
            <MetricExplanationBox
              meaning={
                hasMultiSeasonData
                  ? `Compara a todos los ${
                      entityMode === "team" ? "equipos de la liga" : "principales ciclistas"
                    } entre ${analysis.primarySeasonId} y ${
                      analysis.baseSeasonId
                    } exactamente hasta el ${formatDoySpanish(
                      cutoffDoy
                    )}, ordenable por mayor progresión (Δ Pts o Δ %) o por posición al corte.`
                  : `Recalcula la clasificación exacta de ${
                      entityMode === "team" ? "todos los equipos" : "los principales ciclistas"
                    } en ${analysis.primarySeasonId} hasta el ${formatDoySpanish(
                      cutoffDoy
                    )}. Cuando exista otra temporada cargada, aquí verás las columnas Δ Pts, Δ % y Δ Posición.`
              }
              formula={
                hasMultiSeasonData
                  ? `Δ Pts = Pts ${analysis.primarySeasonId} − Pts ${analysis.baseSeasonId} (al corte) · Δ Pos = Pos ${analysis.baseSeasonId} − Pos ${analysis.primarySeasonId} (positivo = mejora de puestos).`
                  : `Pts al corte = suma de puntos en pruebas con fecha ≤ ${formatDoySpanish(
                      cutoffDoy
                    )} dentro del filtro de categoría seleccionado.`
              }
            />

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[680px]">
                <thead className="bg-slate-50/90 dark:bg-[#21252f]/90 text-slate-500 dark:text-slate-400 text-[11px] uppercase font-bold border-b border-slate-200 dark:border-[#2f3644] sticky top-0 z-10">
                  <tr>
                    <SortableHeader
                      label="Pos"
                      sortKey="primaryRank"
                      activeSortKey={tableSort.sortKey}
                      sortDirection={tableSort.sortDir}
                      onSort={tableSort.toggleSort}
                      align="center"
                      className="px-4 py-3 w-16"
                      meaning={`Posición exacta en ${analysis.primarySeasonId} a la fecha de corte ${formatDoySpanish(cutoffDoy)}.`}
                    />
                    {hasMultiSeasonData && (
                      <SortableHeader
                        label="Δ Pos"
                        sortKey="rankDiff"
                        activeSortKey={tableSort.sortKey}
                        sortDirection={tableSort.sortDir}
                        onSort={tableSort.toggleSort}
                        align="center"
                        className="px-3 py-3 w-20"
                        meaning={`Puestos ganados (+) o perdidos (−) respecto a ${analysis.baseSeasonId} a esta misma fecha.`}
                        formula={`Pos ${analysis.baseSeasonId} − Pos ${analysis.primarySeasonId}`}
                      />
                    )}
                    <SortableHeader
                      label={entityMode === "team" ? "Equipo" : "Ciclista"}
                      sortKey="label"
                      activeSortKey={tableSort.sortKey}
                      sortDirection={tableSort.sortDir}
                      onSort={tableSort.toggleSort}
                      className="px-4 py-3"
                      meaning="Pulsa una fila para enfocar su curva en la gráfica principal."
                    />
                    <SortableHeader
                      label={`Pts ${analysis.primarySeasonId}`}
                      sortKey="primaryPts"
                      activeSortKey={tableSort.sortKey}
                      sortDirection={tableSort.sortDir}
                      onSort={tableSort.toggleSort}
                      align="right"
                      className="px-4 py-3"
                      meaning={`Puntos acumulados en ${analysis.primarySeasonId} hasta el ${formatDoySpanish(cutoffDoy)}.`}
                    />
                    {hasMultiSeasonData && (
                      <>
                        <SortableHeader
                          label={`Pts ${analysis.baseSeasonId}`}
                          sortKey="basePts"
                          activeSortKey={tableSort.sortKey}
                          sortDirection={tableSort.sortDir}
                          onSort={tableSort.toggleSort}
                          align="right"
                          className="px-4 py-3"
                          meaning={`Puntos acumulados en ${analysis.baseSeasonId} hasta el ${formatDoySpanish(cutoffDoy)}.`}
                        />
                        <SortableHeader
                          label="Δ Pts"
                          sortKey="deltaPts"
                          activeSortKey={tableSort.sortKey}
                          sortDirection={tableSort.sortDir}
                          onSort={tableSort.toggleSort}
                          align="right"
                          className="px-4 py-3"
                          meaning="Diferencia de puntos interanual a la misma fecha del calendario."
                          formula={`Pts ${analysis.primarySeasonId} − Pts ${analysis.baseSeasonId}`}
                        />
                        <SortableHeader
                          label="Δ %"
                          sortKey="deltaPct"
                          activeSortKey={tableSort.sortKey}
                          sortDirection={tableSort.sortDir}
                          onSort={tableSort.toggleSort}
                          align="right"
                          className="px-4 py-3"
                          meaning="Variación porcentual de ritmo respecto a la temporada de referencia."
                          formula={`(Δ Pts ÷ Pts ${analysis.baseSeasonId}) × 100`}
                        />
                      </>
                    )}
                    <SortableHeader
                      label="Vic"
                      sortKey="primaryWins"
                      activeSortKey={tableSort.sortKey}
                      sortDirection={tableSort.sortDir}
                      onSort={tableSort.toggleSort}
                      align="center"
                      className="px-4 py-3 w-20"
                      meaning={`Victorias conseguidas en ${analysis.primarySeasonId} hasta el ${formatDoySpanish(cutoffDoy)}.`}
                    />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#262c38]">
                  {sortedInterSeasonRows.map((row) => {
                    const isMyTeam =
                      entityMode === "team" &&
                      isMyTeamFn(row.label, row.secondaryLabel, ...row.aliases);
                    const isSelectedRow = row.entityKey === selectedEntityKey;

                    return (
                      <tr
                        key={row.entityKey}
                        onClick={() => setSelectedEntityKey(row.entityKey)}
                        className={cn(
                          "transition-colors cursor-pointer",
                          isMyTeam
                            ? MY_TEAM_ROW_CLASS
                            : isSelectedRow
                            ? "bg-sky-50/75 dark:bg-sky-500/12"
                            : "hover:bg-slate-50/80 dark:hover:bg-[#21252f]/60"
                        )}
                      >
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center">
                            {row.primaryRank === 1 ||
                            row.primaryRank === 2 ||
                            row.primaryRank === 3 ? (
                              <PixelMedal
                                place={row.primaryRank as 1 | 2 | 3}
                                className="w-6 h-6"
                                title={`${row.primaryRank}º al corte`}
                              />
                            ) : (
                              <span className="font-mono tabular-nums text-xs font-bold text-slate-500 dark:text-slate-400">
                                {row.primaryRank ?? "—"}
                              </span>
                            )}
                          </div>
                        </td>

                        {hasMultiSeasonData && (
                          <td className="px-3 py-3 text-center">
                            <div className="inline-flex items-center justify-center gap-0.5 font-mono tabular-nums text-xs font-bold">
                              {row.rankDiff === null ? (
                                <span className="text-[10px] font-sans text-slate-400">
                                  Nuevo
                                </span>
                              ) : row.rankDiff >= 3 ? (
                                <>
                                  <ChevronsUp className="w-4 h-4 text-emerald-500" />
                                  <span className="text-emerald-600 dark:text-emerald-400">
                                    {row.rankDiff}
                                  </span>
                                </>
                              ) : row.rankDiff > 0 ? (
                                <>
                                  <ChevronUp className="w-4 h-4 text-emerald-500" />
                                  <span className="text-emerald-600 dark:text-emerald-400">
                                    {row.rankDiff}
                                  </span>
                                </>
                              ) : row.rankDiff <= -3 ? (
                                <>
                                  <ChevronsDown className="w-4 h-4 text-rose-500" />
                                  <span className="text-rose-600 dark:text-rose-400">
                                    {Math.abs(row.rankDiff)}
                                  </span>
                                </>
                              ) : row.rankDiff < 0 ? (
                                <>
                                  <ChevronDown className="w-4 h-4 text-rose-500" />
                                  <span className="text-rose-600 dark:text-rose-400">
                                    {Math.abs(row.rankDiff)}
                                  </span>
                                </>
                              ) : (
                                <Minus className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                              )}
                            </div>
                          </td>
                        )}

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 min-w-0">
                            {isMyTeam && <MyTeamBadge compact />}
                            <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                              {row.label}
                            </span>
                            {isSelectedRow && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 text-[10px] font-bold shrink-0">
                                <Sparkles className="w-2.5 h-2.5" />
                                En gráfica
                              </span>
                            )}
                            {entityMode === "cyclist" && row.secondaryLabel && (
                              <span className="text-[11px] text-slate-400 dark:text-slate-500 truncate hidden sm:inline">
                                · {row.secondaryLabel}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right font-mono tabular-nums font-black text-slate-900 dark:text-amber-300">
                          {formatNumberSpanish(row.primaryPts)}
                        </td>

                        {hasMultiSeasonData && (
                          <>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              {row.basePts !== null
                                ? formatNumberSpanish(row.basePts)
                                : "—"}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums font-bold">
                              {row.deltaPts !== null ? (
                                <span
                                  className={cn(
                                    row.deltaPts > 0
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : row.deltaPts < 0
                                      ? "text-rose-600 dark:text-rose-400"
                                      : "text-slate-400"
                                  )}
                                >
                                  {row.deltaPts > 0 ? "+" : ""}
                                  {formatNumberSpanish(row.deltaPts)}
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-xs font-bold">
                              {row.deltaPct !== null ? (
                                <span
                                  className={cn(
                                    "inline-flex px-2 py-0.5 rounded-md",
                                    row.deltaPct > 0
                                      ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                      : row.deltaPct < 0
                                      ? "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                  )}
                                >
                                  {row.deltaPct > 0 ? "+" : ""}
                                  {row.deltaPct.toFixed(1)}%
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </>
                        )}

                        <td className="px-4 py-3 text-center font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {row.primaryWins}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </ReportCard>
        </>
      )}
    </div>
  );
};
