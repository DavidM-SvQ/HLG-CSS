import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  FilterX,
  Ghost,
  HelpCircle,
  Maximize2,
  Minimize2,
  Search,
  Wand2,
} from "lucide-react";
import { cn } from "../../../../lib/utils";
import { Sheet, SheetContent, SheetTrigger } from "../../../ui/sheet";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { SortableHeader } from "../../../ui/SortableHeader";
import { MetricExplanationBox } from "../strategy/MetricExplanationBox";
import {
  useIsMyTeam,
  MY_TEAM_ROW_CLASS,
} from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";
import { normalizeStr } from "../../../../lib/data-processing";
import {
  useTableSort,
  compareNumbers,
  compareStrings,
} from "../../../../hooks/useTableSort";

type RosterSortKey =
  | "pickNumber"
  | "teamName"
  | "roundNum"
  | "ghost"
  | "ghostPoints"
  | "original"
  | "originalPoints"
  | "diff";

const ROSTER_ASC_KEYS: readonly RosterSortKey[] = [
  "pickNumber",
  "teamName",
  "roundNum",
  "ghost",
  "original",
];

type GradeFilter = "all" | "perfect" | "acceptable" | "missed";

interface GhostDraftRosterTableProps {
  flatRows: any[];
  mode?: "puntos" | "rondas";
  season?: string;
  effectiveRoundLimit?: number;
  includeFreeAgents?: boolean;
  onSimulateOpportunity?: (
    jugador: string,
    pickNumber: number,
    replacementCyclist: string
  ) => void;
}

