import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Award,
  Calendar,
  Compass,
  FilterX,
  Radar,
  Search,
  Sparkles,
  Trophy,
  Wand2,
} from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { MetricKpiCard } from "../../../ui/MetricKpiCard";
import { EmptyState } from "../../../ui/EmptyState";
import { SortableHeader } from "../../../ui/SortableHeader";
import { MetricExplanationBox } from "../strategy/MetricExplanationBox";
import { cn } from "../../../../lib/utils";
import { getFlagEmoji, normalizeStr } from "../../../../lib/data-processing";
import {
  useTableSort,
  compareNumbers,
  compareStrings,
} from "../../../../hooks/useTableSort";
import {
  RADAR_SPECIALTY_LABELS,
  SPANISH_MONTHS,
  type FreeAgentRow,
  type MonthlyFreeAgentLeader,
  type RadarSpecialtyKey,
  type SpecialtyFreeAgentSummary,
  type VirtualNoDraftTeamSummary,
} from "../hooks/useFreeAgentsAndWhatIfData";

interface FreeAgentsRadarPanelProps {
  season: string;
  seasonYear: number;
  freeAgents: FreeAgentRow[];
  totalFreeAgentPoints: number;
  monthlyLeaders: MonthlyFreeAgentLeader[];
  specialtySummaries: SpecialtyFreeAgentSummary[];
  virtualTeam: VirtualNoDraftTeamSummary;
  availableMonths: number[];
  availableCategories: string[];
  onSimulateCyclist: (cyclistName: string) => void;
}

type RadarSortKey =
  | "ciclista"
  | "age"
  | "victorias"
  | "carreras"
  | "dias"
  | "ppc"
  | "ppd"
  | "puntos";

const RADAR_ASC_KEYS: readonly RadarSortKey[] = ["ciclista", "age"];

