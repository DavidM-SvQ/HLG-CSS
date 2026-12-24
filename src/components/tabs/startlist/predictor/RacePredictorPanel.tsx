import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  Trophy,
  Bike,
  Scale,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Search,
  Users,
} from "lucide-react";
import { cn } from "../../../../lib/utils";
import { formatNumberSpanish, normalizeStr } from "../../../../lib/data-processing";
import { copyTextToClipboard } from "../../../../lib/clipboard";
import { useDataStore } from "../../../../lib/stores/useDataStore";
import { useComputedStore } from "../../../../lib/stores/useComputedStore";
import { useShallow } from "zustand/react/shallow";
import { ReportCard } from "../../../ui/ReportCard";
import { MetricKpiCard } from "../../../ui/MetricKpiCard";
import { SortableHeader } from "../../../ui/SortableHeader";
import { useTableSort, compareNumbers, compareStrings } from "../../../../hooks/useTableSort";
import { MetricInfoHint } from "../../draft/strategy/MetricInfoHint";
import { MetricExplanationBox } from "../../draft/strategy/MetricExplanationBox";
import { useRacePredictorData } from "./useRacePredictorData";
import {
  useIsMyTeam,
  MY_TEAM_ROW_CLASS,
} from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";

interface RacePredictorPanelProps {
  publicStartlistRace: string;
  /** Optional slot rendered between the Team Favorites Ranking and the Top Projected Cyclists table (used for the Startlist Participants table). */
  startlistSlot?: React.ReactNode;
}

type TeamSortKey =
  | "equipo"
  | "starters"
  | "accum"
  | "xPts"
  | "range"
  | "winProb"
  | "topRider"
  | "confidence";

type CyclistSortKey =
  | "ciclista"
  | "equipo"
  | "ronda"
  | "races"
  | "globalAvg"
  | "form"
  | "xPts"
  | "source";

const TEAM_ASC_KEYS: readonly TeamSortKey[] = ["equipo", "topRider"];
const CYCLIST_ASC_KEYS: readonly CyclistSortKey[] = ["ciclista", "equipo", "ronda", "source"];

