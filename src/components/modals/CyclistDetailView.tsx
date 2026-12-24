import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { User, Search, X, Database } from "lucide-react";
import { AppState } from "../../lib/types";
import { useUrlState } from "../../hooks/useUrlState";
import { cn } from "../../lib/utils";
import { getVal, normalizeRaceName } from "../../lib/data-processing";
import { trackEvent } from "../../lib/analytics/trackEvent";
import { useDebounce } from "../../lib/hooks/useDebounce";
import { DRAFT_RANK_MAP } from "../../lib/constants";
import { useTableScreenshot } from "../../hooks/useTableScreenshot";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import { Button } from "../ui/button";
import { ExportToolbar } from "../ui/ExportToolbar";
import { VirtualizedTableBody } from "../ui/VirtualizedTableBody";
import { EmptyState } from "../ui/EmptyState";
import {
  CyclistDetailItem,
  CyclistSortColumn,
  NumericOpFilter,
  computeRoundRank,
  computeGlobalRank,
  filterAndSortCyclistItems,
} from "./cyclist_detail/cyclistDetailHelpers";
import { CyclistProfileCard } from "./cyclist_detail/CyclistProfileCard";
import { CyclistDetailFilters } from "./cyclist_detail/CyclistDetailFilters";
import { CyclistDetailTableRow } from "./cyclist_detail/CyclistDetailTableRow";

export interface CyclistDetailViewProps {
  files: AppState;
  selectedCyclistDetail: string;
  setSelectedCyclistDetail: (val: string) => void;
  cyclistMetadata: Record<string, any>;
  cyclistRoundMap: Record<string, string>;
  playerByCyclist: Record<string, string>;
  playerOrderMap: Record<string, string>;
  playerTeamMap: Record<string, string>;
}

const DEFAULT_POS_FILTER: NumericOpFilter = { op: "<=", val: "" };
const DEFAULT_PTS_FILTER: NumericOpFilter = { op: ">=", val: "" };

const EMPTY_META = {
  puntosTotales: 0,
  carrerasDisputadas: 0,
  diasCompeticion: 0,
  victorias: 0,
  pais: "",
  equipoBreve: "",
};

