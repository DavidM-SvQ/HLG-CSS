import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { TrendingUp, TrendingDown, Award, Layers } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { cn } from "../../../../lib/utils";
import { getFlagEmoji } from "../../../../lib/data-processing";
import { MetricInfoHint } from "./MetricInfoHint";
import { MetricExplanationBox } from "./MetricExplanationBox";
import type {
  CyclistVorRow,
  RoundVorSummary,
  TeamVorSummary,
} from "./useManagerStrategyData";

interface StrategyVorSectionProps {
  season: string;
  roundSummaries: RoundVorSummary[];
  cyclistVorList: CyclistVorRow[];
  teamVorRanking: TeamVorSummary[];
}

function formatSigned(val: number, decimals = 1): string {
  const rounded = Number(val.toFixed(decimals));
  if (rounded > 0) return `+${rounded.toFixed(decimals)}`;
  return rounded.toFixed(decimals);
}

export const StrategyVorSection: React.FC<StrategyVorSectionProps> = ({
  season,
  roundSummaries,
  cyclistVorList,
  teamVorRanking,
}) => {
  const [selectedRound, setSelectedRound] = useState<string>("all");
  const [selectedTeam, setSelectedTeam] = useState<string>("all");
  const [vorMode, setVorMode] = useState<"steals" | "bluffs">("steals");
  const [copyingKey, setCopyingKey] = useState<string | null>(null);

  const teamOptions = useMemo(
    () =>
      [...teamVorRanking]
        .map((t) => ({ jugador: t.jugador, nombreEquipo: t.nombreEquipo }))
        .sort((a, b) => a.nombreEquipo.localeCompare(b.nombreEquipo)),
    [teamVorRanking]
  );

  const filteredPicks = useMemo(() => {
    return cyclistVorList.filter((row) => {
      if (selectedRound !== "all" && String(row.ronda) !== selectedRound) return false;
      if (selectedTeam !== "all" && row.jugador !== selectedTeam) return false;
      return true;
    });
  }, [cyclistVorList, selectedRound, selectedTeam]);

  const rankedPicks = useMemo(() => {
    if (vorMode === "steals") {
      return [...filteredPicks]
        .filter((r) => r.vor > 0)
        .sort((a, b) => b.vor - a.vor || b.puntos - a.puntos)
        .slice(0, 18);
    }
    return [...filteredPicks]
      .filter((r) => r.vor < 0)
      .sort((a, b) => a.vor - b.vor || a.ronda - b.ronda)
      .slice(0, 18);
  }, [filteredPicks, vorMode]);

  const copyTextBlock = async (key: string, text: string) => {
    try {
      setCopyingKey(key);
      await navigator.clipboard.writeText(text);
      toast.success("Resumen copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el texto");
    } finally {
      setTimeout(() => setCopyingKey(null), 1200);
    }
  };

  const handleCopyVorPicksText = () => {
    const title =
      vorMode === "steals"
        ? `💎 TOP ROBOS DEL DRAFT (VOR) — Temporada ${season}`
        : `📉 MAYORES BLUFFS DEL DRAFT (VOR) — Temporada ${season}`;
    const lines = [
      title,
      "Fórmula: VOR = Puntos del ciclista − Mediana de puntos de su ronda",
      "",
      ...rankedPicks.map(
        (r, i) =>
          `${i + 1}. ${r.ciclista} (${r.nombreEquipo}, R${r.ronda}) — ${r.puntos} pts | Mediana R${r.ronda}: ${r.roundMedian.toFixed(1)} | VOR: ${formatSigned(r.vor)}`
      ),
    ];
    copyTextBlock("vor-picks", lines.join("\n"));
  };

  const handleCopyTeamVorText = () => {
    const lines = [
      `🏆 EFICIENCIA DE DRAFT POR MÁNAGER (VOR) — Temporada ${season}`,
      "Suma de (Puntos − Mediana de su Ronda) de toda la plantilla",
      "",
      ...teamVorRanking.map(
        (t, i) =>
          `${i + 1}. ${t.nombreEquipo} — VOR Total: ${formatSigned(t.totalVor)} (${formatSigned(t.avgVor)}/pick) | ${t.positiveVorCount}/${t.picksCount} sobre mediana | ${t.totalPoints} pts`
      ),
    ];
    copyTextBlock("team-vor", lines.join("\n"));
  };

  if (cyclistVorList.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        title="Sin rondas de draft disponibles"
        description="Carga el archivo de elecciones con la columna Ronda para calcular el valor sobre la mediana (VOR)."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Robos vs Bluffs del Draft */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>{vorMode === "steals" ? "Robos del Draft (VOR +)" : "Bluffs del Draft (VOR −)"}</span>
            <MetricInfoHint description="VOR (Value Over Round Median) = Puntos del ciclista menos la mediana de puntos de todos los ciclistas elegidos en su misma ronda. Mide objetivamente qué elecciones superan o decepcionan respecto al valor esperado de su ronda." />
          </span>
        }
        subtitle="Rendimiento individual normalizado frente a la mediana de su ronda de elección."
        icon={vorMode === "steals" ? <TrendingUp /> : <TrendingDown />}
        filename={`draft-vor-${vorMode}-${season}`}
        toolbarProps={{
          onCopyText: handleCopyVorPicksText,
          isTextCopying: copyingKey === "vor-picks",
        }}
        headerExtra={
          <div className="flex flex-wrap items-center gap-2 copy-button-ignore">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5">
              <button
                type="button"
                onClick={() => setVorMode("steals")}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  vorMode === "steals"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                Robos (+)
              </button>
              <button
                type="button"
                onClick={() => setVorMode("bluffs")}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  vorMode === "bluffs"
                    ? "bg-rose-600 text-white"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                Bluffs (−)
              </button>
            </div>

            <select
              value={selectedRound}
              onChange={(e) => setSelectedRound(e.target.value)}
              aria-label="Filtrar por ronda"
              className="h-8 rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            >
              <option value="all">Todas las rondas</option>
              {roundSummaries.map((r) => (
                <option key={r.ronda} value={String(r.ronda)}>
                  Ronda {r.ronda} (Med: {r.median.toFixed(0)})
                </option>
              ))}
            </select>

            <select
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
              aria-label="Filtrar por equipo"
              className="h-8 max-w-[165px] rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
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
          meaning="Identifica qué elecciones del draft han rendido muy por encima (Robos, VOR positivo) o muy por debajo (Bluffs, VOR negativo) del rendimiento típico de su ronda."
          formula="VOR = Puntos del ciclista − Mediana de puntos de todos los ciclistas elegidos en su misma ronda (incluyendo los que llevan 0 pts)."
        />
        {rankedPicks.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No hay elecciones con VOR {vorMode === "steals" ? "positivo" : "negativo"} para este filtro.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                  <th className="py-2.5 px-3">Ciclista</th>
                  <th className="py-2.5 px-3">Equipo</th>
                  <th className="py-2.5 px-3 text-right">Ronda</th>
                  <th className="py-2.5 px-3 text-right">Puntos</th>
                  <th className="py-2.5 px-3 text-right">
                    <MetricInfoHint
                      label="Med. Ronda"
                      description="Mediana de puntos conseguidos por todos los ciclistas elegidos en esa misma ronda (incluyendo los que llevan 0 puntos)."
                      align="right"
                    />
                  </th>
                  <th className="py-2.5 pl-3 pr-4 text-right">VOR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                {rankedPicks.map((row, idx) => (
                  <tr
                    key={`${row.ciclista}-${row.ronda}`}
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
                          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {row.ciclista}
                          </div>
                          {row.equipoBreve && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {row.equipoBreve} · Pick #{row.eleccion}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap">
                      {row.nombreEquipo}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      R{row.ronda}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {row.puntos}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {row.roundMedian.toFixed(1)}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 pl-3 pr-4 text-right font-mono tabular-nums font-bold",
                        row.vor > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      )}
                    >
                      {formatSigned(row.vor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ReportCard>

      {/* 2. Eficiencia Global de Draft por Mánager */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Eficiencia de Draft por Mánager (VOR Acumulado)</span>
            <MetricInfoHint description="Suma del VOR de toda la plantilla de cada equipo. Un VOR total positivo indica que el mánager ha extraído más puntos que la mediana de cada ronda; un VOR negativo indica rendimiento por debajo de lo esperado por sus picks." />
          </span>
        }
        subtitle="Quién ha sacado mayor rendimiento relativo a la posición de sus rondas."
        icon={<Award />}
        filename={`draft-vor-equipos-${season}`}
        toolbarProps={{
          onCopyText: handleCopyTeamVorText,
          isTextCopying: copyingKey === "team-vor",
        }}
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Evalúa qué mánager ha extraído más rendimiento relativo respecto al valor esperado de sus rondas, premiando los aciertos en rondas medias y tardías."
          formula="VOR Total = Suma del VOR de toda la plantilla · VOR / Pick = VOR Total ÷ nº de elecciones · Aciertos (>Med) = Picks que superan la mediana de su ronda."
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                <th className="py-2.5 px-3">Equipo</th>
                <th className="py-2.5 px-3 text-right">VOR Total</th>
                <th className="py-2.5 px-3 text-right">
                  <MetricInfoHint
                    label="VOR / Pick"
                    description="Valor medio sobre la mediana de ronda por cada ciclista drafteado."
                    align="right"
                  />
                </th>
                <th className="py-2.5 px-3 text-right">Aciertos (&gt;Med)</th>
                <th className="py-2.5 px-3">Mejor Robo</th>
                <th className="py-2.5 pl-3 pr-4">Mayor Bluff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
              {teamVorRanking.map((team, idx) => {
                const hitRate =
                  team.picksCount > 0
                    ? Math.round((team.positiveVorCount / team.picksCount) * 100)
                    : 0;
                return (
                  <tr
                    key={team.jugador}
                    className="hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {team.nombreEquipo}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {team.totalPoints.toLocaleString()} pts totales
                      </div>
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-mono tabular-nums font-bold",
                        team.totalVor > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : team.totalVor < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-slate-500 dark:text-slate-400"
                      )}
                    >
                      {formatSigned(team.totalVor)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {formatSigned(team.avgVor)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {team.positiveVorCount}/{team.picksCount}{" "}
                      <span className="text-slate-400 dark:text-slate-500">({hitRate}%)</span>
                    </td>
                    <td className="py-2.5 px-3 text-xs">
                      {team.bestPick && team.bestPick.vor > 0 ? (
                        <div className="whitespace-nowrap">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {team.bestPick.ciclista}
                          </span>{" "}
                          <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                            R{team.bestPick.ronda} ({formatSigned(team.bestPick.vor, 0)})
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-xs">
                      {team.worstPick && team.worstPick.vor < 0 ? (
                        <div className="whitespace-nowrap">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {team.worstPick.ciclista}
                          </span>{" "}
                          <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400 font-semibold">
                            R{team.worstPick.ronda} ({formatSigned(team.worstPick.vor, 0)})
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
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
