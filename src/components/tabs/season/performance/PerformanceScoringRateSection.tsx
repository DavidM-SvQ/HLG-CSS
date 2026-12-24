import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarCheck2 } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { cn } from "../../../../lib/utils";
import { getFlagEmoji } from "../../../../lib/data-processing";
import { MetricInfoHint } from "../../draft/strategy/MetricInfoHint";
import { MetricExplanationBox } from "../../draft/strategy/MetricExplanationBox";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";
import type {
  CyclistScoringRateRow,
  TeamScoringRateRow,
} from "./useSeasonPerformanceData";

interface PerformanceScoringRateSectionProps {
  season: string;
  cyclistScoringRates: CyclistScoringRateRow[];
  teamScoringRates: TeamScoringRateRow[];
}

export const PerformanceScoringRateSection: React.FC<PerformanceScoringRateSectionProps> = ({
  season,
  cyclistScoringRates,
  teamScoringRates,
}) => {
  const isMyTeamFn = useIsMyTeam();
  const [viewMode, setViewMode] = useState<"cyclists" | "teams">("cyclists");
  const [minDays, setMinDays] = useState<number>(5);
  const [sortBy, setSortBy] = useState<"rate" | "ppd" | "scoringDays" | "ptsPerScoringDay">("rate");
  const [selectedTeam, setSelectedTeam] = useState<string>("all");
  const [copying, setCopying] = useState(false);

  const teamOptions = useMemo(
    () =>
      [...teamScoringRates]
        .map((t) => ({ jugador: t.jugador, nombreEquipo: t.nombreEquipo }))
        .sort((a, b) => a.nombreEquipo.localeCompare(b.nombreEquipo)),
    [teamScoringRates]
  );

  const filteredCyclists = useMemo(() => {
    return cyclistScoringRates
      .filter((c) => c.diasCompetidos >= minDays && c.puntos > 0)
      .filter((c) => selectedTeam === "all" || c.jugador === selectedTeam)
      .sort((a, b) => {
        if (sortBy === "ppd") return b.ppd - a.ppd;
        if (sortBy === "scoringDays") return b.diasPuntuando - a.diasPuntuando;
        if (sortBy === "ptsPerScoringDay") return b.ptsPerScoringDay - a.ptsPerScoringDay;
        return b.scoringDayRate - a.scoringDayRate || b.puntos - a.puntos;
      })
      .slice(0, 30);
  }, [cyclistScoringRates, minDays, selectedTeam, sortBy]);

  const sortedTeams = useMemo(() => {
    return [...teamScoringRates].sort((a, b) => {
      if (sortBy === "ppd") return b.ppd - a.ppd;
      if (sortBy === "scoringDays") return b.diasPuntuando - a.diasPuntuando;
      if (sortBy === "ptsPerScoringDay") return b.ptsPerScoringDay - a.ptsPerScoringDay;
      return b.scoringDayRate - a.scoringDayRate || b.ppd - a.ppd;
    });
  }, [teamScoringRates, sortBy]);

  const handleCopyText = async () => {
    try {
      setCopying(true);
      const lines =
        viewMode === "cyclists"
          ? [
              `📅 TASA DE PUNTUACIÓN POR DÍA (CICLISTAS, mín. ${minDays} días) — ${season}`,
              "Fórmula: Días puntuando ÷ Días competidos × 100",
              "",
              ...filteredCyclists.slice(0, 20).map(
                (c, i) =>
                  `${i + 1}. ${c.ciclista} (${c.nombreEquipo}) — ${c.scoringDayRate.toFixed(1)}% (${c.diasPuntuando}/${c.diasCompetidos} días) | PPD: ${c.ppd.toFixed(2)} | ${c.puntos} pts`
              ),
            ]
          : [
              `📅 TASA DE PUNTUACIÓN POR DÍA (EQUIPOS) — ${season}`,
              "Fórmula: Días puntuando totales ÷ Días competidos totales × 100",
              "",
              ...sortedTeams.map(
                (t, i) =>
                  `${i + 1}. ${t.nombreEquipo} — ${t.scoringDayRate.toFixed(1)}% (${t.diasPuntuando}/${t.diasCompetidos} días) | PPD: ${t.ppd.toFixed(2)} | ${t.puntos} pts`
              ),
            ];
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Tasa de puntuación por día copiada al portapapeles");
    } catch {
      toast.error("No se pudo copiar el texto");
    } finally {
      setTimeout(() => setCopying(false), 1200);
    }
  };

  return (
    <ReportCard
      title={
        <span className="inline-flex items-center gap-2">
          <span>Tasa de Puntuación por Día</span>
          <MetricInfoHint description="Complementa al PPD bruto: mide en qué porcentaje de sus días de competición un ciclista (o una plantilla) logra puntuar. Permite distinguir la regularidad diaria real frente a un pico aislado en una sola General." />
        </span>
      }
      subtitle="Frecuencia real de puntuación (días puntuando / días competidos) frente al PPD."
      icon={<CalendarCheck2 />}
      filename={`tasa-puntuacion-dia-${viewMode}-${season}`}
      toolbarProps={{ onCopyText: handleCopyText, isTextCopying: copying }}
      headerExtra={
        <div className="flex flex-wrap items-center gap-2 copy-button-ignore">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("cyclists")}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                viewMode === "cyclists"
                  ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              )}
            >
              Ciclistas
            </button>
            <button
              type="button"
              onClick={() => setViewMode("teams")}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                viewMode === "teams"
                  ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              )}
            >
              Equipos
            </button>
          </div>

          {viewMode === "cyclists" && (
            <>
              <select
                value={minDays}
                onChange={(e) => setMinDays(Number(e.target.value))}
                aria-label="Mínimo de días competidos"
                className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value={1}>Mín. 1 día</option>
                <option value={5}>Mín. 5 días</option>
                <option value={10}>Mín. 10 días</option>
                <option value={20}>Mín. 20 días</option>
                <option value={30}>Mín. 30 días</option>
              </select>

              <select
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value)}
                aria-label="Filtrar por equipo"
                className="h-8 max-w-[155px] rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="all">Todos los equipos</option>
                {teamOptions.map((t) => (
                  <option key={t.jugador} value={t.jugador}>
                    {t.nombreEquipo}
                  </option>
                ))}
              </select>
            </>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            aria-label="Ordenar por"
            className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="rate">Ordenar: Tasa % día</option>
            <option value="ppd">Ordenar: PPD</option>
            <option value="scoringDays">Ordenar: Días puntuando</option>
            <option value="ptsPerScoringDay">Ordenar: Pts / día puntuado</option>
          </select>
        </div>
      }
      bodyClassName="p-0"
    >
      <MetricExplanationBox
        meaning="Distingue a los corredores y equipos que suman puntos de manera constante cada día que se ponen un dorsal frente a quienes logran un PPD alto por un único golpe aislado (por ejemplo, una sola General)."
        formula="Tasa % = (Días distintos puntuando ÷ Días competidos) × 100 (si un ciclista puntúa en Etapa y CG el mismo día cuenta como 1 único día) · PPD = Puntos ÷ Días competidos · Pts / Día Punt. = Puntos ÷ Días puntuando."
      />

      {viewMode === "cyclists" ? (
        filteredCyclists.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={CalendarCheck2}
              title="Sin ciclistas para este filtro"
              description="Prueba a reducir el mínimo de días competidos o seleccionar todos los equipos."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                  <th className="py-2.5 px-3">Ciclista</th>
                  <th className="py-2.5 px-3">Equipo</th>
                  <th className="py-2.5 px-3 text-right">Días Punt. / Comp.</th>
                  <th className="py-2.5 px-3 text-right">
                    <MetricInfoHint
                      label="Tasa / Día %"
                      description="Porcentaje de días competidos en los que el ciclista ha conseguido al menos 1 punto fantasy."
                      align="right"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <MetricInfoHint
                      label="PPD"
                      description="Puntos medios por cada día de competición disputado (Puntos ÷ Días competidos)."
                      align="right"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <MetricInfoHint
                      label="Pts / Día Punt."
                      description="Media de puntos obtenidos cada día que logra puntuar. Un valor alto indica golpes gordos cuando entra en puntos."
                      align="right"
                    />
                  </th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Puntos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                {filteredCyclists.map((row, idx) => {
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
                      <div className="flex items-center gap-2 min-w-0">
                        {row.pais && (
                          <span className="text-sm shrink-0">{getFlagEmoji(row.pais)}</span>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {row.ciclista}
                          </div>
                          {(row.equipoBreve || row.ronda) && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {[row.equipoBreve, row.ronda ? `R${row.ronda}` : ""]
                                .filter(Boolean)
                                .join(" · ")}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        {isMyTeam && <MyTeamBadge compact />}
                        <span>{row.nombreEquipo}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {row.diasPuntuando} / {row.diasCompetidos}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <div className="hidden sm:block w-14 h-1.5 bg-slate-100 dark:bg-[#262c38] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-sky-600 dark:bg-sky-400 rounded-full"
                            style={{ width: `${Math.min(100, row.scoringDayRate)}%` }}
                          />
                        </div>
                        <span className="font-mono tabular-nums font-bold text-sky-700 dark:text-sky-400">
                          {row.scoringDayRate.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {row.ppd.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {row.ptsPerScoringDay.toFixed(1)}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {row.puntos}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                <th className="py-2.5 px-3">Equipo</th>
                <th className="py-2.5 px-3 text-right">Días Punt. / Comp.</th>
                <th className="py-2.5 px-3 text-right">Tasa / Día %</th>
                <th className="py-2.5 px-3 text-right">PPD</th>
                <th className="py-2.5 px-3 text-right">Pts / Día Punt.</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Puntos</th>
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
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap flex items-center gap-1.5">
                      {isMyTeam && <MyTeamBadge compact />}
                      <span>{row.nombreEquipo}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {row.activeCyclists} ciclistas con días competidos
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                    {row.diasPuntuando} / {row.diasCompetidos}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-sky-700 dark:text-sky-400">
                    {row.scoringDayRate.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {row.ppd.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                    {row.ptsPerScoringDay.toFixed(1)}
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {row.puntos.toLocaleString()}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </ReportCard>
  );
};