export const FreeAgentsRadarPanel: React.FC<FreeAgentsRadarPanelProps> = ({
  season,
  seasonYear,
  freeAgents,
  totalFreeAgentPoints,
  monthlyLeaders,
  specialtySummaries,
  virtualTeam,
  availableMonths,
  availableCategories,
  onSimulateCyclist,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [ageFilter, setAgeFilter] = useState<"all" | "u23" | "u25">("all");
  const [specialtyFilter, setSpecialtyFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [topLimit, setTopLimit] = useState<number>(30);
  const [isCopyingText, setIsCopyingText] = useState(false);

  const sort = useTableSort<RadarSortKey>("puntos", "desc", RADAR_ASC_KEYS);

  const topMvp = freeAgents[0] || null;
  const topU23 = useMemo(
    () => freeAgents.find((fa) => fa.isU23) || null,
    [freeAgents]
  );
  const topU25Fallback = useMemo(
    () => topU23 || freeAgents.find((fa) => fa.isU25) || null,
    [freeAgents, topU23]
  );

  // Compute filtered rows dynamically (recomputing points/wins/races for selected month/specialty/category)
  const filteredRows = useMemo(() => {
    const q = normalizeStr(searchQuery);
    const hasDetailFilter =
      monthFilter !== "all" ||
      specialtyFilter !== "all" ||
      categoryFilter !== "all";
    const monthNum = monthFilter === "all" ? null : Number(monthFilter);

    const rows = freeAgents
      .filter((fa) => {
        if (ageFilter === "u23" && !fa.isU23) return false;
        if (ageFilter === "u25" && !fa.isU25) return false;
        if (q) {
          const hay = normalizeStr(`${fa.name} ${fa.equipoBreve} ${fa.pais}`);
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((fa) => {
        if (!hasDetailFilter) {
          return {
            ...fa,
            filteredPoints: fa.totalPoints,
            filteredVictorias: fa.victorias,
            filteredCarreras: fa.carrerasCount,
            filteredDias: fa.dias,
            filteredPpc: fa.ppc,
            filteredPpd: fa.ppd,
            filteredTopRace: fa.topRaceName,
            filteredTopRacePts: fa.topRacePoints,
          };
        }

        let pts = 0;
        let wins = 0;
        const races = new Set<string>();
        const racePts = new Map<string, number>();
        const raceDays = new Set<string>();
        let dias = 0;

        fa.details.forEach((d) => {
          if (monthNum !== null && d.month !== monthNum) return;
          if (specialtyFilter !== "all" && d.specialty !== specialtyFilter) return;
          if (categoryFilter !== "all" && d.category !== categoryFilter) return;

          pts += d.puntos;
          if (d.isWin) wins += 1;
          if (d.carrera) {
            races.add(d.carrera);
            racePts.set(d.carrera, (racePts.get(d.carrera) || 0) + d.puntos);
            if (!raceDays.has(d.carrera)) {
              raceDays.add(d.carrera);
              dias += d.dias;
            }
          }
        });

        let bestRace = "";
        let bestRacePts = 0;
        racePts.forEach((val, key) => {
          if (val > bestRacePts) {
            bestRacePts = val;
            bestRace = key;
          }
        });

        const carrCount = races.size;
        return {
          ...fa,
          filteredPoints: pts,
          filteredVictorias: wins,
          filteredCarreras: carrCount,
          filteredDias: dias,
          filteredPpc: carrCount > 0 ? pts / carrCount : 0,
          filteredPpd: dias > 0 ? pts / dias : 0,
          filteredTopRace: bestRace,
          filteredTopRacePts: bestRacePts,
        };
      })
      .filter((r) => r.filteredPoints > 0);

    const dir = sort.sortDir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      if (sort.sortKey === "age") {
        if (a.age === null && b.age !== null) return 1;
        if (b.age === null && a.age !== null) return -1;
      }
      let cmp = 0;
      switch (sort.sortKey) {
        case "ciclista":
          cmp = compareStrings(a.name, b.name);
          break;
        case "age":
          cmp = compareNumbers(a.age ?? 99, b.age ?? 99);
          break;
        case "victorias":
          cmp = compareNumbers(a.filteredVictorias, b.filteredVictorias);
          break;
        case "carreras":
          cmp = compareNumbers(a.filteredCarreras, b.filteredCarreras);
          break;
        case "dias":
          cmp = compareNumbers(a.filteredDias, b.filteredDias);
          break;
        case "ppc":
          cmp = compareNumbers(a.filteredPpc, b.filteredPpc);
          break;
        case "ppd":
          cmp = compareNumbers(a.filteredPpd, b.filteredPpd);
          break;
        case "puntos":
        default:
          cmp = compareNumbers(a.filteredPoints, b.filteredPoints);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(b.filteredPoints, a.filteredPoints);
    });

    return rows;
  }, [
    freeAgents,
    searchQuery,
    monthFilter,
    ageFilter,
    specialtyFilter,
    categoryFilter,
    sort.sortKey,
    sort.sortDir,
  ]);

  const displayedRows = useMemo(
    () => (topLimit > 0 ? filteredRows.slice(0, topLimit) : filteredRows),
    [filteredRows, topLimit]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    monthFilter !== "all" ||
    ageFilter !== "all" ||
    specialtyFilter !== "all" ||
    categoryFilter !== "all";

  const clearAllFilters = () => {
    setSearchQuery("");
    setMonthFilter("all");
    setAgeFilter("all");
    setSpecialtyFilter("all");
    setCategoryFilter("all");
  };

  const handleCopyText = async () => {
    try {
      setIsCopyingText(true);
      const filterDesc = [
        monthFilter !== "all" ? SPANISH_MONTHS[Number(monthFilter)] : null,
        ageFilter === "u23" ? "Sub-23" : ageFilter === "u25" ? "Sub-25" : null,
        specialtyFilter !== "all"
          ? RADAR_SPECIALTY_LABELS[specialtyFilter as RadarSpecialtyKey]
          : null,
        categoryFilter !== "all" ? `Cat. ${categoryFilter}` : null,
      ]
        .filter(Boolean)
        .join(" · ");

      const lines = [
        `📡 RADAR DE AGENTES LIBRES (NO DRAFT) — Temporada ${season}${
          filterDesc ? ` [${filterDesc}]` : ""
        }`,
        `Equipo Virtual No Draft (${virtualTeam.rosterSize} ciclistas): #${virtualTeam.virtualRank} en liga con ${virtualTeam.virtualPoints.toLocaleString()} pts`,
        "",
        ...displayedRows.map(
          (r, idx) =>
            `${idx + 1}. ${r.name}${r.age ? ` (${r.age}a)` : ""} — ${r.filteredPoints} pts | ${r.filteredVictorias} vic | ${r.filteredCarreras} carr.${
              r.filteredTopRace ? ` | Top: ${r.filteredTopRace} (${r.filteredTopRacePts})` : ""
            }`
        ),
      ];
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Radar de Agentes Libres copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el texto");
    } finally {
      setTimeout(() => setIsCopyingText(false), 1200);
    }
  };

  if (freeAgents.length === 0) {
    return (
      <EmptyState
        icon={Radar}
        title="Sin puntos de Agentes Libres"
        description="Todavía no hay ciclistas fuera del draft (No draft) con puntos registrados en esta temporada."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          variant="amber"
          icon={Award}
          title="MVP Agente Libre"
          badge={topMvp ? `${topMvp.totalPoints} pts` : undefined}
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {topMvp?.name || "—"}
            </span>
          }
          subtitle={
            topMvp
              ? `${topMvp.equipoBreve || "Sin equipo"}${
                  topMvp.age ? ` · ${topMvp.age} años` : ""
                } · ${topMvp.victorias} vic.`
              : "Mejor corredor sin elegir"
          }
        />
        <MetricKpiCard
          variant="blue"
          icon={Sparkles}
          title={topU23 ? "Joya Sub-23 Libre" : "Joya Sub-25 Libre"}
          badge={topU25Fallback ? `${topU25Fallback.totalPoints} pts` : undefined}
          value={
            <span className="truncate block font-bold text-base sm:text-lg">
              {topU25Fallback?.name || "Sin datos de edad"}
            </span>
          }
          subtitle={
            topU25Fallback
              ? `${topU25Fallback.age} años en ${seasonYear} · ${
                  topU25Fallback.equipoBreve || "-"
                }`
              : "Requiere columna Edad/Nacido"
          }
        />
        <MetricKpiCard
          variant="emerald"
          icon={Trophy}
          title='Equipo Virtual "No Draft"'
          value={`#${virtualTeam.virtualRank}`}
          unit={`/ ${virtualTeam.totalTeams}`}
          badge={`${virtualTeam.virtualPoints.toLocaleString()} pts`}
          subtitle={`Top ${virtualTeam.rosterSize} agentes libres en la clasificación real`}
        />
        <MetricKpiCard
          variant="purple"
          icon={Radar}
          title="Puntos Sin Dueño"
          value={totalFreeAgentPoints.toLocaleString()}
          unit="pts"
          badge={`${freeAgents.length} ciclistas`}
          subtitle="Total generado por corredores no drafteados"
        />
      </div>

      {/* Discovery Highlights: By Month & By Specialty */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Free Agent MVPs */}
        <div className="lg:col-span-6 bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                MVP Agente Libre por Mes
              </h4>
            </div>
            <span className="text-[11px] text-slate-400">
              Pulsa un mes para filtrar
            </span>
          </div>

          {monthlyLeaders.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              No hay fechas de carrera registradas para agrupar por mes.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {monthlyLeaders.map((m) => {
                const isSelected = monthFilter === String(m.month);
                return (
                  <button
                    key={m.month}
                    type="button"
                    onClick={() =>
                      setMonthFilter(isSelected ? "all" : String(m.month))
                    }
                    className={cn(
                      "p-2.5 rounded-xl border text-left transition-all cursor-pointer",
                      isSelected
                        ? "border-amber-400 bg-amber-50 dark:bg-amber-400/15 ring-2 ring-amber-400/50"
                        : "border-slate-200/80 dark:border-[#2f3644] bg-slate-50/50 dark:bg-[#15181e] hover:border-amber-300 dark:hover:border-amber-400/40"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {m.monthLabel.slice(0, 3)}
                      </span>
                      <span className="font-mono tabular-nums text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        {m.leaderPoints} pts
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate mt-1">
                      {m.leaderName}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">
                      {m.scoringCount} libres · {m.totalMonthPoints} pts
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Specialty Free Agent Leaders */}
        <div className="lg:col-span-6 bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Top Agentes Libres por Especialidad
              </h4>
            </div>
            <span className="text-[11px] text-slate-400">
              Pulsa un bloque para filtrar
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {specialtySummaries.map((spec) => {
              const isSelected = specialtyFilter === spec.specialty;
              return (
                <button
                  key={spec.specialty}
                  type="button"
                  onClick={() =>
                    setSpecialtyFilter(isSelected ? "all" : spec.specialty)
                  }
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all cursor-pointer",
                    isSelected
                      ? "border-sky-400 bg-sky-50/80 dark:bg-sky-500/15 ring-2 ring-sky-400/50"
                      : "border-slate-200/80 dark:border-[#2f3644] bg-slate-50/50 dark:bg-[#15181e] hover:border-sky-300 dark:hover:border-sky-400/40"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {spec.label}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums font-semibold text-slate-500 dark:text-slate-400">
                      {spec.totalPoints.toLocaleString()} pts
                    </span>
                  </div>
                  {spec.topCyclists.length === 0 ? (
                    <div className="text-[11px] text-slate-400 italic">
                      Sin puntos todavía
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {spec.topCyclists.map((c, idx) => (
                        <div
                          key={c.name}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="truncate text-slate-700 dark:text-slate-300">
                            <span className="font-mono text-slate-400 mr-1">
                              {idx + 1}.
                            </span>
                            {c.name}
                            {c.age !== null && c.age <= 23 && (
                              <span className="ml-1 text-[9px] font-bold text-sky-600 dark:text-sky-400">
                                U23
                              </span>
                            )}
                          </span>
                          <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 shrink-0">
                            {c.points}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Filterable Radar Table */}
      <ReportCard
        title="Radar Completo de Agentes Libres (No draft)"
        subtitle={`${filteredRows.length} ciclista(s) coinciden con los filtros activos. Pulsa "Simular" para probar su impacto en tu plantilla.`}
        icon={<Radar />}
        filename={`radar-agentes-libres-${season}`}
        toolbarProps={{
          onCopyText: handleCopyText,
          isTextCopying: isCopyingText,
        }}
        headerExtra={
          <div className="flex flex-wrap items-center gap-2 copy-button-ignore">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "u23", label: "Sub-23" },
                  { id: "u25", label: "Sub-25" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAgeFilter(opt.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                    ageFilter === opt.id
                      ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        }
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Detecta los mejores corredores que quedaron sin elegir en el Draft (No draft), filtrables por mes, franja joven Sub-23/Sub-25, especialidad y categoría oficial."
          formula="Al filtrar por Mes, Especialidad o Categoría, los puntos, victorias, carreras y medias (P/C, P/D) se recalculan estrictamente sobre las pruebas que cumplen el filtro."
        />

        {/* Inline Filter Strip */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/50 dark:bg-[#15181e]/60 flex flex-wrap items-center gap-2.5 copy-button-ignore">
          <div className="relative flex-1 min-w-[180px] max-w-[260px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar ciclista o equipo UCI..."
              className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            />
          </div>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filtrar por mes"
            className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">Todos los meses</option>
            {availableMonths.map((m) => (
              <option key={m} value={String(m)}>
                {SPANISH_MONTHS[m]}
              </option>
            ))}
          </select>

          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            aria-label="Filtrar por especialidad"
            className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">Todas las especialidades</option>
            {(
              Object.entries(RADAR_SPECIALTY_LABELS) as [
                RadarSpecialtyKey,
                string,
              ][]
            ).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          {availableCategories.length > 0 && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filtrar por categoría oficial"
              className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">Todas las categorías</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}

          <select
            value={topLimit}
            onChange={(e) => setTopLimit(Number(e.target.value))}
            aria-label="Límite de ciclistas"
            className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value={25}>Top 25</option>
            <option value={30}>Top 30</option>
            <option value={50}>Top 50</option>
            <option value={100}>Top 100</option>
            <option value={0}>Todos ({filteredRows.length})</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 inline-flex items-center gap-1 cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              Limpiar
            </button>
          )}
        </div>

        {displayedRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No hay agentes libres que coincidan con estos filtros.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                  <SortableHeader
                    label="Ciclista"
                    sortKey="ciclista"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as RadarSortKey)}
                    meaning="Corredor no elegido en el Draft junto a su bandera, escuadra UCI y distintivo joven."
                    formula="Todos los corredores cuya asignación en resultados es 'No draft'."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Edad"
                    sortKey="age"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as RadarSortKey)}
                    align="center"
                    meaning={`Edad del corredor en la temporada ${seasonYear}.`}
                    formula={`Edad oficial o (${seasonYear} − Año de nacimiento).`}
                    className="py-2.5 px-2"
                  />
                  <SortableHeader
                    label="Vic."
                    sortKey="victorias"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as RadarSortKey)}
                    align="right"
                    meaning="Victorias oficiales logradas por el corredor en el ámbito filtrado."
                    formula="Recuento de primeros puestos en etapas, generales finales y clásicas."
                    className="py-2.5 px-2.5"
                  />
                  <SortableHeader
                    label="Carr."
                    sortKey="carreras"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as RadarSortKey)}
                    align="right"
                    meaning="Carreras distintas en las que ha puntuado (o participado)."
                    formula="Número de pruebas distintas con puntos en el filtro activo."
                    className="py-2.5 px-2.5"
                  />
                  <SortableHeader
                    label="Días"
                    sortKey="dias"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as RadarSortKey)}
                    align="right"
                    meaning="Jornadas de competición acumuladas en el ámbito filtrado."
                    formula="Suma de días de duración de las carreras disputadas."
                    className="py-2.5 px-2.5"
                  />
                  <SortableHeader
                    label="P/C"
                    sortKey="ppc"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as RadarSortKey)}
                    align="right"
                    meaning="Puntos medios por carrera."
                    formula="Puntos filtrados ÷ Carreras."
                    className="py-2.5 px-2.5"
                  />
                  <SortableHeader
                    label="P/D"
                    sortKey="ppd"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as RadarSortKey)}
                    align="right"
                    meaning="Puntos medios por día de competición."
                    formula="Puntos filtrados ÷ Días."
                    className="py-2.5 px-2.5"
                  />
                  <th className="py-2.5 px-3">Mejor Carrera</th>
                  <SortableHeader
                    label="Puntos"
                    sortKey="puntos"
                    activeSortKey={sort.sortKey}
                    sortDirection={sort.sortDir}
                    onSort={(k) => sort.toggleSort(k as RadarSortKey)}
                    align="right"
                    meaning="Total de puntos obtenidos por este agente libre en el ámbito filtrado."
                    formula="Suma oficial de puntos en las pruebas coincidentes."
                    className="py-2.5 px-3"
                  />
                  <th className="py-2.5 pl-2 pr-4 text-right copy-button-ignore">
                    Simular
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38]">
                {displayedRows.map((row, idx) => (
                  <tr
                    key={row.name}
                    className="hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2 min-w-0">
                        {row.pais && (
                          <span className="text-sm shrink-0" aria-hidden="true">
                            {getFlagEmoji(row.pais)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {row.name}
                            </span>
                            {row.isU23 ? (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 shrink-0">
                                Sub-23
                              </span>
                            ) : row.isU25 ? (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300 shrink-0">
                                Sub-25
                              </span>
                            ) : null}
                          </div>
                          {row.equipoBreve && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {row.equipoBreve}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {row.age !== null ? `${row.age}` : "—"}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs">
                      {row.filteredVictorias > 0 ? (
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {row.filteredVictorias}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {row.filteredCarreras}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {row.filteredDias}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {row.filteredPpc.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {row.filteredPpd.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-xs whitespace-nowrap max-w-[190px]">
                      {row.filteredTopRace ? (
                        <div className="truncate">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {row.filteredTopRace}
                          </span>{" "}
                          <span className="font-mono tabular-nums text-slate-400">
                            ({row.filteredTopRacePts})
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-amber-700 dark:text-amber-300">
                      {row.filteredPoints.toLocaleString()}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right copy-button-ignore">
                      <button
                        type="button"
                        onClick={() => onSimulateCyclist(row.name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-400/15 border border-amber-300/80 dark:border-amber-400/35 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-400/25 transition-colors cursor-pointer whitespace-nowrap"
                        title={`Probar qué habría pasado si hubieras fichado a ${row.name}`}
                      >
                        <Wand2 className="w-3 h-3" />
                        ¿Y si...?
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ReportCard>
    </div>
  );
};