export const RacePredictorPanel: React.FC<RacePredictorPanelProps> = ({
  publicStartlistRace,
  startlistSlot,
}) => {
  const navigate = useNavigate();
  const files = useDataStore((s) => s.files);
  const isMyTeamFn = useIsMyTeam();
  const {
    leaderboard,
    cyclistMetadata,
    cyclistRoundMap,
    playerTeamMap,
    playerOrderMap,
    raceCategoryByName,
  } = useComputedStore(
    useShallow((s) => ({
      leaderboard: s.leaderboard,
      cyclistMetadata: s.cyclistMetadata,
      cyclistRoundMap: s.cyclistRoundMap,
      playerTeamMap: s.playerTeamMap,
      playerOrderMap: s.playerOrderMap,
      raceCategoryByName: s.raceCategoryByName,
    }))
  );

  const report = useRacePredictorData({
    publicStartlistRace,
    files,
    leaderboard,
    cyclistMetadata,
    cyclistRoundMap,
    playerTeamMap,
    playerOrderMap,
    raceCategoryByName,
  });

  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const [teamFilter, setTeamFilter] = useState<string>("Todos");
  const [cyclistQuery, setCyclistQuery] = useState<string>("");

  const teamSort = useTableSort<TeamSortKey>("xPts", "desc", TEAM_ASC_KEYS);
  const cyclistSort = useTableSort<CyclistSortKey>("xPts", "desc", CYCLIST_ASC_KEYS);

  const sortedTeams = useMemo(() => {
    const dir = teamSort.sortDir === "asc" ? 1 : -1;
    return [...report.teams].sort((a, b) => {
      let cmp = 0;
      switch (teamSort.sortKey) {
        case "equipo":
          cmp = compareStrings(a.equipoLabel, b.equipoLabel);
          break;
        case "starters":
          cmp = compareNumbers(a.startersCount, b.startersCount);
          break;
        case "accum":
          cmp = compareNumbers(a.seasonAccumPoints, b.seasonAccumPoints);
          break;
        case "xPts":
          cmp = compareNumbers(a.xPts, b.xPts);
          break;
        case "range":
          cmp = compareNumbers(a.rangeMax, b.rangeMax) || compareNumbers(a.rangeMin, b.rangeMin);
          break;
        case "winProb":
          cmp = compareNumbers(a.winProbPct, b.winProbPct);
          break;
        case "topRider":
          cmp =
            compareStrings(a.topRider?.ciclista, b.topRider?.ciclista) ||
            compareNumbers(a.topRider?.xPts ?? -1, b.topRider?.xPts ?? -1);
          break;
        case "confidence":
          cmp = compareNumbers(a.coveragePct, b.coveragePct);
          break;
      }
      return cmp * dir || compareNumbers(b.xPts, a.xPts);
    });
  }, [report.teams, teamSort.sortKey, teamSort.sortDir]);

  const filteredCyclists = useMemo(() => {
    const q = normalizeStr(cyclistQuery);
    const base = report.cyclists.filter((c) => {
      if (teamFilter !== "Todos" && c.equipoLabel !== teamFilter) return false;
      if (q) {
        const hay = normalizeStr(`${c.ciclista} ${c.equipoLabel} ${c.ronda} ${c.source}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = cyclistSort.sortDir === "asc" ? 1 : -1;
    const parseRonda = (r: string) => {
      const n = parseInt(r, 10);
      return Number.isNaN(n) ? 999 : n;
    };

    return [...base].sort((a, b) => {
      let cmp = 0;
      switch (cyclistSort.sortKey) {
        case "ciclista":
          cmp = compareStrings(a.ciclista, b.ciclista);
          break;
        case "equipo":
          cmp = compareStrings(a.equipoLabel, b.equipoLabel);
          break;
        case "ronda":
          cmp = compareNumbers(parseRonda(a.ronda), parseRonda(b.ronda));
          break;
        case "races":
          cmp = compareNumbers(a.priorRacesCount, b.priorRacesCount);
          break;
        case "globalAvg":
          cmp = compareNumbers(
            a.priorRacesCount > 0 ? a.globalAvg : -1,
            b.priorRacesCount > 0 ? b.globalAvg : -1
          );
          break;
        case "form":
          cmp = compareNumbers(a.formFactor, b.formFactor);
          break;
        case "xPts":
          cmp = compareNumbers(a.xPts, b.xPts);
          break;
        case "source":
          cmp =
            compareStrings(a.source, b.source) ||
            compareNumbers(a.sameCatRacesCount, b.sameCatRacesCount);
          break;
      }
      return cmp * dir || compareNumbers(b.xPts, a.xPts);
    });
  }, [report.cyclists, teamFilter, cyclistQuery, cyclistSort.sortKey, cyclistSort.sortDir]);

  const uniqueTeamOptions = useMemo(
    () => Array.from(new Set(report.cyclists.map((c) => c.equipoLabel))).sort(),
    [report.cyclists]
  );

  const handleCopyTeamsText = async () => {
    const lines = [
      `Previa xPts · ${report.raceName}${report.raceCategory ? ` (${report.raceCategory})` : ""}`,
      "",
      ...sortedTeams.map(
        (t, idx) =>
          `${idx + 1}. ${t.equipoLabel} — ${formatNumberSpanish(t.xPts)} xPts (${t.winProbPct}% victoria · ${t.startersCount} ciclistas · Acum: ${formatNumberSpanish(t.seasonAccumPoints)} pts · Horquilla ${t.rangeMin}-${t.rangeMax})`
      ),
    ];
    await copyTextToClipboard(
      lines.join("\n"),
      `previa-xpts-equipos-${report.raceName}.txt`
    );
  };

  const handleCopyCyclistsText = async () => {
    const lines = [
      `Top Ciclistas Proyectados (xPts) · ${report.raceName}`,
      "",
      ...filteredCyclists.slice(0, 30).map(
        (c, idx) =>
          `${idx + 1}. ${c.ciclista} (${c.equipoLabel}) — ${formatNumberSpanish(c.xPts)} xPts · Forma ×${c.formFactor.toFixed(2)} · ${c.source}`
      ),
    ];
    await copyTextToClipboard(
      lines.join("\n"),
      `previa-xpts-ciclistas-${report.raceName}.txt`
    );
  };

  if (report.totalStarters === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-8 text-center">
          <Sparkles className="w-7 h-7 text-amber-500 mx-auto mb-2.5 opacity-80" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Sin ciclistas drafteados para calcular xPts en esta startlist
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Cuando haya corredores de equipos de la liga cargados en la lista de salida, aquí aparecerán los puntos esperados (xPts) y el ranking de favoritos.
          </p>
        </div>
        {startlistSlot}
      </div>
    );
  }

  const favoriteTeam = report.teams[0];
  const starRider = report.cyclists[0];

  return (
    <div className="space-y-6">
      {/* 1. Top 4 Pre-Race KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          variant="amber"
          icon={Trophy}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Favorito (xPts)</span>
              <MetricInfoHint
                description="Equipo con mayor suma de puntos esperados (xPts) entre sus ciclistas convocados en esta startlist antes de empezar la carrera."
                align="left"
              />
            </span>
          }
          value={
            <span className="truncate block text-base sm:text-lg font-bold">
              {favoriteTeam?.equipoNombre || "—"}
            </span>
          }
          subtitle={
            favoriteTeam
              ? `${formatNumberSpanish(favoriteTeam.xPts)} xPts · ${favoriteTeam.winProbPct}% prob. victoria`
              : "Sin datos"
          }
        />

        <MetricKpiCard
          variant="purple"
          icon={Bike}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Estrella de la Previa</span>
              <MetricInfoHint description="Ciclista drafteado en la lista de salida con la proyección individual de xPts más alta para esta prueba." />
            </span>
          }
          value={
            <span className="truncate block text-base sm:text-lg font-bold">
              {starRider?.ciclista || "—"}
            </span>
          }
          subtitle={
            starRider
              ? `${formatNumberSpanish(starRider.xPts)} xPts · ${starRider.equipoNombre}`
              : "Sin datos"
          }
        />

        <MetricKpiCard
          variant="blue"
          icon={Scale}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Escala de la Carrera</span>
              <MetricInfoHint description="Multiplicador que ajusta el rendimiento histórico de cada ciclista al bote de puntos de esta categoría (p. ej. una Gran Vuelta proyecta mucho más que una 1.1)." />
            </span>
          }
          value={`×${report.categoryMultiplier.toFixed(2)}`}
          subtitle={`${report.raceCategory || "Sin cat."} · ${report.isStageRace ? "Por etapas" : "1 día"}${report.baremoPool > 0 ? ` · Bote ~${formatNumberSpanish(report.baremoPool)}` : ""}`}
        />

        <MetricKpiCard
          variant="emerald"
          icon={ShieldCheck}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Cobertura Histórica</span>
              <MetricInfoHint
                description="Porcentaje de ciclistas convocados que ya tienen carreras previas esta temporada (los debutantes se estiman según la media de su Ronda del Draft)."
                align="right"
              />
            </span>
          }
          value={`${report.historicalCoveragePct}%`}
          subtitle={`${report.totalStarters} corredores drafteados en salida`}
        />
      </div>

      {/* 2. Unified Team Favorites & Summary Table */}
      <ReportCard
        title={`Resumen y Favoritos por Equipo · ${report.raceName}`}
        subtitle="Convocados, puntos acumulados y proyección xPts. Pulsa una cabecera para ordenar o un equipo para ver sus ciclistas."
        icon={<Users />}
        filename={`previa-xpts-equipos-${report.raceName}`}
        toolbarProps={{ onCopyText: handleCopyTeamsText }}
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Unifica el resumen de participantes por equipo y el pronóstico previo: cuántos corredores lleva cada mánager, cuántos puntos acumulan esta temporada, sus xPts previstos, horquilla realista (P25–P75) y probabilidad de ganar la carrera."
          formula="xPts por ciclista = Base histórica (media en la misma categoría con contracción bayesiana hacia su media global ajustada por escala de categoría, o media de su Ronda Draft × 0,85 si debuta) × Factor de forma reciente (últimas 3 carreras, ×0,85 a ×1,20), calibrado al bote del baremo. Pasa el cursor sobre cada cabecera para ver el detalle."
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#21252f] border-b border-slate-200 dark:border-[#2f3644] text-slate-600 dark:text-slate-300 font-semibold">
                <th className="py-3 px-4 w-10">#</th>
                <SortableHeader
                  label="Equipo"
                  sortKey="equipo"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamSortKey)}
                  meaning="Nombre del equipo fantasy y su puesto de orden en el draft [#]."
                  formula="Listado de todos los equipos de la liga (excluyendo No draft)."
                  className="py-3 px-4"
                />
                <SortableHeader
                  label="Conv."
                  sortKey="starters"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamSortKey)}
                  align="right"
                  meaning="Número de ciclistas de la plantilla confirmados en la lista de salida de esta carrera."
                  formula="Recuento único de corredores asignados a este equipo en la startlist."
                  className="py-3 px-3"
                />
                <SortableHeader
                  label="Ptos Acum."
                  sortKey="accum"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamSortKey)}
                  align="right"
                  meaning="Puntos fantasy que suman esta temporada los ciclistas convocados antes de empezar esta prueba."
                  formula="Σ puntos previos en la temporada de los corredores alineados (excluyendo esta carrera)."
                  className="py-3 px-3 hidden sm:table-cell"
                />
                <SortableHeader
                  label="xPts"
                  sortKey="xPts"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamSortKey)}
                  align="right"
                  meaning="Puntos esperados (Expected Points) totales del equipo antes de la salida."
                  formula="Suma de los xPts individuales de sus convocados (Base histórica ajustada por categoría × Forma reciente, calibrada al bote del baremo)."
                  className="py-3 px-4"
                />
                <SortableHeader
                  label="Horquilla"
                  sortKey="range"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamSortKey)}
                  align="right"
                  meaning="Rango realista (percentil 25 a percentil 75) en el que se espera que termine la puntuación del equipo."
                  formula="xPts ± 0,67 × σ_equipo, donde σ_equipo = √(Σ σ_ciclista²) refleja la variabilidad histórica de sus convocados."
                  className="py-3 px-4 hidden md:table-cell"
                />
                <SortableHeader
                  label="Prob. Victoria"
                  sortKey="winProb"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamSortKey)}
                  meaning="Probabilidad estimada de que este equipo termine 1º en la clasificación fantasy de la carrera."
                  formula="Distribución softmax sobre la ventaja en xPts frente al favorito: exp((xPts − máx) / T) ÷ Σ exp, con suma total del 100%."
                  className="py-3 px-4 w-40"
                />
                <SortableHeader
                  label="Líder Proyectado"
                  sortKey="topRider"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamSortKey)}
                  meaning="Ciclista convocado con mayor proyección individual de xPts dentro de este equipo."
                  formula="Corredor del equipo con el valor máximo de xPts en la startlist."
                  className="py-3 px-4 hidden lg:table-cell"
                />
                <SortableHeader
                  label="Fiabilidad"
                  sortKey="confidence"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamSortKey)}
                  align="right"
                  meaning="Grado de confianza de la estimación según cuántos convocados ya tienen carreras previas esta temporada."
                  formula="Cobertura % = (Convocados con historial previo ÷ Total convocados) × 100. Alta ≥75%, Media 40–74%, Baja <40%."
                  className="py-3 px-3 hidden md:table-cell"
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262b36]">
              {sortedTeams.map((team, idx) => {
                const isExpanded = expandedTeam === team.jugador;
                const isMyTeam = isMyTeamFn(team.equipoNombre, team.equipoLabel, team.jugador);
                return (
                  <React.Fragment key={team.jugador}>
                    <tr
                      onClick={() =>
                        team.startersCount > 0 &&
                        setExpandedTeam(isExpanded ? null : team.jugador)
                      }
                      className={cn(
                        "transition-colors",
                        team.startersCount > 0
                          ? "hover:bg-slate-50/90 dark:hover:bg-[#242934]/70 cursor-pointer"
                          : "opacity-55",
                        isMyTeam && MY_TEAM_ROW_CLASS
                      )}
                    >
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          {team.startersCount > 0 ? (
                            isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                            )
                          ) : (
                            <span className="w-3.5" />
                          )}
                          <span>{idx + 1}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                        <span className="inline-flex items-center gap-1.5">
                          {isMyTeam && <MyTeamBadge compact />}
                          <span>{team.equipoLabel}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                        {team.startersCount}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                        {formatNumberSpanish(team.seasonAccumPoints)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-amber-700 dark:text-amber-300">
                        {formatNumberSpanish(team.xPts)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 hidden md:table-cell">
                        {team.startersCount > 0
                          ? `${team.rangeMin} – ${team.rangeMax}`
                          : "—"}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-100 dark:bg-[#2a303d] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-amber-500 dark:bg-amber-400 rounded-full transition-all"
                              style={{ width: `${Math.min(100, team.winProbPct * 2.2)}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-300 w-11 text-right">
                            {team.winProbPct.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 hidden lg:table-cell">
                        {team.topRider ? (
                          <span className="truncate block max-w-[200px]">
                            {team.topRider.ciclista}{" "}
                            <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">
                              ({formatNumberSpanish(team.topRider.xPts)})
                            </span>
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 px-3 text-right hidden md:table-cell">
                        <span
                          className={cn(
                            "text-xs font-semibold",
                            team.confidence === "Alta"
                              ? "text-emerald-700 dark:text-emerald-400"
                              : team.confidence === "Media"
                              ? "text-amber-700 dark:text-amber-400"
                              : "text-slate-400 dark:text-slate-500"
                          )}
                        >
                          {team.startersCount > 0 ? `${team.confidence} (${team.coveragePct}%)` : "Sin conv."}
                        </span>
                      </td>
                    </tr>

                    {/* Expanded team starter breakdown */}
                    {isExpanded && team.riders.length > 0 && (
                      <tr className="bg-slate-50/70 dark:bg-[#15181e]">
                        <td
                          colSpan={9}
                          className="px-4 sm:px-8 py-3 border-t border-slate-200/70 dark:border-[#2f3644]"
                        >
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2">
                              Desglose de convocados · {team.equipoLabel}
                            </p>
                            {team.riders.map((r) => (
                              <div
                                key={`${team.jugador}-${r.ciclista}`}
                                className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-slate-200/50 dark:border-[#262b36] last:border-b-0 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigate(
                                        `/cyclists?cyclistsSubTab=detalle&selected_cyclist=${encodeURIComponent(r.ciclista)}`
                                      );
                                    }}
                                    className="font-semibold text-slate-900 dark:text-slate-100 hover:text-amber-600 dark:hover:text-amber-400 hover:underline text-left cursor-pointer"
                                  >
                                    {r.ciclista}
                                  </button>
                                  <span className="text-slate-400 dark:text-slate-500">
                                    {r.ronda ? `R${r.ronda} · ` : ""}
                                    {r.source}
                                    {r.priorRacesCount > 0
                                      ? ` (${r.priorRacesCount} carr. · media ${r.globalAvg})`
                                      : " (Debut)"}
                                  </span>
                                </div>
                                <div className="flex items-center gap-4 font-mono tabular-nums">
                                  <span className="text-slate-500 dark:text-slate-400">
                                    Forma ×{r.formFactor.toFixed(2)}
                                  </span>
                                  <span className="font-bold text-amber-700 dark:text-amber-300">
                                    {formatNumberSpanish(r.xPts)} xPts
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </ReportCard>

      {/* 3. Startlist Participants Table Slot (Filters + Lista de Salida) */}
      {startlistSlot}

      {/* 4. Top Projected Cyclists in this Race */}
      <ReportCard
        title="Ciclistas con Mayor Proyección (xPts)"
        subtitle="Pulsa cualquier cabecera para ordenar o pasa el cursor sobre su texto para ver cómo se calcula."
        icon={<Bike />}
        filename={`previa-xpts-ciclistas-${report.raceName}`}
        toolbarProps={{ onCopyText: handleCopyCyclistsText }}
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Permite detectar qué corredores concretos concentran el peso de cada equipo en la previa y si llegan en racha positiva o fría."
          formula="Muestra las carreras previas disputadas, la media histórica por carrera, el factor de forma reciente (últimas 3 carreras frente a su media) y el origen del cálculo (Categoría exacta, Disciplina, Global o Base Ronda Draft para debutantes)."
        />

        {/* Filters bar */}
        <div className="px-5 py-3 border-b border-slate-200/80 dark:border-[#2f3644] bg-slate-50/50 dark:bg-[#15181e] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={cyclistQuery}
              onChange={(e) => setCyclistQuery(e.target.value)}
              placeholder="Filtrar ciclista o equipo..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-amber-500/30"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Equipo:
            </span>
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              aria-label="Filtrar por equipo"
              className="h-9 rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] px-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 outline-none"
            >
              <option value="Todos">Todos ({report.cyclists.length})</option>
              {uniqueTeamOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#21252f] border-b border-slate-200 dark:border-[#2f3644] text-slate-600 dark:text-slate-300 font-semibold">
                <th className="py-3 px-4 w-10">#</th>
                <SortableHeader
                  label="Ciclista"
                  sortKey="ciclista"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as CyclistSortKey)}
                  meaning="Nombre del corredor drafteado presente en la startlist. Pulsa sobre su nombre para abrir su ficha completa."
                  formula="Deduplicado por (mánager, ciclista) a partir de la startlist oficial."
                  className="py-3 px-4"
                />
                <SortableHeader
                  label="Equipo"
                  sortKey="equipo"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as CyclistSortKey)}
                  meaning="Equipo fantasy al que pertenece el ciclista y su orden de draft [#]."
                  formula="Cruce de la startlist con las elecciones del draft de la temporada."
                  className="py-3 px-4"
                />
                <SortableHeader
                  label="Ronda"
                  sortKey="ronda"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as CyclistSortKey)}
                  align="right"
                  meaning="Ronda del draft en la que fue elegido el ciclista (R1 = primeras estrellas)."
                  formula="Valor de la columna Ronda en el archivo de Elecciones; se usa además como base estadística si el corredor aún no ha debutado."
                  className="py-3 px-3 hidden sm:table-cell"
                />
                <SortableHeader
                  label="Carreras"
                  sortKey="races"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as CyclistSortKey)}
                  align="right"
                  meaning="Número de carreras previas disputadas por el ciclista esta temporada antes de esta prueba."
                  formula="Recuento de pruebas distintas en resultados previos (incluyendo carreras en las que terminó con 0 puntos)."
                  className="py-3 px-3 hidden md:table-cell"
                />
                <SortableHeader
                  label="Media Hist."
                  sortKey="globalAvg"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as CyclistSortKey)}
                  align="right"
                  meaning="Promedio real de puntos fantasy por carrera que lleva el corredor en la temporada antes de esta prueba."
                  formula="Puntos totales previos de la temporada ÷ Nº de carreras previas disputadas (aparece 'Debut' si tiene 0 carreras)."
                  className="py-3 px-3 hidden md:table-cell"
                />
                <SortableHeader
                  label="Forma"
                  sortKey="form"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as CyclistSortKey)}
                  align="right"
                  meaning="Multiplicador que refleja si el ciclista llega en racha positiva (>×1,00) o fría (<×1,00)."
                  formula="1 + 0,35 × ((Media últimas 3 carreras ÷ Media global) − 1), acotado entre ×0,85 y ×1,20. Si tiene <3 carreras es ×1,00."
                  className="py-3 px-3 hidden sm:table-cell"
                />
                <SortableHeader
                  label="xPts"
                  sortKey="xPts"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as CyclistSortKey)}
                  align="right"
                  meaning="Puntos esperados (Expected Points) individuales proyectados para este ciclista en la carrera."
                  formula="Base histórica (media categoría/disciplina/global escalada al nivel de la prueba, o media de su Ronda Draft × 0,85 si debuta) × Forma × Calibración al bote del baremo."
                  className="py-3 px-4"
                />
                <SortableHeader
                  label="Origen del Modelo"
                  sortKey="source"
                  activeSortKey={cyclistSort.sortKey}
                  sortDirection={cyclistSort.sortDir}
                  onSort={(k) => cyclistSort.toggleSort(k as CyclistSortKey)}
                  meaning="Fuente estadística utilizada para estimar la tasa base del ciclista."
                  formula="Prioridad automática: 1) Histórico categoría exacta (con peso n/(n+2)), 2) Histórico disciplina (etapas vs 1 día), 3) Histórico global escalado, 4) Base Ronda Draft para debutantes."
                  className="py-3 px-4 hidden lg:table-cell"
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262b36]">
              {filteredCyclists.slice(0, 40).map((c, idx) => {
                const isMyTeam = isMyTeamFn(c.equipoNombre, c.equipoLabel, c.jugador);
                return (
                <tr
                  key={`${c.jugador}-${c.ciclista}`}
                  className={cn(
                    "hover:bg-slate-50/90 dark:hover:bg-[#242934]/60 transition-colors",
                    isMyTeam && MY_TEAM_ROW_CLASS
                  )}
                >
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/cyclists?cyclistsSubTab=detalle&selected_cyclist=${encodeURIComponent(c.ciclista)}`
                        )
                      }
                      className="font-semibold text-slate-900 dark:text-slate-100 hover:text-amber-600 dark:hover:text-amber-400 hover:underline text-left cursor-pointer"
                    >
                      {c.ciclista}
                    </button>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      {isMyTeam && <MyTeamBadge compact />}
                      <span>{c.equipoLabel}</span>
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 hidden sm:table-cell">
                    {c.ronda ? `R${c.ronda}` : "—"}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 hidden md:table-cell">
                    {c.priorRacesCount}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 hidden md:table-cell">
                    {c.priorRacesCount > 0 ? formatNumberSpanish(c.globalAvg) : "Debut"}
                  </td>
                  <td
                    className={cn(
                      "py-2.5 px-3 text-right font-mono tabular-nums font-semibold hidden sm:table-cell",
                      c.formFactor > 1.03
                        ? "text-emerald-600 dark:text-emerald-400"
                        : c.formFactor < 0.97
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-slate-500 dark:text-slate-400"
                    )}
                  >
                    ×{c.formFactor.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-amber-700 dark:text-amber-300">
                    {formatNumberSpanish(c.xPts)}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-500 dark:text-slate-400 hidden lg:table-cell">
                    {c.source}
                    {c.sameCatRacesCount > 0 ? ` (${c.sameCatRacesCount})` : ""}
                  </td>
                </tr>
                );
              })}
              {filteredCyclists.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="py-8 text-center text-slate-400 text-sm"
                  >
                    No hay ciclistas que coincidan con el filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {filteredCyclists.length > 40 && (
            <div className="px-5 py-2.5 border-t border-slate-100 dark:border-[#262b36] text-xs text-slate-500 dark:text-slate-400 text-center">
              Mostrando los 40 primeros de {filteredCyclists.length} ciclistas. Usa el buscador o el filtro de equipo para acotar.
            </div>
          )}
        </div>
      </ReportCard>
    </div>
  );
};
