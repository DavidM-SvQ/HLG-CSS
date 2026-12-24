import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Medal, Users } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { cn } from "../../../../lib/utils";
import { getFlagEmoji } from "../../../../lib/data-processing";
import { MetricInfoHint } from "../../draft/strategy/MetricInfoHint";
import { MetricExplanationBox } from "../../draft/strategy/MetricExplanationBox";
import { SortableHeader } from "../../../ui/SortableHeader";
import { useTableSort, compareNumbers, compareStrings } from "../../../../hooks/useTableSort";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";
import type {
  CyclistPoulidorRow,
  TeamPoulidorRow,
} from "./useSeasonPerformanceData";

type CyclistPoulidorSortKey = "ciclista" | "equipo" | "seconds" | "thirds" | "fourthFifth" | "top5" | "wins" | "index";
type TeamPoulidorSortKey = "equipo" | "seconds" | "thirds" | "fourthFifth" | "wins" | "cycTop5" | "index";

const CYC_POULIDOR_ASC: readonly CyclistPoulidorSortKey[] = ["ciclista", "equipo"];
const TEAM_POULIDOR_ASC: readonly TeamPoulidorSortKey[] = ["equipo"];

interface PerformancePoulidorSectionProps {
  season: string;
  cyclistPoulidorAll: CyclistPoulidorRow[];
  cyclistPoulidorPure: CyclistPoulidorRow[];
  teamPoulidor: TeamPoulidorRow[];
}

