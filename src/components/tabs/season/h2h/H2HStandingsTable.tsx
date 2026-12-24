import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Trophy, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { SortableHeader } from "../../../ui/SortableHeader";
import { PixelMedal } from "../../../ui/PixelArtIcons";
import { MetricExplanationBox } from "../../draft/strategy/MetricExplanationBox";
import { useTableSort, compareNumbers, compareStrings } from "../../../../hooks/useTableSort";
import { cn } from "../../../../lib/utils";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";
import type { H2HGranularity, H2HStandingRow } from "./useSeasonH2HData";

interface H2HStandingsTableProps {
  season: string;
  granularity: H2HGranularity;
  categoryLabel: string;
  eventsCount: number;
  standings: H2HStandingRow[];
  onInspectRivalry?: (playerA: string, playerBName: string) => void;
}

type H2HSortKey =
  | "equipo"
  | "realRank"
  | "rankDelta"
  | "h2hPoints"
  | "wins"
  | "draws"
  | "losses"
  | "winRatePct"
  | "rivalsDominated"
  | "avgDuelMargin";

export const H2HStandingsTable: React.FC<H2HStandingsTableProps> = ({
  season,
  granularity,
  categoryLabel,
  eventsCount,
  standings,
  onInspectRivalry,
}) => {
  const [isCopying, setIsCopying] = useState(false);
  const isMyTeamFn = useIsMyTeam();

  const sort = useTableSort<H2HSortKey>("h2hPoints", "desc", [
    "equipo",
    "realRank",
  ]);

  const sortedStandings = useMemo(() => {
    const dir = sort.sortDir === "asc" ? 1 : -1;
    return [...standings].sort((a, b) => {
      let cmp = 0;
      switch (sort.sortKey) {
        case "equipo":
          cmp = compareStrings(a.nombreEquipo, b.nombreEquipo);
          break;
        case "realRank":
          cmp = compareNumbers(a.realRank, b.realRank);
          break;
        case "rankDelta":
          cmp = compareNumbers(a.rankDelta, b.rankDelta);
          break;
        case "h2hPoints":
          cmp =
            compareNumbers(a.h2hPoints, b.h2hPoints) ||
            compareNumbers(a.winRatePct, b.winRatePct);
          break;
        case "wins":
          cmp = compareNumbers(a.wins, b.wins);
          break;
        case "draws":
          cmp = compareNumbers(a.draws, b.draws);
          break;
        case "losses":
          cmp = compareNumbers(a.losses, b.losses);
          break;
        case "winRatePct":
          cmp = compareNumbers(a.winRatePct, b.winRatePct);
          break;
        case "rivalsDominated":
          cmp = compareNumbers(a.rivalsDominated, b.rivalsDominated);
          break;
        case "avgDuelMargin":
          cmp = compareNumbers(a.avgDuelMargin, b.avgDuelMargin);
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return compareNumbers(a.h2hRank, b.h2hRank);
    });
  }, [standings, sort.sortKey, sort.sortDir]);

  const unitLabel = granularity === "race" ? "carrera" : "etapa/jornada";
  const teamsCount = standings.length;
  const rivalsPerTeam = Math.max(0, teamsCount - 1);
  const duelsPerTeam = rivalsPerTeam * eventsCount;

  const handleCopyText = async () => {
    try {
      setIsCopying(true);
      const lines = [
        `⚔️ LIGA VIRTUAL CARA A CARA (H2H) — Temporada ${season}`,
        `Formato Todos contra Todos: ${teamsCount} equipos × ${eventsCount} ${granularity === "race" ? "carreras" : "jornadas"} = ${duelsPerTeam} duelos/equipo · Filtro: ${categoryLabel}`,
        "Sistema: Victoria = 3 pts · Empate = 1 pt · Derrota = 0 pts (sin ciclistas = 0 pts en la prueba)",
        "",
        ...sortedStandings.map((r, idx) => {
          const deltaStr =
            r.rankDelta > 0 ? ` (+${r.rankDelta} vs real)` : r.rankDelta < 0 ? ` (${r.rankDelta} vs real)` : " (= real)";
          return `${idx + 1}. ${r.nombreEquipo} — ${r.h2hPoints} pts H2H | ${r.wins}V-${r.draws}E-${r.losses}D (${r.winRatePct.toFixed(1)}%) | Domina ${r.rivalsDominated}/${r.totalRivals}${deltaStr}`;
        }),
      ];
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Clasificación H2H copiada al portapapeles");
    } catch {
      toast.error("No se pudo copiar la clasificación H2H");
    } finally {
      setTimeout(() => setIsCopying(false), 1200);
    }
  };

  return (
    <ReportCard
      title="Clasificación Virtual — Liga Cara a Cara (H2H)"
      subtitle={`Todos contra todos en cada ${unitLabel}: ${eventsCount} eventos × ${rivalsPerTeam} rivales = ${duelsPerTeam} duelos por equipo (${categoryLabel}).`}
      icon={<Trophy />}
      filename={`liga-h2h-${granularity}-${season}`}
      toolbarProps={{
        onCopyText: handleCopyText,
        isTextCopying: isCopying,
      }}
      bodyClassName="p-0"
    >
      <MetricExplanationBox
        meaning={`Formato 'Todos contra Todos' (All-Play-All): en cada ${unitLabel} disputada, los ${teamsCount} equipos compiten simultáneamente contra los otros ${rivalsPerTeam} rivales. Si un equipo no lleva ciclistas o no puntúa, participa con 0 pts (pierde ante quien puntúe y empata 0–0 con quien también sume 0). Así todos disputan exactamente los mismos ${duelsPerTeam} duelos.`}
        formula={`En cada ${unitLabel}, por cada rival al que superas en puntos: Victoria (+3 pts H2H); si igualáis puntos (incluido 0–0): Empate (+1 pt H2H); si sumas menos: Derrota (0 pts). Efectiv. % = (V + 0,5 × E) ÷ Duelos × 100 · Δ Pos = Puesto Real − Puesto H2H.`}
      />

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[880px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="py-2.5 pl-4 pr-2 w-12 text-center">#</th>
              <SortableHeader
                label="Equipo"
                sortKey="equipo"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={(k) => sort.toggleSort(k as H2HSortKey)}
                meaning="Equipo fantasy participante en la liga virtual cara a cara."
                formula="Nombre del equipo junto a sus puntos reales totales de la temporada."
                className="py-2.5 px-3"
              />
              <SortableHeader
                label="Real"
                sortKey="realRank"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={(k) => sort.toggleSort(k as H2HSortKey)}
                meaning="Posición actual del equipo en la clasificación general por puntos totales."
                formula="Ranking oficial ordenado por suma acumulada de puntos fantasy."
                align="center"
                className="py-2.5 px-2.5"
              />
              <SortableHeader
                label="Δ Pos"
                sortKey="rankDelta"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={(k) => sort.toggleSort(k as H2HSortKey)}
                meaning="Diferencia entre el puesto real y el puesto H2H. Positivo (+) indica un equipo más competitivo y regular en duelos directos que en puntos brutos."
                formula="Posición en clasificación real − Posición en clasificación virtual H2H."
                align="center"
                className="py-2.5 px-2.5"
              />
              <SortableHeader
                label="Pts H2H"
                sortKey="h2hPoints"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={(k) => sort.toggleSort(k as H2HSortKey)}
                meaning="Puntuación total en la liga virtual todos contra todos."
                formula="(Victorias × 3) + (Empates × 1)."
                align="right"
                className="py-2.5 px-3"
              />
              <SortableHeader
                label="V"
                sortKey="wins"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={(k) => sort.toggleSort(k as H2HSortKey)}
                meaning="Número total de duelos directos ganados contra otros mánagers."
                formula={`Suma de enfrentamientos por ${unitLabel} donde el equipo superó en puntos al rival.`}
                align="right"
                className="py-2.5 px-2.5"
              />
              <SortableHeader
                label="E"
                sortKey="draws"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={(k) => sort.toggleSort(k as H2HSortKey)}
                meaning="Número total de duelos empatados a puntos con otros mánagers."
                formula="Enfrentamientos con idéntica puntuación en la prueba (incluidos los empates 0–0 cuando ninguno de los dos puntúa)."
                align="right"
                className="py-2.5 px-2.5"
              />
              <SortableHeader
                label="D"
                sortKey="losses"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={(k) => sort.toggleSort(k as H2HSortKey)}
                meaning="Número total de duelos directos perdidos contra otros mánagers."
                formula={`Suma de enfrentamientos por ${unitLabel} donde el equipo anotó menos puntos que el rival.`}
                align="right"
                className="py-2.5 px-2.5"
              />
              <SortableHeader
                label="Efectiv. %"
                sortKey="winRatePct"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={(k) => sort.toggleSort(k as H2HSortKey)}
                meaning="Porcentaje de éxito global en enfrentamientos directos."
                formula="((Victorias + 0,5 × Empates) ÷ Total de duelos disputados) × 100."
                align="right"
                className="py-2.5 px-3"
              />
              <SortableHeader
                label="Domina"
                sortKey="rivalsDominated"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={(k) => sort.toggleSort(k as H2HSortKey)}
                meaning="Cuántos rivales distintos de la liga tienen balance particular perdido frente a este equipo."
                formula="Recuento de rivales frente a los cuales Victorias > Derrotas (sobre el total de rivales)."
                align="center"
                className="py-2.5 px-3"
              />
              <SortableHeader
                label="Margen"
                sortKey="avgDuelMargin"
                activeSortKey={sort.sortKey}
                sortDirection={sort.sortDir}
                onSort={(k) => sort.toggleSort(k as H2HSortKey)}
                meaning="Diferencia media de puntos fantasy en cada duelo directo."
                formula="Σ (Puntos del equipo − Puntos del rival) ÷ Total de duelos disputados."
                align="right"
                className="py-2.5 px-3"
              />
              <SortableHeader
                label="Rival Favorito / Bestia Negra"
                meaning="Rival frente al que tiene mejor saldo (V−D) y rival que más le complica la temporada."
                formula="Máximo y mínimo saldo particular (Victorias − Derrotas) contra un mismo oponente. Pulsa para inspeccionar el duelo."
                className="py-2.5 pl-3 pr-4"
              />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
            {sortedStandings.map((row, idx) => {
              const isMyTeam = isMyTeamFn(row.nombreEquipo, row.jugador);
              return (
              <tr
                key={row.jugador}
                className={cn(
                  "hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors",
                  isMyTeam && MY_TEAM_ROW_CLASS
                )}
              >
                <td className="py-2.5 pl-4 pr-2 text-center">
                  <div className="flex items-center justify-center">
                    {idx < 3 && sort.sortKey === "h2hPoints" && sort.sortDir === "desc" ? (
                      <PixelMedal
                        place={(idx + 1) as 1 | 2 | 3}
                        className="w-5 h-5"
                        title={`${idx + 1}º en Liga H2H`}
                      />
                    ) : (
                      <span className="font-mono tabular-nums text-xs font-bold text-slate-500 dark:text-slate-400">
                        {idx + 1}
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap flex items-center gap-1.5">
                    {isMyTeam && <MyTeamBadge compact />}
                    <span>{row.nombreEquipo}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {row.realPoints.toLocaleString()} pts reales · {row.duels} duelos
                  </div>
                </td>
                <td className="py-2.5 px-2.5 text-center font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                  #{row.realRank}
                </td>
                <td className="py-2.5 px-2.5 text-center">
                  {row.rankDelta > 0 ? (
                    <span className="inline-flex items-center gap-0.5 text-xs font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                      <ArrowUpRight className="w-3.5 h-3.5" />+{row.rankDelta}
                    </span>
                  ) : row.rankDelta < 0 ? (
                    <span className="inline-flex items-center gap-0.5 text-xs font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      {row.rankDelta}
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
                      <Minus className="w-3 h-3" />
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums font-black text-slate-950 dark:text-amber-300">
                  {row.h2hPoints.toLocaleString()}
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                  {row.wins}
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                  {row.draws}
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                  {row.losses}
                </td>
                <td className="py-2.5 px-3 text-right">
                  <div className="inline-flex items-center gap-2 justify-end">
                    <div className="hidden lg:block w-14 h-1.5 bg-slate-100 dark:bg-[#262c38] rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          row.winRatePct >= 55
                            ? "bg-emerald-500 dark:bg-emerald-400"
                            : row.winRatePct >= 45
                            ? "bg-amber-500 dark:bg-amber-400"
                            : "bg-rose-500 dark:bg-rose-400"
                        )}
                        style={{ width: `${Math.min(100, row.winRatePct)}%` }}
                      />
                    </div>
                    <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 text-xs">
                      {row.winRatePct.toFixed(1)}%
                    </span>
                  </div>
                </td>
                <td className="py-2.5 px-3 text-center font-mono tabular-nums text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {row.rivalsDominated}
                  </span>
                  <span className="text-slate-400 dark:text-slate-500">
                    /{row.totalRivals}
                  </span>
                </td>
                <td
                  className={cn(
                    "py-2.5 px-3 text-right font-mono tabular-nums text-xs font-semibold",
                    row.avgDuelMargin > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : row.avgDuelMargin < 0
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-slate-500 dark:text-slate-400"
                  )}
                >
                  {row.avgDuelMargin > 0 ? "+" : ""}
                  {row.avgDuelMargin.toFixed(1)}
                </td>
                <td className="py-2.5 pl-3 pr-4 text-xs">
                  <div className="flex flex-col gap-0.5">
                    {row.favoriteVictim ? (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectRivalry?.(row.jugador, row.favoriteVictim!.nombreEquipo)
                        }
                        className="text-left hover:underline cursor-pointer whitespace-nowrap"
                        title="Pulsar para ver el cara a cara completo"
                      >
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          ↑ {row.favoriteVictim.nombreEquipo}
                        </span>{" "}
                        <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                          ({row.favoriteVictim.wins}-{row.favoriteVictim.losses})
                        </span>
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                    {row.nemesis ? (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectRivalry?.(row.jugador, row.nemesis!.nombreEquipo)
                        }
                        className="text-left hover:underline cursor-pointer whitespace-nowrap"
                        title="Pulsar para ver el cara a cara completo"
                      >
                        <span className="text-rose-600 dark:text-rose-400 font-semibold">
                          ↓ {row.nemesis.nombreEquipo}
                        </span>{" "}
                        <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                          ({row.nemesis.wins}-{row.nemesis.losses})
                        </span>
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </ReportCard>
  );
};
