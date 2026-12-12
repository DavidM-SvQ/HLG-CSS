import React, { useState, useRef, useMemo, useCallback } from "react";
import {
  Calendar,
  ChevronUp,
  ChevronDown,
  Search,
  Trophy,
  TrendingUp,
  Sparkles,
  Flag,
  Table as TableIcon,
  X,
} from "lucide-react";
import { PlayerScore } from "../../../lib/types";
import { cn } from "../../../lib/utils";
import { useDailyEvolutionData } from "./hooks/useDailyEvolutionData";
import { ExportToolbar } from "../../ui/ExportToolbar";
import { useTableScreenshot } from "../../../hooks/useTableScreenshot";
import { copyTextToClipboard } from "../../../lib/clipboard";
import { toast } from "sonner";
import { getTeamOrderFormatted } from "../../../lib/formatters";
import { MetricKpiCard } from "../../ui/MetricKpiCard";
import { DailyPointsControls } from "./daily_points/DailyPointsControls";
import { DailyPointsRow } from "./daily_points/DailyPointsRow";

interface DailyPointsComparisonTableProps {
  activeTeams: PlayerScore[];
  files?: any;
  teamColors?: Record<string, string>;
  selectedEvolutionTeams?: string[];
}

type SortColumn =
  | "posNueva"
  | "posPrevia"
  | "deltaPos"
  | "puntosDia"
  | "puntosAcumulados"
  | "difLider"
  | "nombreEquipo";