export const PerformancePoulidorSection: React.FC<PerformancePoulidorSectionProps> = ({
  season,
  cyclistPoulidorAll,
  cyclistPoulidorPure,
  teamPoulidor,
}) => {
  const isMyTeamFn = useIsMyTeam();
  const [onlyZeroWins, setOnlyZeroWins] = useState<boolean>(true);
  const [selectedTeam, setSelectedTeam] = useState<string>("all");
  const [copyingKey, setCopyingKey] = useState<string | null>(null);

  const cycSort = useTableSort<CyclistPoulidorSortKey>("index", "desc", CYC_POULIDOR_ASC);
  const teamSort = useTableSort<TeamPoulidorSortKey>("index", "desc", TEAM_POULIDOR_ASC);

  const teamOptions = useMemo(
    () =>
      [...teamPoulidor]
        .map((t) => ({ jugador: t.jugador, nombreEquipo: t.nombreEquipo }))
        .sort((a, b) => a.nombreEquipo.localeCompare(b.nombreEquipo)),
    [teamPoulidor]
  );

  const activeCyclists = useMemo(() => {
    const base = (onlyZeroWins ? cyclistPoulidorPure : cyclistPoulidorAll).filter(
      (c) => selectedTeam === "all" || c.jugador === selectedTeam
    );
    const dir = cycSort.sortDir === "asc" ? 1 : -1;
    return [...base]
      .sort((a, b) => {
        let cmp = 0;
        switch (cycSort.sortKey) {
          case "ciclista":
            cmp = compareStrings(a.ciclista, b.ciclista);
            break;
          case "equipo":
            cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
            break;
          case "seconds":
            cmp = compareNumbers(a.seconds, b.seconds);
            break;
          case "thirds":
            cmp = compareNumbers(a.thirds, b.thirds);
            break;
          case "fourthFifth":
            cmp = compareNumbers(a.fourthFifth, b.fourthFifth);
            break;
          case "top5":
            cmp = compareNumbers(a.top5WithoutWin, b.top5WithoutWin);
            break;
          case "wins":
            cmp = compareNumbers(a.wins, b.wins);
            break;
          case "index":
            cmp = compareNumbers(a.poulidorIndex, b.poulidorIndex);
            break;
        }
        return cmp * dir || compareNumbers(b.poulidorIndex, a.poulidorIndex);
      })
      .slice(0, 25);
  }, [onlyZeroWins, cyclistPoulidorPure, cyclistPoulidorAll, selectedTeam, cycSort.sortKey, cycSort.sortDir]);

  const sortedTeams = useMemo(() => {
    const dir = teamSort.sortDir === "asc" ? 1 : -1;
    return [...teamPoulidor].sort((a, b) => {
      let cmp = 0;
      switch (teamSort.sortKey) {
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "seconds":
          cmp = compareNumbers(a.raceSeconds, b.raceSeconds);
          break;
        case "thirds":
          cmp = compareNumbers(a.raceThirds, b.raceThirds);
          break;
        case "fourthFifth":
          cmp = compareNumbers(a.raceFourthFifth, b.raceFourthFifth);
          break;
        case "wins":
          cmp = compareNumbers(a.raceWins, b.raceWins);
          break;
        case "cycTop5":
          cmp = compareNumbers(a.cyclistTop5NoWin, b.cyclistTop5NoWin);
          break;
        case "index":
          cmp = compareNumbers(a.racePoulidorIndex, b.racePoulidorIndex);
          break;
      }
      return cmp * dir || compareNumbers(b.racePoulidorIndex, a.racePoulidorIndex);
    });
  }, [teamPoulidor, teamSort.sortKey, teamSort.sortDir]);

  const copyTextBlock = async (key: string, text: string) => {
    try {
      setCopyingKey(key);
      await navigator.clipboard.writeText(text);
      toast.success("Ranking Poulidor copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el texto");
    } finally {
      setTimeout(() => setCopyingKey(null), 1200);
    }
  };

  const handleCopyCyclistsText = () => {
    const label = onlyZeroWins ? "Puros (0 victorias)" : "Todos los casi-éxitos";
    const lines = [
      `🥈 ÍNDICE "POULIDOR" — CICLISTAS (${label}) — ${season}`,
      "Fórmula: Índice = (2º × 3) + (3º × 2) + (4º–5º × 1)",
      "",
      ...activeCyclists.slice(0, 20).map(
        (c, i) =>
          `${i + 1}. ${c.ciclista} (${c.nombreEquipo}) — Índice: ${c.poulidorIndex} | 2º: ${c.seconds} · 3º: ${c.thirds} · 4º-5º: ${c.fourthFifth} | Vict: ${c.wins}`
      ),
    ];
    copyTextBlock("poulidor-cyc", lines.join("\n"));
  };

  const handleCopyTeamsText = () => {
    const lines = [
      `🥈 ÍNDICE "POULIDOR" — MÁNAGERS (CARRERAS SIN GANAR) — ${season}`,
      "Fórmula: Índice = (2º en carrera × 3) + (3º × 2) + (4º–5º × 1)",
      "",
      ...sortedTeams.map(
        (t, i) =>
          `${i + 1}. ${t.nombreEquipo} — Índice: ${t.racePoulidorIndex} | 2º: ${t.raceSeconds} · 3º: ${t.raceThirds} · 4º-5º: ${t.raceFourthFifth} | Vict. carrera: ${t.raceWins}`
      ),
    ];
    copyTextBlock("poulidor-team", lines.join("\n"));
  };

  return (
    <div className="space-y-6">
      {/* 1. Ciclistas Poulidor */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Índice &ldquo;Poulidor&rdquo; — Ciclistas</span>
            <MetricInfoHint description="Ranking de ciclistas que más podios y Top-5 han acumulado sin rematar con la victoria (en honor a Raymond Poulidor, el eterno segundo). Puedes alternar entre 'Puros (0 victorias)' y 'Todos' para ver también a quienes acumulan muchos 2º/3º aunque hayan ganado alguna vez." />
          </span>
        }
        subtitle="Corredores que más veces se quedan a las puertas de la victoria (2º, 3º y Top-5)."
        icon={<Medal />}
        filename={`indice-poulidor-ciclistas-${season}`}
        toolbarProps={
          activeCyclists.length > 0
            ? {
                onCopyText: handleCopyCyclistsText,
                isTextCopying: copyingKey === "poulidor-cyc",
              }
            : undefined
        }
        headerExtra={
          <div className="flex flex-wrap items-center gap-2 copy-button-ignore">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5">
              <button
                type="button"
                onClick={() => setOnlyZeroWins(true)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  onlyZeroWins
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                Puros (0 vict.)
              </button>
              <button
                type="button"
                onClick={() => setOnlyZeroWins(false)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  !onlyZeroWins
                    ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                Todos
              </button>
            </div>

            <select
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
              aria-label="Filtrar por equipo"
              className="h-8 max-w-[165px] rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="all">Todos los equipos</option>
              {teamOptions.map((t) => (
                <option key={t.jugador} value={t.jugador}>
                  {t.nombreEquipo}
                </option>
              ))}
            </select>
          </div>
        }
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Señala a los ciclistas que rozan constantemente el triunfo en etapas, clásicas o generales sin lograr levantar los brazos."
          formula="Cuenta puestos 2º, 3º y 4º–5º deduplicados en etapas, clásicas y CG (excluyendo lideratos intermedios). Índice Poulidor = (2º puestos × 3) + (3º puestos × 2) + (4º–5º puestos × 1). En modo 'Puros' solo aparecen corredores con 0 victorias."
        />

        {activeCyclists.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Medal}
              title="Sin registros Poulidor para este filtro"
              description="Cambia al modo 'Todos' o selecciona todos los equipos para ampliar la búsqueda."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                  <SortableHeader
                    label="Ciclista"
                    sortKey="ciclista"
                    activeSortKey={cycSort.sortKey}
                    sortDirection={cycSort.sortDir}
                    onSort={(k) => cycSort.toggleSort(k as CyclistPoulidorSortKey)}
                    meaning="Corredor drafteado junto a sus puntos fantasy totales de la temporada."
                    formula="Filtrado según el modo seleccionado (Puros = 0 victorias, o Todos)."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Equipo"
                    sortKey="equipo"
                    activeSortKey={cycSort.sortKey}
                    sortDirection={cycSort.sortDir}
                    onSort={(k) => cycSort.toggleSort(k as CyclistPoulidorSortKey)}
                    meaning="Equipo fantasy propietario del ciclista."
                    formula="Cruce con la plantilla oficial del draft."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="2º"
                    sortKey="seconds"
                    activeSortKey={cycSort.sortKey}
                    sortDirection={cycSort.sortDir}
                    onSort={(k) => cycSort.toggleSort(k as CyclistPoulidorSortKey)}
                    align="right"
                    meaning="Número de segundos puestos conseguidos por el ciclista."
                    formula="Conteo deduplicado de puestos 2º en etapas, clásicas y CG (aporta 3 pts al índice)."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="3º"
                    sortKey="thirds"
                    activeSortKey={cycSort.sortKey}
                    sortDirection={cycSort.sortDir}
                    onSort={(k) => cycSort.toggleSort(k as CyclistPoulidorSortKey)}
                    align="right"
                    meaning="Número de terceros puestos (podios) conseguidos por el ciclista."
                    formula="Conteo deduplicado de puestos 3º en etapas, clásicas y CG (aporta 2 pts al índice)."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="4º–5º"
                    sortKey="fourthFifth"
                    activeSortKey={cycSort.sortKey}
                    sortDirection={cycSort.sortDir}
                    onSort={(k) => cycSort.toggleSort(k as CyclistPoulidorSortKey)}
                    align="right"
                    meaning="Número de cuartos y quintos puestos rozando el podio."
                    formula="Conteo deduplicado de puestos 4º y 5º en etapas, clásicas y CG (aporta 1 pt al índice)."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Top-5 s/V"
                    sortKey="top5"
                    activeSortKey={cycSort.sortKey}
                    sortDirection={cycSort.sortDir}
                    onSort={(k) => cycSort.toggleSort(k as CyclistPoulidorSortKey)}
                    align="right"
                    meaning="Total de veces que acabó entre el 2º y el 5º puesto sin ganar."
                    formula="Suma de (2º + 3º + 4º–5º)."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Vict."
                    sortKey="wins"
                    activeSortKey={cycSort.sortKey}
                    sortDirection={cycSort.sortDir}
                    onSort={(k) => cycSort.toggleSort(k as CyclistPoulidorSortKey)}
                    align="right"
                    meaning="Victorias reales acumuladas por el ciclista en la temporada."
                    formula="Conteo de primeros puestos en etapas, clásicas y CG."
                    className="py-2.5 px-3"
                  />
                  <SortableHeader
                    label="Índ. Poulidor"
                    sortKey="index"
                    activeSortKey={cycSort.sortKey}
                    sortDirection={cycSort.sortDir}
                    onSort={(k) => cycSort.toggleSort(k as CyclistPoulidorSortKey)}
                    align="right"
                    meaning="Puntuación ponderada de casi-éxitos que premia los puestos más cercanos a la victoria."
                    formula="(2º puestos × 3) + (3º puestos × 2) + (4º–5º puestos × 1)."
                    className="py-2.5 pl-3 pr-4"
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                {activeCyclists.map((row, idx) => {
                  const isMyTeam = isMyTeamFn(row.nombreEquipo, row.jugador);
                  return (
                  <tr
                    key={`${row.jugador}-${row.ciclista}`}
                    className={cn(
                      "transition-colors",
                      isMyTeam
                        ? MY_TEAM_ROW_CLASS
                        : "hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60"
                    )}
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        {row.pais && (
                          <span className="text-sm shrink-0">{getFlagEmoji(row.pais)}</span>
                        )}
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {row.ciclista}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {row.puntos} pts fantasy
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        {isMyTeam && <MyTeamBadge compact />}
                        <span>{row.nombreEquipo}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-300">
                      {row.seconds}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.thirds}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {row.fourthFifth}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {row.top5WithoutWin}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {row.wins}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                      {row.poulidorIndex}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </ReportCard>

      {/* 2. Mánagers Poulidor (Clasificación por carrera) */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Índice &ldquo;Poulidor&rdquo; — Mánagers por Carrera</span>
            <MetricInfoHint description="Mide qué equipos han quedado más veces 2º, 3º o 4º–5º en la clasificación general de cada carrera oficial (rozando el triunfo de carrera sin ganarla)." />
          </span>
        }
        subtitle="Equipos que más veces han terminado 2º, 3º o en el Top-5 de una carrera sin ganarla."
        icon={<Users />}
        filename={`indice-poulidor-managers-${season}`}
        toolbarProps={{
          onCopyText: handleCopyTeamsText,
          isTextCopying: copyingKey === "poulidor-team",
        }}
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Identifica a los mánagers con más 'casi-victorias' colectivas en el calendario: siempre rondando el podio de cada carrera pero quedándose a pocos puntos del 1º puesto."
          formula="Por cada carrera disputada se ordenan los equipos por puntos y se cuentan sus puestos 2º, 3º y 4º–5º. Índice = (2º en carrera × 3) + (3º × 2) + (4º–5º × 1). También se muestra cuántos Top-5 sin victoria suman sus ciclistas."
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                <SortableHeader
                  label="Equipo"
                  sortKey="equipo"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamPoulidorSortKey)}
                  meaning="Nombre del equipo fantasy participante."
                  formula="Listado completo de mánagers de la temporada."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="2º Carr."
                  sortKey="seconds"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamPoulidorSortKey)}
                  align="right"
                  meaning="Veces que el equipo terminó 2º en la clasificación final de una carrera."
                  formula="Recuento de carreras donde ocupó el 2º puesto en puntos (aporta 3 pts al índice)."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="3º Carr."
                  sortKey="thirds"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamPoulidorSortKey)}
                  align="right"
                  meaning="Veces que el equipo terminó 3º en la clasificación final de una carrera."
                  formula="Recuento de carreras donde ocupó el 3er puesto en puntos (aporta 2 pts al índice)."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="4º–5º Carr."
                  sortKey="fourthFifth"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamPoulidorSortKey)}
                  align="right"
                  meaning="Veces que el equipo terminó 4º o 5º en una prueba."
                  formula="Recuento de carreras finalizadas en 4ª o 5ª posición (aporta 1 pt al índice)."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Vict. Carr."
                  sortKey="wins"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamPoulidorSortKey)}
                  align="right"
                  meaning="Carreras ganadas oficialmente por el equipo esta temporada."
                  formula="Número de pruebas en las que terminó 1º en puntos fantasy."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Top-5 Ciclistas"
                  sortKey="cycTop5"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamPoulidorSortKey)}
                  align="right"
                  meaning="Suma total de puestos 2º a 5º conseguidos individualmente por sus corredores."
                  formula="Σ puestos 2º–5º de todos los ciclistas de la plantilla (entre paréntesis los 2º puestos)."
                  className="py-2.5 px-3"
                />
                <SortableHeader
                  label="Índ. Poulidor"
                  sortKey="index"
                  activeSortKey={teamSort.sortKey}
                  sortDirection={teamSort.sortDir}
                  onSort={(k) => teamSort.toggleSort(k as TeamPoulidorSortKey)}
                  align="right"
                  meaning="Índice colectivo de casi-victorias del mánager en carreras oficiales."
                  formula="(2º Carr. × 3) + (3º Carr. × 2) + (4º–5º Carr. × 1)."
                  className="py-2.5 pl-3 pr-4"
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
              {sortedTeams.map((row, idx) => {
                const isMyTeam = isMyTeamFn(row.nombreEquipo, row.jugador);
                return (
                <tr
                  key={row.jugador}
                  className={cn(
                    "transition-colors",
                    isMyTeam
                      ? MY_TEAM_ROW_CLASS
                      : "hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60"
                  )}
                >
                  <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      {isMyTeam && <MyTeamBadge compact />}
                      <span>{row.nombreEquipo}</span>
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-300">
                    {row.raceSeconds}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {row.raceThirds}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {row.raceFourthFifth}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                    {row.raceWins}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                    {row.cyclistTop5NoWin}{" "}
                    <span className="text-slate-400">
                      ({row.cyclistSeconds}×2º)
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                    {row.racePoulidorIndex}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ReportCard>
    </div>
  );
};