export const CyclistDetailView: React.FC<CyclistDetailViewProps> = ({
  files,
  selectedCyclistDetail,
  setSelectedCyclistDetail,
  cyclistMetadata,
  cyclistRoundMap,
  playerByCyclist,
  playerOrderMap,
  playerTeamMap,
}) => {
  const [localSearch, setLocalSearch] = useState(selectedCyclistDetail || "");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const tableScrollRef = useRef<HTMLDivElement>(null);

  const filteredCyclists = useMemo(() => {
    const names = Object.keys(cyclistMetadata);
    if (!localSearch) return names.sort();
    const q = localSearch.toLowerCase();
    return names.filter((c) => c.toLowerCase().includes(q)).sort();
  }, [localSearch, cyclistMetadata]);

  const [cyclistDetailSortCol, setCyclistDetailSortCol] = useUrlState<CyclistSortColumn>("cyclistDetailSortCol", "fecha");
  const [cyclistDetailSortDir, setCyclistDetailSortDir] = useUrlState<"asc" | "desc">("cyclistDetailSortDir", "asc");
  const [filterMode, setFilterMode] = useUrlState<"quick" | "daily" | "monthly" | "yearly">("cyclistDetailFilterMode", "quick");
  const [dateRange, setDateRange] = useUrlState<"all" | "24h" | "7d" | "30d" | "year">("cyclistDetailDateRange", "all");
  const [startDate, setStartDate] = useUrlState<string>("cyclistDetailStartDate", "");
  const [endDate, setEndDate] = useUrlState<string>("cyclistDetailEndDate", "");
  const [selectedMonth, setSelectedMonth] = useUrlState<string>("cyclistDetailSelectedMonth", "");
  const [selectedYear, setSelectedYear] = useUrlState<string>("cyclistDetailSelectedYear", new Date().getFullYear().toString());
  const [cyclistDetailCategoryFilter, setCyclistDetailCategoryFilter] = useUrlState<string[]>("cyclistDetailCategoryFilter", []);
  const [cyclistDetailTypeFilter, setCyclistDetailTypeFilter] = useUrlState<string[]>("cyclistDetailTypeFilter", []);
  const [cyclistDetailPosFilter, setCyclistDetailPosFilter] = useUrlState<NumericOpFilter>("cyclistDetailPosFilter", DEFAULT_POS_FILTER);
  const [cyclistDetailPointsFilterAdv, setCyclistDetailPointsFilterAdv] = useUrlState<NumericOpFilter>("cyclistDetailPointsFilterAdv", DEFAULT_PTS_FILTER);

  const [localPosFilter, setLocalPosFilter] = useState<NumericOpFilter>(cyclistDetailPosFilter);
  const [localPointsFilterAdv, setLocalPointsFilterAdv] = useState<NumericOpFilter>(cyclistDetailPointsFilterAdv);

  const lastTrackedCyclistRef = useRef<string | null>(null);

  useEffect(() => {
    setLocalSearch(selectedCyclistDetail || "");
    setLocalPosFilter(DEFAULT_POS_FILTER);
    setLocalPointsFilterAdv(DEFAULT_PTS_FILTER);
    setCyclistDetailPosFilter(DEFAULT_POS_FILTER);
    setCyclistDetailPointsFilterAdv(DEFAULT_PTS_FILTER);
    if (selectedCyclistDetail && selectedCyclistDetail !== lastTrackedCyclistRef.current) {
      lastTrackedCyclistRef.current = selectedCyclistDetail;
      trackEvent("entity_view", {
        entityType: "cyclist",
        entityName: selectedCyclistDetail,
      });
    }
  }, [selectedCyclistDetail]);

  const debouncedPosFilter = useDebounce(localPosFilter, 400);
  const debouncedPointsFilterAdv = useDebounce(localPointsFilterAdv, 400);

  useEffect(() => {
    if (debouncedPosFilter.op !== cyclistDetailPosFilter.op || debouncedPosFilter.val !== cyclistDetailPosFilter.val) {
      setCyclistDetailPosFilter(debouncedPosFilter);
    }
  }, [debouncedPosFilter.op, debouncedPosFilter.val, cyclistDetailPosFilter.op, cyclistDetailPosFilter.val, setCyclistDetailPosFilter]);

  useEffect(() => {
    if (
      debouncedPointsFilterAdv.op !== cyclistDetailPointsFilterAdv.op ||
      debouncedPointsFilterAdv.val !== cyclistDetailPointsFilterAdv.val
    ) {
      setCyclistDetailPointsFilterAdv(debouncedPointsFilterAdv);
    }
  }, [
    debouncedPointsFilterAdv.op,
    debouncedPointsFilterAdv.val,
    cyclistDetailPointsFilterAdv.op,
    cyclistDetailPointsFilterAdv.val,
    setCyclistDetailPointsFilterAdv,
  ]);

  const handleSort = useCallback(
    (col: CyclistSortColumn) => {
      if (cyclistDetailSortCol === col) {
        setCyclistDetailSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setCyclistDetailSortCol(col);
        setCyclistDetailSortDir("asc");
      }
    },
    [cyclistDetailSortCol, setCyclistDetailSortCol, setCyclistDetailSortDir]
  );

  const handleResetFilters = useCallback(() => {
    setFilterMode("quick");
    setDateRange("all");
    setStartDate("");
    setEndDate("");
    setSelectedMonth("");
    setSelectedYear(new Date().getFullYear().toString());
    setCyclistDetailCategoryFilter([]);
    setCyclistDetailTypeFilter([]);
    setLocalPosFilter(DEFAULT_POS_FILTER);
    setLocalPointsFilterAdv(DEFAULT_PTS_FILTER);
    setCyclistDetailPosFilter(DEFAULT_POS_FILTER);
    setCyclistDetailPointsFilterAdv(DEFAULT_PTS_FILTER);
  }, [
    setFilterMode,
    setDateRange,
    setStartDate,
    setEndDate,
    setSelectedMonth,
    setSelectedYear,
    setCyclistDetailCategoryFilter,
    setCyclistDetailTypeFilter,
    setCyclistDetailPosFilter,
    setCyclistDetailPointsFilterAdv,
  ]);

  const {
    ref: cyclistDetailRef,
    isExpanded: isCyclistDetailExpanded,
    setIsExpanded: setIsCyclistDetailExpanded,
    isCopying: isCyclistDetailCopying,
    isDownloading: isCyclistDetailDownloading,
    isTextCopying: isCyclistDetailTextCopying,
    handleCopyImage,
    handleDownloadImage,
    handleCopyText,
  } = useTableScreenshot<HTMLDivElement>();

  const leaderboard = useComputedStore((s) => s.leaderboard);
  const raceCategoryByName = useComputedStore((s) => s.raceCategoryByName);

  const raceTypeByName = useMemo(() => {
    const map: Record<string, string> = {};
    files?.carreras?.data?.forEach((row: any) => {
      const c = getVal(row, "Carrera")?.trim();
      const cat = getVal(row, "Categoría")?.trim();
      if (c && cat) {
        map[c] = cat;
        map[normalizeRaceName(c)] = cat;
      }
    });
    return map;
  }, [files?.carreras?.data]);

  const sortedDraftCyclistsGlobal = useMemo(() => {
    const draftCyclists = Object.keys(cyclistRoundMap).filter((c) => {
      const r = cyclistRoundMap[c];
      return r && r !== "-" && r !== "No draft";
    });
    return draftCyclists.sort((a, b) => {
      const ptsA = cyclistMetadata[a]?.puntosTotales || 0;
      const ptsB = cyclistMetadata[b]?.puntosTotales || 0;
      return ptsB - ptsA;
    });
  }, [cyclistRoundMap, cyclistMetadata]);

  const eqText = useMemo(() => {
    if (!selectedCyclistDetail) return "No elegido";
    const currentJugador = playerByCyclist[selectedCyclistDetail];
    if (currentJugador && currentJugador !== "No draft") {
      const draftRank = playerOrderMap[currentJugador] || DRAFT_RANK_MAP[currentJugador] || "-";
      const equipoStr = playerTeamMap[currentJugador] || currentJugador;
      return `${equipoStr} [#${draftRank}]`;
    }
    return "No elegido";
  }, [selectedCyclistDetail, playerByCyclist, playerOrderMap, playerTeamMap]);

  const allFilteredItems: CyclistDetailItem[] = useMemo(() => {
    if (!selectedCyclistDetail) return [];
    const currentJugador = playerByCyclist[selectedCyclistDetail] || "No draft";
    const ronda = cyclistRoundMap[selectedCyclistDetail] || "-";
    const ciclistaText = `${selectedCyclistDetail} <${ronda}>`;

    const playerEntry = leaderboard.find((p) => p.jugador === currentJugador);
    if (!playerEntry?.detalles) return [];

    return playerEntry.detalles
      .filter((d) => d.ciclista === selectedCyclistDetail)
      .map((d) => {
        const carrera = d.carrera || "";
        const categoria =
          raceCategoryByName?.[carrera] ||
          raceCategoryByName?.[normalizeRaceName(carrera)] ||
          raceTypeByName[carrera] ||
          raceTypeByName[normalizeRaceName(carrera)] ||
          "";
        return {
          ciclistaText,
          eqText,
          carrera,
          categoria,
          fecha: d.fecha || "",
          tipo: d.tipoResultado || "",
          etapa: d.etapa || "",
          pos: d.posicion !== undefined && d.posicion !== null ? String(d.posicion) : "",
          puntos: d.puntosObtenidos || 0,
        };
      });
  }, [selectedCyclistDetail, leaderboard, raceCategoryByName, raceTypeByName, playerByCyclist, cyclistRoundMap, eqText]);

  const { roundRank, globalRank } = useMemo(() => {
    if (!selectedCyclistDetail) {
      return {
        roundRank: { text: "-", tier: "none" as const },
        globalRank: { text: "-", tier: "none" as const },
      };
    }
    const ronda = cyclistRoundMap[selectedCyclistDetail] || "-";
    return {
      roundRank: computeRoundRank(selectedCyclistDetail, ronda, cyclistRoundMap, cyclistMetadata),
      globalRank: computeGlobalRank(selectedCyclistDetail, ronda, sortedDraftCyclistsGlobal),
    };
  }, [selectedCyclistDetail, cyclistRoundMap, cyclistMetadata, sortedDraftCyclistsGlobal]);

  const filteredItems = useMemo(
    () =>
      filterAndSortCyclistItems(allFilteredItems, {
        filterMode,
        dateRange,
        startDate,
        endDate,
        selectedMonth,
        selectedYear,
        categoryFilter: cyclistDetailCategoryFilter,
        typeFilter: cyclistDetailTypeFilter,
        posFilter: cyclistDetailPosFilter,
        pointsFilter: cyclistDetailPointsFilterAdv,
        sortCol: cyclistDetailSortCol,
        sortDir: cyclistDetailSortDir,
      }),
    [
      allFilteredItems,
      filterMode,
      dateRange,
      startDate,
      endDate,
      selectedMonth,
      selectedYear,
      cyclistDetailCategoryFilter,
      cyclistDetailTypeFilter,
      cyclistDetailPosFilter,
      cyclistDetailPointsFilterAdv,
      cyclistDetailSortCol,
      cyclistDetailSortDir,
    ]
  );

  const maxPointsInList = useMemo(
    () => Math.max(1, ...filteredItems.map((i) => i.puntos)),
    [filteredItems]
  );

  const filterOptionsCat = useMemo(
    () =>
      Array.from(new Set(allFilteredItems.map((i) => i.categoria).filter(Boolean)))
        .sort()
        .map((c) => ({ value: String(c), label: String(c) })),
    [allFilteredItems]
  );

  const filterOptionsType = useMemo(
    () =>
      Array.from(new Set(allFilteredItems.map((i) => i.tipo).filter(Boolean)))
        .sort()
        .map((t) => ({ value: String(t), label: String(t) })),
    [allFilteredItems]
  );

  const renderVirtualizedRow = useCallback(
    (item: CyclistDetailItem) => (
      <CyclistDetailTableRow item={item} maxPointsInList={maxPointsInList} />
    ),
    [maxPointsInList]
  );

  const meta = selectedCyclistDetail ? cyclistMetadata[selectedCyclistDetail] || EMPTY_META : EMPTY_META;

  return (
    <div className="space-y-8">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs relative">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/80 flex flex-col gap-2 rounded-t-2xl">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 whitespace-nowrap">
            <User className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            Detalle de Ciclista
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Busca un ciclista para ver todo su detalle de puntos a lo largo de la temporada.
          </p>
        </div>

        <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-4 items-center bg-slate-50/30 dark:bg-slate-900/40 relative z-[100]">
          <div className="relative w-full sm:w-96" onBlur={() => setTimeout(() => setIsDropdownOpen(false), 200)}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar ciclista..."
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all shadow-2xs"
              value={localSearch}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                setIsDropdownOpen(true);
                if (cyclistMetadata[e.target.value]) {
                  setSelectedCyclistDetail(e.target.value);
                  setCyclistDetailSortCol("fecha");
                  setCyclistDetailSortDir("asc");
                }
              }}
            />
            {isDropdownOpen && filteredCyclists.length > 0 && (
              <div className="absolute z-50 top-full left-0 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {filteredCyclists.map((c) => (
                  <div
                    key={c}
                    className="px-4 py-2 hover:bg-amber-50 dark:hover:bg-slate-800 cursor-pointer text-sm text-slate-700 dark:text-slate-200"
                    onClick={() => {
                      setLocalSearch(c);
                      setSelectedCyclistDetail(c);
                      setCyclistDetailSortCol("fecha");
                      setCyclistDetailSortDir("asc");
                      setIsDropdownOpen(false);
                    }}
                  >
                    {c}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {selectedCyclistDetail && (
          <div
            className={cn(
              "p-4 sm:p-6 flex flex-col gap-5 relative",
              isCyclistDetailExpanded &&
                "fixed inset-4 z-50 overflow-y-auto max-h-none shadow-2xl p-6 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl"
            )}
            ref={cyclistDetailRef}
          >
            {isCyclistDetailExpanded && (
              <Button
                variant="outline"
                onClick={() => setIsCyclistDetailExpanded(false)}
                className="fixed top-8 right-8 p-3 bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 border-transparent rounded-full shadow-2xl z-[60] copy-button-ignore hover:bg-slate-800 dark:hover:bg-amber-300 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </Button>
            )}
            {!isCyclistDetailExpanded && (
              <div className="flex flex-wrap justify-end w-full copy-button-ignore">
                <ExportToolbar
                  isExpanded={isCyclistDetailExpanded}
                  onExpand={() => setIsCyclistDetailExpanded(!isCyclistDetailExpanded)}
                  onCopyImage={() => handleCopyImage({ fileName: `detalle_${selectedCyclistDetail}.png` })}
                  isImageCopying={isCyclistDetailCopying}
                  onDownloadImage={() => handleDownloadImage({ fileName: `detalle_${selectedCyclistDetail}.png` })}
                  onCopyText={handleCopyText}
                  isTextCopying={isCyclistDetailTextCopying}
                  textCopyLabel="Texto"
                  useClipboardIconForText={true}
                />
              </div>
            )}

            <CyclistProfileCard
              ciclista={selectedCyclistDetail}
              meta={meta}
              eqText={eqText}
              roundRank={roundRank}
              globalRank={globalRank}
            />

            <CyclistDetailFilters
              filterMode={filterMode}
              setFilterMode={setFilterMode}
              dateRange={dateRange}
              setDateRange={setDateRange}
              startDate={startDate}
              setStartDate={setStartDate}
              endDate={endDate}
              setEndDate={setEndDate}
              selectedMonth={selectedMonth}
              setSelectedMonth={setSelectedMonth}
              selectedYear={selectedYear}
              setSelectedYear={setSelectedYear}
              filterOptionsCat={filterOptionsCat}
              categoryFilter={cyclistDetailCategoryFilter}
              setCategoryFilter={setCyclistDetailCategoryFilter}
              filterOptionsType={filterOptionsType}
              typeFilter={cyclistDetailTypeFilter}
              setTypeFilter={setCyclistDetailTypeFilter}
              localPosFilter={localPosFilter}
              setLocalPosFilter={setLocalPosFilter}
              localPointsFilterAdv={localPointsFilterAdv}
              setLocalPointsFilterAdv={setLocalPointsFilterAdv}
              onResetFilters={handleResetFilters}
            />

            <div
              ref={tableScrollRef}
              className={cn(
                "table-responsive-wrapper min-h-[300px] w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg relative",
                isCyclistDetailCopying || isCyclistDetailDownloading ? "" : "max-h-[60vh] overflow-auto"
              )}
            >
              <table className="w-full text-sm text-left table-fixed min-w-[900px]">
                <thead className="text-xs text-slate-500 dark:text-slate-400 uppercase bg-slate-100/90 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10 backdrop-blur-sm">
                  <tr>
                    <th className="px-4 py-3 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700/70 w-44" onClick={() => handleSort("ciclistaText")}>
                      Ciclista {cyclistDetailSortCol === "ciclistaText" && (cyclistDetailSortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-4 py-3 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700/70 w-36" onClick={() => handleSort("eqText")}>
                      Equipo {cyclistDetailSortCol === "eqText" && (cyclistDetailSortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-4 py-3 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700/70 w-24" onClick={() => handleSort("fecha")}>
                      Fecha {cyclistDetailSortCol === "fecha" && (cyclistDetailSortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-4 py-3 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700/70 w-52" onClick={() => handleSort("carrera")}>
                      Carrera {cyclistDetailSortCol === "carrera" && (cyclistDetailSortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-4 py-3 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700/70 w-24" onClick={() => handleSort("categoria")}>
                      Categoría {cyclistDetailSortCol === "categoria" && (cyclistDetailSortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-4 py-3 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700/70 w-24" onClick={() => handleSort("tipo")}>
                      Tipo {cyclistDetailSortCol === "tipo" && (cyclistDetailSortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-4 py-3 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700/70 w-20 text-center" onClick={() => handleSort("etapa")}>
                      Etapa {cyclistDetailSortCol === "etapa" && (cyclistDetailSortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-4 py-3 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700/70 w-20 text-center" onClick={() => handleSort("pos")}>
                      Posición {cyclistDetailSortCol === "pos" && (cyclistDetailSortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th className="px-4 py-3 cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700/70 w-24 text-right" onClick={() => handleSort("puntos")}>
                      Puntos {cyclistDetailSortCol === "puntos" && (cyclistDetailSortDir === "asc" ? "↑" : "↓")}
                    </th>
                  </tr>
                </thead>
                {filteredItems.length === 0 ? (
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr>
                      <td colSpan={9} className="p-0">
                        <EmptyState
                          icon={Database}
                          title="Sin resultados"
                          description="No hay resultados con estos filtros."
                          className="border-none rounded-none bg-transparent min-h-[250px]"
                        />
                      </td>
                    </tr>
                  </tbody>
                ) : isCyclistDetailCopying || isCyclistDetailDownloading ? (
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredItems.map((it, idx) => (
                      <CyclistDetailTableRow key={idx} item={it} maxPointsInList={maxPointsInList} />
                    ))}
                  </tbody>
                ) : (
                  <VirtualizedTableBody
                    scrollElementRef={tableScrollRef}
                    items={filteredItems}
                    colSpan={9}
                    estimateSize={40}
                    renderRow={renderVirtualizedRow}
                  />
                )}
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