export function DailyPointsComparisonTable({
  activeTeams,
  files,
  teamColors,
  selectedEvolutionTeams = [],
}: DailyPointsComparisonTableProps) {
  const fullContentRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  const {
    handleCopyImage: copyFullImage,
    handleDownloadImage: downloadFullImage,
    isCopying: isFullCopying,
  } = useTableScreenshot(fullContentRef);

  const {
    handleCopyImage: copyTableImage,
    handleDownloadImage: downloadTableImage,
    isCopying: isTableCopying,
  } = useTableScreenshot(tableContainerRef);

  const [isFullTextCopying, setIsFullTextCopying] = useState(false);
  const [isTableTextCopying, setIsTableTextCopying] = useState(false);

  const {
    availableDates,
    dateOptions,
    selectedDate,
    setSelectedDate,
    formatDisplayDate,
    comparisonMode,
    setComparisonMode,
    rangeStartDate,
    setRangeStartDate,
    hasPrevDate,
    hasNextDate,
    goToPrevDate,
    goToNextDate,
    dailyStats,
    summaryKpis,
  } = useDailyEvolutionData(activeTeams, files);

  const [teamSearch, setTeamSearch] = useState("");
  const [density, setDensity] = useState<"compact" | "comfortable">("compact");
  const [expandedTeamKey, setExpandedTeamKey] = useState<string | null>(null);
  const [sortColumn, setSortColumn] = useState<SortColumn>("posNueva");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSort = useCallback(
    (col: SortColumn) => {
      if (sortColumn === col) {
        setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortColumn(col);
        if (col === "puntosDia" || col === "puntosAcumulados" || col === "deltaPos") {
          setSortDirection("desc");
        } else {
          setSortDirection("asc");
        }
      }
    },
    [sortColumn]
  );

  const handleToggleExpand = useCallback((teamKey: string) => {
    setExpandedTeamKey((prev) => (prev === teamKey ? null : teamKey));
  }, []);

  const processedStats = useMemo(() => {
    let list = [...dailyStats];

    if (selectedEvolutionTeams.length > 0) {
      list = list.filter((t) =>
        selectedEvolutionTeams.some(
          (sel) => sel === t.teamKey || sel.includes(t.nombreEquipo)
        )
      );
    }

    if (teamSearch.trim()) {
      const q = teamSearch.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.nombreEquipo.toLowerCase().includes(q) ||
          t.jugador.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (sortColumn === "nombreEquipo") {
        return sortDirection === "asc"
          ? a.nombreEquipo.localeCompare(b.nombreEquipo)
          : b.nombreEquipo.localeCompare(a.nombreEquipo);
      }

      const valA = a[sortColumn];
      const valB = b[sortColumn];

      if (valA === valB) {
        return b.puntosAcumulados - a.puntosAcumulados;
      }

      return sortDirection === "asc" ? valA - valB : valB - valA;
    });

    return list;
  }, [dailyStats, selectedEvolutionTeams, teamSearch, sortColumn, sortDirection]);

  const formattedSelectedDate = formatDisplayDate(selectedDate);
  const formattedRangeStartDate = formatDisplayDate(rangeStartDate);

  const handleCopyFullText = useCallback(async () => {
    setIsFullTextCopying(true);
    try {
      const dateTitle =
        comparisonMode === "range"
          ? `Período del ${formattedRangeStartDate} al ${formattedSelectedDate}`
          : `Jornada del ${formattedSelectedDate}`;

      const kpiLines = summaryKpis
        ? [
            `🏆 Equipo de la jornada: ${summaryKpis.topTeam ? `${getTeamOrderFormatted(summaryKpis.topTeam.nombreEquipo, summaryKpis.topTeam.orden).fullName} (+${summaryKpis.topTeam.puntosDia} pts)` : "Sin puntos"}`,
            `📈 Mayor escalada: ${summaryKpis.bestClimber ? `${getTeamOrderFormatted(summaryKpis.bestClimber.nombreEquipo, summaryKpis.bestClimber.orden).fullName} (+${summaryKpis.bestClimber.deltaPos} pos)` : "Sin cambios"}`,
            `🏁 Carreras y puntos: ${summaryKpis.races.join(", ") || "General"} (${summaryKpis.totalPuntosJornada} pts en total)`,
          ]
        : [];

      const header = [
        "Pos Ant",
        "Equipo",
        "Pts Jornada",
        "Nueva Pos",
        "Δ Pos",
        "Pts Totales",
        "Dif Líder",
      ].join("\t");
      const rows = processedStats.map((t) =>
        [
          `${t.posPrevia}º`,
          getTeamOrderFormatted(t.nombreEquipo, t.orden).fullName,
          `+${t.puntosDia}`,
          `${t.posNueva}º`,
          t.deltaPos > 0 ? `+${t.deltaPos}` : `${t.deltaPos}`,
          t.puntosAcumulados,
          t.difLider === 0 ? "Líder" : t.difLider,
        ].join("\t")
      );

      const fullText = [
        `=== RESUMEN PUNTOS POR DÍA: ${dateTitle} ===`,
        ...kpiLines,
        "",
        header,
        ...rows,
      ].join("\n");

      await copyTextToClipboard(fullText, "resumen-jornada.txt");
      toast.success("Resumen completo (KPIs + Tabla) copiado al portapapeles");
    } catch (e) {
      console.error(e);
      toast.error("Error al copiar texto");
    } finally {
      setTimeout(() => setIsFullTextCopying(false), 1500);
    }
  }, [comparisonMode, formattedRangeStartDate, formattedSelectedDate, summaryKpis, processedStats]);

  const handleCopyTableText = useCallback(async () => {
    setIsTableTextCopying(true);
    try {
      const header = [
        "Pos Ant",
        "Equipo",
        "Pts Jornada",
        "Nueva Pos",
        "Δ Pos",
        "Pts Totales",
        "Dif Líder",
      ].join("\t");
      const rows = processedStats.map((t) =>
        [
          `${t.posPrevia}º`,
          getTeamOrderFormatted(t.nombreEquipo, t.orden).fullName,
          `+${t.puntosDia}`,
          `${t.posNueva}º`,
          t.deltaPos > 0 ? `+${t.deltaPos}` : `${t.deltaPos}`,
          t.puntosAcumulados,
          t.difLider === 0 ? "Líder" : t.difLider,
        ].join("\t")
      );

      const tableText = [header, ...rows].join("\n");
      await copyTextToClipboard(tableText, "tabla-jornada.txt");
      toast.success("Tabla copiada al portapapeles");
    } catch (e) {
      console.error(e);
      toast.error("Error al copiar tabla");
    } finally {
      setTimeout(() => setIsTableTextCopying(false), 1500);
    }
  }, [processedStats]);

  const isCompact = density === "compact";

  const renderSortIcon = (col: SortColumn) => {
    if (sortColumn !== col) return null;
    return sortDirection === "asc" ? (
      <ChevronUp className="w-3.5 h-3.5 text-blue-600" />
    ) : (
      <ChevronDown className="w-3.5 h-3.5 text-blue-600" />
    );
  };

  return (
    <div className="space-y-5 w-full max-w-full min-w-0">
      <DailyPointsControls
        availableDates={availableDates}
        dateOptions={dateOptions}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        comparisonMode={comparisonMode}
        onChangeComparisonMode={setComparisonMode}
        rangeStartDate={rangeStartDate}
        onChangeRangeStartDate={setRangeStartDate}
        hasPrevDate={hasPrevDate}
        hasNextDate={hasNextDate}
        onPrevDate={goToPrevDate}
        onNextDate={goToNextDate}
        formatDisplayDate={formatDisplayDate}
      />

      <div ref={fullContentRef} className="space-y-4 w-full max-w-full min-w-0">
        {/* Summary Header with Dedicated KPIs + Table Export */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-400/15 text-amber-700 dark:text-amber-400 flex items-center justify-center font-bold shrink-0 border border-amber-200/70 dark:border-amber-400/30">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base leading-tight truncate">
                  {comparisonMode === "range"
                    ? `Resumen de Puntos: ${formattedRangeStartDate} al ${formattedSelectedDate}`
                    : `Resumen de Puntos: ${formattedSelectedDate}`}
                </h4>
                {comparisonMode === "range" && (
                  <span className="text-[11px] bg-amber-50 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300 font-semibold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-400/30 shrink-0">
                    Período Acumulado
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Puntos por día de competición y variación en la clasificación general
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 rounded-lg shadow-2xs copy-button-ignore shrink-0 ml-auto sm:ml-0">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden xs:inline">KPIs + Tabla:</span>
            </span>
            <ExportToolbar
              filename={`jornada-completa-${selectedDate || "resumen"}`}
              onCopyImage={() => copyFullImage({ fileName: `jornada-completa-${selectedDate || "resumen"}` })}
              isImageCopying={isFullCopying}
              onDownloadImage={() => downloadFullImage({ fileName: `jornada-completa-${selectedDate || "resumen"}` })}
              onCopyText={handleCopyFullText}
              isTextCopying={isFullTextCopying}
              textCopyLabel="Texto"
              useClipboardIconForText={true}
            />
          </div>
        </div>

        {/* Top Summary KPI Cards */}
        {summaryKpis && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
            <MetricKpiCard
              layout="row"
              variant="amber"
              icon={Trophy}
              title="Equipo de la Jornada"
              value={
                summaryKpis.topTeam
                  ? getTeamOrderFormatted(summaryKpis.topTeam.nombreEquipo, summaryKpis.topTeam.orden).fullName
                  : "Sin puntos"
              }
              subtitle={
                <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                  {summaryKpis.topTeam ? `+${summaryKpis.topTeam.puntosDia} pts` : "0 pts"}
                </span>
              }
            />

            <MetricKpiCard
              layout="row"
              variant="emerald"
              icon={TrendingUp}
              title="Mayor Escalada"
              value={
                summaryKpis.bestClimber
                  ? getTeamOrderFormatted(summaryKpis.bestClimber.nombreEquipo, summaryKpis.bestClimber.orden).fullName
                  : "Sin cambios"
              }
              subtitle={
                summaryKpis.bestClimber
                  ? `+${summaryKpis.bestClimber.deltaPos} posiciones (${summaryKpis.bestClimber.posPrevia}º → ${summaryKpis.bestClimber.posNueva}º)`
                  : "Mantiene posiciones"
              }
            />

            <MetricKpiCard
              layout="row"
              variant="blue"
              icon={Flag}
              title="Carreras y Puntos Repartidos"
              value={
                summaryKpis.races.length > 0
                  ? summaryKpis.races.slice(0, 2).join(", ") +
                    (summaryKpis.races.length > 2 ? ` (+${summaryKpis.races.length - 2})` : "")
                  : "Prueba sin clasificar"
              }
              subtitle={
                <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-sky-400">
                  {summaryKpis.totalPuntosJornada} pts en total
                </span>
              }
            />
          </div>
        )}

        {/* Comparison Table Card */}
        <div
          ref={tableContainerRef}
          className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden w-full max-w-full min-w-0"
        >
          <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <TableIcon className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
              <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
                Clasificación {comparisonMode === "range" ? "acumulada en el período" : "tras la jornada"}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium shrink-0">
                ({processedStats.length} equipos)
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 bg-white dark:bg-slate-800/80 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 shadow-2xs copy-button-ignore ml-auto sm:ml-0">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                Solo Tabla:
              </span>
              <ExportToolbar
                filename={`tabla-jornada-${selectedDate || "clasificacion"}`}
                onCopyImage={() => copyTableImage({ fileName: `tabla-jornada-${selectedDate || "clasificacion"}` })}
                isImageCopying={isTableCopying}
                onDownloadImage={() => downloadTableImage({ fileName: `tabla-jornada-${selectedDate || "clasificacion"}` })}
                onCopyText={handleCopyTableText}
                isTextCopying={isTableTextCopying}
                textCopyLabel="Texto"
                useClipboardIconForText={true}
              />
            </div>
          </div>

          <div className="px-4 py-2.5 sm:px-5 sm:py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 copy-button-ignore">
            <div className="relative w-full sm:w-64 max-w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={teamSearch}
                onChange={(e) => setTeamSearch(e.target.value)}
                placeholder="Buscar equipo..."
                className="w-full pl-9 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-amber-500 focus:bg-white dark:focus:bg-slate-800 transition-all text-slate-800 dark:text-slate-100 shadow-2xs placeholder:text-slate-400 font-medium"
              />
              {teamSearch && (
                <button
                  type="button"
                  onClick={() => setTeamSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                  title="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hidden sm:inline">
                Densidad:
              </span>
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
                <button
                  type="button"
                  onClick={() => setDensity("compact")}
                  className={cn(
                    "px-3 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer",
                    isCompact
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-amber-300 shadow-2xs font-bold"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  )}
                  title="Vista condensada para exportación óptima"
                >
                  Condensada
                </button>
                <button
                  type="button"
                  onClick={() => setDensity("comfortable")}
                  className={cn(
                    "px-3 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer",
                    !isCompact
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-amber-300 shadow-2xs font-bold"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  )}
                  title="Vista amplia"
                >
                  Amplia
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto w-full max-w-full">
            <table className="w-full text-left border-collapse min-w-[620px]">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold select-none">
                  <th
                    onClick={() => handleSort("posPrevia")}
                    className={cn(
                      "cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors text-center shrink-0",
                      isCompact ? "py-2 px-2" : "py-3 px-3"
                    )}
                    title="Posición antes de esta jornada (clic para ordenar)"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>Pos Anterior</span>
                      {renderSortIcon("posPrevia")}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("nombreEquipo")}
                    className={cn(
                      "cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors",
                      isCompact ? "py-2 px-3" : "py-3 px-4"
                    )}
                    title="Equipo Fantasy (clic para ordenar)"
                  >
                    <div className="flex items-center gap-1">
                      <span>Equipo [#Orden]</span>
                      {renderSortIcon("nombreEquipo")}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("puntosDia")}
                    className={cn(
                      "cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors text-right",
                      isCompact ? "py-2 px-3" : "py-3 px-4"
                    )}
                    title="Puntos sumados exclusivamente en esta fecha (clic para ordenar)"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Pts Jornada</span>
                      {renderSortIcon("puntosDia")}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("posNueva")}
                    className={cn(
                      "cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors text-center shrink-0",
                      isCompact ? "py-2 px-2.5" : "py-3 px-3.5"
                    )}
                    title="Nueva posición en la clasificación general (clic para ordenar)"
                  >
                    <div className="flex items-center justify-center gap-1 font-bold text-slate-900 dark:text-slate-100">
                      <span>Nueva Pos</span>
                      {renderSortIcon("posNueva")}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("deltaPos")}
                    className={cn(
                      "cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors text-center",
                      isCompact ? "py-2 px-2.5" : "py-3 px-3.5"
                    )}
                    title="Cambio de posición tras la jornada (clic para ordenar)"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>Δ Pos</span>
                      {renderSortIcon("deltaPos")}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("puntosAcumulados")}
                    className={cn(
                      "cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors text-right",
                      isCompact ? "py-2 px-3" : "py-3 px-4"
                    )}
                    title="Puntos acumulados totales hasta esta fecha (clic para ordenar)"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Pts Totales</span>
                      {renderSortIcon("puntosAcumulados")}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("difLider")}
                    className={cn(
                      "cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/70 transition-colors text-right hidden sm:table-cell",
                      isCompact ? "py-2 px-2.5" : "py-3 px-3"
                    )}
                    title="Diferencia de puntos con el líder (clic para ordenar)"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Dif. Líder</span>
                      {renderSortIcon("difLider")}
                    </div>
                  </th>
                  <th className={cn("text-center", isCompact ? "py-2 px-3" : "py-3 px-4")}>
                    <span>Corredores</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                {processedStats.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No se encontraron equipos para los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  processedStats.map((team, idx) => (
                    <DailyPointsRow
                      key={team.teamKey}
                      team={team}
                      index={idx}
                      isCompact={isCompact}
                      isExpanded={expandedTeamKey === team.teamKey}
                      teamColor={teamColors?.[team.teamKey]}
                      formattedSelectedDate={formattedSelectedDate}
                      onToggleExpand={handleToggleExpand}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