export const GhostDraftRosterTable: React.FC<GhostDraftRosterTableProps> = ({
  flatRows,
  mode = "puntos",
  season = "2026",
  effectiveRoundLimit,
  includeFreeAgents = true,
  onSimulateOpportunity,
}) => {
  const isMyTeamFn = useIsMyTeam();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCopyingText, setIsCopyingText] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>("all");
  const [roundFilter, setRoundFilter] = useState<string>("all");

  const sort = useTableSort<RosterSortKey>(
    "pickNumber",
    "asc",
    ROSTER_ASC_KEYS
  );

  const availableRounds = useMemo(() => {
    const set = new Set<number>();
    flatRows.forEach((r) => {
      const n = Number(r.round);
      if (Number.isFinite(n) && n > 0) set.add(n);
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [flatRows]);

  const filteredAndSortedRows = useMemo(() => {
    const q = normalizeStr(searchQuery);
    const filtered = flatRows.filter((row) => {
      if (gradeFilter !== "all" && row.grade !== gradeFilter) return false;
      if (roundFilter !== "all" && String(Number(row.round)) !== roundFilter) {
        return false;
      }
      if (q) {
        const hay = normalizeStr(
          `${row.teamName} ${row.ghost} ${row.original} R${row.round}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = sort.sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sort.sortKey) {
        case "pickNumber":
          cmp = compareNumbers(a.pickNumber, b.pickNumber);
          break;
        case "teamName":
          cmp = compareStrings(a.teamName, b.teamName);
          break;
        case "roundNum":
          cmp = compareNumbers(a.roundNum ?? Number(a.round), b.roundNum ?? Number(b.round));
          break;
        case "ghost":
          cmp = compareStrings(a.ghost, b.ghost);
          break;
        case "ghostPoints":
          cmp = compareNumbers(a.ghostPoints, b.ghostPoints);
          break;
        case "original":
          cmp = compareStrings(a.original, b.original);
          break;
        case "originalPoints":
          cmp = compareNumbers(a.originalPoints, b.originalPoints);
          break;
        case "diff":
          cmp = compareNumbers(a.diff, b.diff);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(a.pickNumber, b.pickNumber);
    });
  }, [flatRows, searchQuery, gradeFilter, roundFilter, sort.sortKey, sort.sortDir]);

  const maxRowDiff = useMemo(
    () =>
      Math.max(...flatRows.map((r) => Math.max(0, r.diff || 0)), 1000),
    [flatRows]
  );

  const hasLocalFilters =
    searchQuery.trim() !== "" || gradeFilter !== "all" || roundFilter !== "all";

  const handleCopyText = async () => {
    if (!filteredAndSortedRows.length) return;
    try {
      setIsCopyingText(true);
      const headers = [
        "Elec.",
        "Equipo",
        "Orden",
        "Ronda",
        "C. Fantasma",
        "Pts Fant.",
        "C. Elegido",
        "Pts Eleg.",
        "Dif.",
        "Nota",
      ];
      const rows = filteredAndSortedRows.map((r: any) =>
        [
          `#${r.pickNumber}`,
          r.teamName,
          `#${r.orderDraft}`,
          `R${r.round}`,
          r.ghostIsFreeAgent ? `${r.ghost} [Libre]` : r.ghost,
          r.ghostPoints,
          r.original,
          r.originalPoints,
          r.diff > 0 ? `+${r.diff}` : r.diff,
          r.grade === "perfect" ? "🎯" : r.grade === "acceptable" ? "📉" : "☠️",
        ].join("\t")
      );
      await navigator.clipboard.writeText(
        [headers.join("\t"), ...rows].join("\n")
      );
      toast.success("Auditoría de elecciones copiada al portapapeles");
    } catch {
      toast.error("No se pudo copiar la tabla");
    } finally {
      setTimeout(() => setIsCopyingText(false), 1200);
    }
  };

  return (
    <ReportCard
      title="Auditoría de Elecciones del Draft"
      subtitle={`${filteredAndSortedRows.length} de ${flatRows.length} elecciones · ${
        mode === "rondas" ? "Por rondas" : "Por puntos"
      }${effectiveRoundLimit ? ` · Hasta R${effectiveRoundLimit}` : ""}`}
      icon={<Ghost className="w-5 h-5" />}
      className={cn(
        isExpanded
          ? "fixed inset-4 z-[200] max-h-none overflow-auto shadow-2xl"
          : ""
      )}
      bodyClassName="p-0 sm:p-0 overflow-x-auto"
      filename={`draft-fantasma-elecciones-${mode}-${season}`}
      headerExtra={
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="copy-button-ignore h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300 hover:border-amber-300 dark:hover:border-amber-400/40 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          title={isExpanded ? "Salir de pantalla completa" : "Ampliar tabla"}
        >
          {isExpanded ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">
            {isExpanded ? "Reducir" : "Ampliar"}
          </span>
        </button>
      }
      toolbarProps={{
        onCopyText: handleCopyText,
        isTextCopying: isCopyingText,
      }}
    >
      <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-slate-100 dark:border-[#262c38] space-y-3">
        <MetricExplanationBox
          meaning="Desglose pick a pick enfrentando al ciclista que eligió cada mánager contra el Ciclista Fantasma que seguía disponible en ese momento."
          formula="🎯 Elección exacta (0 pts perdidos) · 📉 Aceptable (≤ 500 pts) · ☠️ Mejorable (> 500 pts; pulsa «¿Qué si...?» para simular alternativas)."
        />

        {/* Inline quick filter toolbar — ignored during screenshot capture */}
        <div className="copy-button-ignore flex flex-wrap items-center gap-2.5 pt-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar ciclista o equipo..."
              className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-slate-50 dark:bg-[#15181e] text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
            />
          </div>

          {/* Grade Filter Segmented Control */}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-slate-100/80 dark:bg-[#15181e] p-0.5">
            {(
              [
                { id: "all", label: "Todas" },
                { id: "perfect", label: "🎯 Perfectas" },
                { id: "acceptable", label: "📉 Aceptables" },
                { id: "missed", label: "☠️ Mejorables" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGradeFilter(opt.id)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  gradeFilter === opt.id
                    ? "bg-white dark:bg-[#262c38] text-slate-900 dark:text-amber-300 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Specific Round Filter */}
          {availableRounds.length > 1 && (
            <select
              value={roundFilter}
              onChange={(e) => setRoundFilter(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-slate-50 dark:bg-[#15181e] px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
            >
              <option value="all">Todas las rondas</option>
              {availableRounds.map((r) => (
                <option key={r} value={String(r)}>
                  Ronda {r}
                </option>
              ))}
            </select>
          )}

          {hasLocalFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setGradeFilter("all");
                setRoundFilter("all");
              }}
              className="h-8 px-2.5 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              Limpiar
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[920px]">
          <thead className="text-[11px] text-slate-500 dark:text-slate-400 uppercase font-bold bg-slate-50/80 dark:bg-[#21252f]/80 border-b border-slate-200 dark:border-[#2f3644] sticky top-0 z-10 backdrop-blur-sm">
            <tr>
              <SortableHeader
                label="Elec."
                sortKey="pickNumber"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="center"
                className="px-3 py-3 w-16 whitespace-nowrap"
                meaning="Número global de turno dentro del Draft completo."
              />
              <SortableHeader
                label="Equipo"
                sortKey="teamName"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                className="px-4 py-3 whitespace-nowrap"
                meaning="Equipo fantasy que realizó la elección y su orden de Draft."
              />
              <SortableHeader
                label="Ronda"
                sortKey="roundNum"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="center"
                className="px-3 py-3 w-16 whitespace-nowrap"
                meaning="Ronda del Draft en la que se efectuó la selección."
              />
              <SortableHeader
                label="Ciclista Fantasma"
                sortKey="ghost"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                className="px-4 py-3 bg-amber-50/50 dark:bg-amber-400/5 text-amber-800 dark:text-amber-300 whitespace-nowrap"
                meaning={
                  includeFreeAgents
                    ? "Mejor ciclista libre disponible en ese turno (incluye Agentes Libres No draft)."
                    : "Mejor ciclista drafteado disponible en ese turno (excluye Agentes Libres)."
                }
              />
              <SortableHeader
                label="Pts Fant."
                sortKey="ghostPoints"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="right"
                className="px-3 py-3 bg-amber-50/50 dark:bg-amber-400/5 text-amber-800 dark:text-amber-300 whitespace-nowrap"
                meaning="Puntos totales acumulados esta temporada por el Ciclista Fantasma."
              />
              <SortableHeader
                label="Ciclista Elegido"
                sortKey="original"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                className="px-4 py-3 whitespace-nowrap"
                meaning="Corredor realmente elegido por el mánager en ese turno."
              />
              <SortableHeader
                label="Pts Eleg."
                sortKey="originalPoints"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="right"
                className="px-3 py-3 whitespace-nowrap"
                meaning="Puntos totales obtenidos esta temporada por el ciclista elegido."
              />
              <SortableHeader
                label="Dif. Puntos"
                sortKey="diff"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={sort.toggleSort}
                align="right"
                className="px-4 py-3 whitespace-nowrap"
                meaning="Diferencia entre el Ciclista Fantasma y el corredor realmente elegido."
                formula="Pts Fantasma − Pts Elegido"
              />
              <th className="px-3 py-3 w-24 text-center whitespace-nowrap">
                Nota
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-[#262c38]">
            {filteredAndSortedRows.map((row: any) => {
              const cleanName =
                typeof row.teamName === "string"
                  ? row.teamName.replace(/ \[.*\]$/, "").trim()
                  : undefined;
              const isMyTeam = isMyTeamFn(cleanName, row.teamName, row.jugador);
              const barPct = Math.min(
                100,
                Math.max(0, ((row.diff || 0) / maxRowDiff) * 100)
              );

              return (
                <tr
                  key={`${row.jugador}-${row.pickNumber}`}
                  className={cn(
                    "transition-colors",
                    isMyTeam
                      ? MY_TEAM_ROW_CLASS
                      : "hover:bg-slate-50/80 dark:hover:bg-[#21252f]/60"
                  )}
                >
                  <td className="px-3 py-3 text-center">
                    <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-1.5 rounded-md bg-slate-100 dark:bg-[#262c38] text-slate-600 dark:text-slate-300 font-mono text-xs font-bold tabular-nums">
                      #{row.pickNumber}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isMyTeam && <MyTeamBadge compact />}
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {row.teamName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
                        [#{row.orderDraft}]
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-3 text-center">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100/80 dark:bg-[#262c38] font-mono text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                      R{row.round}
                    </span>
                  </td>

                  <td
                    className={cn(
                      "px-4 py-3",
                      !isMyTeam && "bg-amber-50/35 dark:bg-amber-400/5"
                    )}
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 shrink-0" />
                      <span className="font-bold text-slate-900 dark:text-amber-200">
                        {row.ghost}
                      </span>
                      {row.ghostIsFreeAgent && (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                          Libre
                        </span>
                      )}
                    </div>
                  </td>

                  <td
                    className={cn(
                      "px-3 py-3 text-right font-mono tabular-nums font-bold text-amber-800 dark:text-amber-300",
                      !isMyTeam && "bg-amber-50/35 dark:bg-amber-400/5"
                    )}
                  >
                    {row.ghostPoints.toLocaleString()}
                  </td>

                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                    {row.original}
                  </td>

                  <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {row.originalPoints.toLocaleString()}
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="hidden sm:flex w-16 h-1.5 bg-slate-100 dark:bg-[#262c38] rounded-full overflow-hidden justify-end">
                        {row.diff > 0 && (
                          <div
                            className="h-full bg-rose-500/80 dark:bg-rose-400/80 rounded-full"
                            style={{ width: `${barPct}%` }}
                          />
                        )}
                      </div>
                      <span
                        className={cn(
                          "font-mono tabular-nums text-xs font-bold min-w-[52px] text-right",
                          row.diff > 0
                            ? "text-rose-600 dark:text-rose-400"
                            : row.diff < 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-slate-400 dark:text-slate-500"
                        )}
                      >
                        {row.diff > 0 ? "+" : ""}
                        {row.diff.toLocaleString()}
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-3 text-center">
                    {row.grade === "perfect" ? (
                      <span
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-base"
                        title="Elección perfecta"
                      >
                        🎯
                      </span>
                    ) : row.grade === "acceptable" ? (
                      <span
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-400/15 text-base"
                        title="Elección aceptable (≤ 500 pts de diferencia)"
                      >
                        📉
                      </span>
                    ) : (
                      <Sheet>
                        <SheetTrigger className="inline-flex flex-col items-center justify-center cursor-pointer hover:bg-rose-50 dark:hover:bg-rose-500/15 px-2 py-1 rounded-lg transition-colors group border-none outline-none focus:ring-2 focus:ring-amber-400/50">
                          <span
                            className="text-base leading-none"
                            title="Mala elección - Pulsa para ver mejores alternativas"
                          >
                            ☠️
                          </span>
                          <span className="copy-button-ignore text-[9px] font-bold text-slate-400 dark:text-slate-500 group-hover:text-amber-700 dark:group-hover:text-amber-300 flex items-center gap-0.5 mt-0.5 uppercase tracking-wider whitespace-nowrap">
                            ¿Qué si...?
                            <HelpCircle className="w-2.5 h-2.5" />
                          </span>
                        </SheetTrigger>
                        <SheetContent className="sm:max-w-md w-full p-0 overflow-hidden flex flex-col">
                          <div className="bg-slate-50 dark:bg-[#21252f] border-b border-slate-200 dark:border-[#2f3644] px-5 py-6 shrink-0">
                            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 text-xs font-bold uppercase tracking-wider mb-1">
                              <Wand2 className="w-3.5 h-3.5" />
                              Alternativas disponibles
                            </div>
                            <h4 className="font-bold text-slate-900 dark:text-slate-50 text-lg">
                              Simulador "¿Y si...?"
                            </h4>
                            <p className="text-slate-600 dark:text-slate-400 text-sm mt-2 leading-relaxed">
                              En la elección{" "}
                              <strong className="font-mono text-slate-900 dark:text-slate-100">
                                #{row.pickNumber} (R{row.round})
                              </strong>
                              , en lugar de{" "}
                              <strong className="text-slate-900 dark:text-white">
                                {row.original}
                              </strong>{" "}
                              ({row.originalPoints.toLocaleString()} pts),
                              podrías haber elegido a:
                            </p>
                          </div>
                          <div className="bg-white dark:bg-[#1a1d24] flex-1 overflow-y-auto">
                            {row.missedOpportunities &&
                            row.missedOpportunities.length > 0 ? (
                              <div className="divide-y divide-slate-100 dark:divide-[#262c38] pb-8">
                                {row.missedOpportunities.map(
                                  (mo: any, i: number) => (
                                    <div
                                      key={i}
                                      className="px-5 py-4 hover:bg-slate-50 dark:hover:bg-[#21252f]/60 flex items-center justify-between gap-3 transition-colors"
                                    >
                                      <div className="flex flex-col min-w-0">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                            {mo.name}
                                          </span>
                                          {mo.isFreeAgent && (
                                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
                                              Libre
                                            </span>
                                          )}
                                        </div>
                                        <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                          {mo.isFreeAgent ? (
                                            <>
                                              Agente Libre (
                                              <strong className="text-emerald-700 dark:text-emerald-300">
                                                No draft
                                              </strong>
                                              )
                                            </>
                                          ) : (
                                            <>
                                              Elegido en{" "}
                                              <strong className="font-mono text-slate-700 dark:text-slate-200">
                                                #{mo.pickedAtPick}
                                              </strong>{" "}
                                              (R{mo.pickedAtRound}) por{" "}
                                              <strong className="text-slate-700 dark:text-slate-200 truncate inline-block max-w-[130px] align-bottom">
                                                {mo.pickedBy}
                                              </strong>
                                            </>
                                          )}
                                        </span>
                                      </div>
                                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-sm font-bold text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                                            {mo.points.toLocaleString()} pts
                                          </span>
                                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 rounded font-mono tabular-nums">
                                            +
                                            {(
                                              mo.points - row.originalPoints
                                            ).toLocaleString()}
                                          </span>
                                        </div>
                                        {onSimulateOpportunity && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onSimulateOpportunity(
                                                row.jugador,
                                                row.pickNumber,
                                                mo.name
                                              )
                                            }
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-400/15 border border-amber-300/80 dark:border-amber-400/35 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-400/25 transition-colors cursor-pointer"
                                          >
                                            <Wand2 className="w-3 h-3" />
                                            Simular cambio
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  )
                                )}
                              </div>
                            ) : (
                              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400 flex flex-col items-center justify-center gap-3 h-full pb-20">
                                <span className="text-5xl">🤯</span>
                                <span className="text-base mt-2">
                                  No había mejores opciones disponibles
                                </span>
                              </div>
                            )}
                          </div>
                        </SheetContent>
                      </Sheet>
                    )}
                  </td>
                </tr>
              );
            })}

            {filteredAndSortedRows.length === 0 && (
              <tr>
                <td colSpan={9} className="p-0">
                  <EmptyState
                    icon={Ghost}
                    title="Sin selecciones"
                    description="No hay selecciones que coincidan con los filtros activos."
                    className="border-none rounded-none bg-transparent min-h-[240px]"
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </ReportCard>
  );
};
