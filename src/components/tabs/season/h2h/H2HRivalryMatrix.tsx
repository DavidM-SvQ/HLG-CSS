import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Grid3X3 } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../ui/tooltip";
import { MetricExplanationBox } from "../../draft/strategy/MetricExplanationBox";
import { cn } from "../../../../lib/utils";
import { useIsMyTeam, MY_TEAM_STICKY_CELL_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";
import type {
  H2HCellStats,
  H2HGranularity,
  H2HStandingRow,
} from "./useSeasonH2HData";

interface H2HRivalryMatrixProps {
  season: string;
  granularity: H2HGranularity;
  categoryLabel: string;
  standings: H2HStandingRow[];
  matrix: Record<string, Record<string, H2HCellStats>>;
  selectedPair: { playerA: string; playerB: string } | null;
  onSelectPair: (playerA: string, playerB: string) => void;
}

function getHeatmapCellClasses(cell: H2HCellStats, isSelected: boolean): string {
  const baseRing = isSelected
    ? "ring-2 ring-inset ring-amber-500 dark:ring-amber-400 z-10"
    : "";

  if (cell.duels === 0) {
    return cn(
      "bg-slate-50 dark:bg-[#181c23] text-slate-400 dark:text-slate-500",
      baseRing
    );
  }
  if (cell.winRatePct >= 65) {
    return cn(
      "bg-emerald-600/90 dark:bg-emerald-500/35 text-white dark:text-emerald-200 font-bold",
      baseRing
    );
  }
  if (cell.winRatePct >= 53) {
    return cn(
      "bg-emerald-100 dark:bg-emerald-500/18 text-emerald-900 dark:text-emerald-300 font-semibold",
      baseRing
    );
  }
  if (cell.winRatePct <= 35) {
    return cn(
      "bg-rose-600/90 dark:bg-rose-500/35 text-white dark:text-rose-200 font-bold",
      baseRing
    );
  }
  if (cell.winRatePct <= 47) {
    return cn(
      "bg-rose-100 dark:bg-rose-500/18 text-rose-900 dark:text-rose-300 font-semibold",
      baseRing
    );
  }
  return cn(
    "bg-slate-100/90 dark:bg-[#242934] text-slate-700 dark:text-slate-200 font-medium",
    baseRing
  );
}

export const H2HRivalryMatrix: React.FC<H2HRivalryMatrixProps> = ({
  season,
  granularity,
  categoryLabel,
  standings,
  matrix,
  selectedPair,
  onSelectPair,
}) => {
  const [orderBy, setOrderBy] = useState<"h2h" | "real">("h2h");
  const [isCopying, setIsCopying] = useState(false);
  const isMyTeamFn = useIsMyTeam();

  const orderedTeams = useMemo(() => {
    const list = [...standings];
    if (orderBy === "real") {
      return list.sort((a, b) => a.realRank - b.realRank);
    }
    return list.sort((a, b) => a.h2hRank - b.h2hRank);
  }, [standings, orderBy]);

  const unitLabel = granularity === "race" ? "carrera" : "etapa/jornada";

  const handleCopyText = async () => {
    try {
      setIsCopying(true);
      const lines = [
        `📊 MATRIZ DE RIVALIDADES H2H (${categoryLabel}) — Temporada ${season}`,
        `Formato: Equipo (Fila) vs Rival (Columna) = V-D por ${unitLabel}`,
        "",
        ...orderedTeams.map((rowTeam, idx) => {
          const domCount = rowTeam.rivalsDominated;
          const fav = rowTeam.favoriteVictim
            ? `Mejor: ${rowTeam.favoriteVictim.nombreEquipo} (${rowTeam.favoriteVictim.wins}-${rowTeam.favoriteVictim.losses})`
            : "";
          const nem = rowTeam.nemesis
            ? `Peor: ${rowTeam.nemesis.nombreEquipo} (${rowTeam.nemesis.wins}-${rowTeam.nemesis.losses})`
            : "";
          return `${idx + 1}. ${rowTeam.nombreEquipo} — Domina ${domCount}/${rowTeam.totalRivals}${fav ? ` | ${fav}` : ""}${nem ? ` | ${nem}` : ""}`;
        }),
      ];
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Resumen de matriz copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el resumen de la matriz");
    } finally {
      setTimeout(() => setIsCopying(false), 1200);
    }
  };

  return (
    <ReportCard
      title="Matriz de Rivalidades (N × N)"
      subtitle="Lee siempre Fila contra Columna (V−D). Pulsa en cualquier celda para abrir el Cara a Cara detallado."
      icon={<Grid3X3 />}
      filename={`matriz-rivalidades-h2h-${granularity}-${season}`}
      toolbarProps={{
        onCopyText: handleCopyText,
        isTextCopying: isCopying,
      }}
      headerExtra={
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5 copy-button-ignore">
          <button
            type="button"
            onClick={() => setOrderBy("h2h")}
            className={cn(
              "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
              orderBy === "h2h"
                ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            )}
          >
            Orden H2H
          </button>
          <button
            type="button"
            onClick={() => setOrderBy("real")}
            className={cn(
              "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
              orderBy === "real"
                ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            )}
          >
            Orden Real
          </button>
        </div>
      }
      bodyClassName="p-0"
    >
      <MetricExplanationBox
        meaning={`Mapa de calor con todos los enfrentamientos directos de la liga. Cada pareja se mide en absolutamente todas las ${granularity === "race" ? "carreras" : "jornadas"} (si un equipo no lleva ciclistas o no puntúa, compite con 0 pts). Cada celda muestra el saldo V−D (y empates debajo) del equipo de la fila frente al de la columna.`}
        formula={`Verde intenso = efectividad ≥ 65% de la fila sobre la columna · Verde suave = 53–64% · Gris = duelo igualado (48–52%) · Rojo = dominio de la columna. Pasa el cursor sobre cualquier celda para ver el saldo completo y pulsa para abrir el detalle por ${unitLabel}.`}
      />

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/90 dark:bg-[#21252f]/90 border-b border-slate-200 dark:border-[#2f3644]">
              <th className="sticky left-0 z-20 bg-slate-50 dark:bg-[#21252f] py-2.5 pl-4 pr-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-[#2f3644] min-w-[140px]">
                Fila vs Columna
              </th>
              {orderedTeams.map((colTeam, colIdx) => {
                const isMyCol = isMyTeamFn(colTeam.nombreEquipo, colTeam.jugador);
                return (
                <th
                  key={colTeam.jugador}
                  title={colTeam.nombreEquipo}
                  className={cn(
                    "py-2.5 px-1.5 text-center font-bold text-[10px] border-l border-slate-100 dark:border-[#262c38] min-w-[66px] max-w-[82px]",
                    isMyCol
                      ? "bg-amber-100/90 dark:bg-amber-400/20 text-amber-900 dark:text-amber-300"
                      : "text-slate-600 dark:text-slate-300"
                  )}
                >
                  <div className="text-[9px] font-mono text-slate-400 dark:text-slate-500 leading-none mb-0.5">
                    #{colIdx + 1}
                  </div>
                  <div className="truncate flex items-center justify-center gap-0.5">
                    {isMyCol && <MyTeamBadge compact />}
                    <span className="truncate">{colTeam.shortName}</span>
                  </div>
                </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#262c38]">
            {orderedTeams.map((rowTeam, rowIdx) => {
              const isMyRow = isMyTeamFn(rowTeam.nombreEquipo, rowTeam.jugador);
              return (
              <tr key={rowTeam.jugador}>
                <th
                  scope="row"
                  className={cn(
                    "sticky left-0 z-10 py-2 pl-4 pr-3 text-left font-semibold border-r border-slate-200 dark:border-[#2f3644] whitespace-nowrap",
                    isMyRow
                      ? cn(MY_TEAM_STICKY_CELL_CLASS, "text-amber-950 dark:text-amber-200 shadow-[inset_3px_0_0_0_#f59e0b]")
                      : "bg-white dark:bg-[#1a1d24] text-slate-900 dark:text-slate-100"
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono tabular-nums text-[10px] text-slate-400 dark:text-slate-500 w-4">
                      {rowIdx + 1}.
                    </span>
                    {isMyRow && <MyTeamBadge compact />}
                    <span className="truncate max-w-[125px]" title={rowTeam.nombreEquipo}>
                      {rowTeam.nombreEquipo}
                    </span>
                  </div>
                </th>

                {orderedTeams.map((colTeam) => {
                  if (rowTeam.jugador === colTeam.jugador) {
                    return (
                      <td
                        key={colTeam.jugador}
                        className="bg-slate-100/80 dark:bg-[#13161c] text-center text-slate-300 dark:text-slate-600 font-mono border-l border-slate-100 dark:border-[#262c38] select-none"
                      >
                        —
                      </td>
                    );
                  }

                  const cell = matrix[rowTeam.jugador]?.[colTeam.jugador];
                  if (!cell) return <td key={colTeam.jugador} />;

                  const isSelected = Boolean(
                    selectedPair &&
                      ((selectedPair.playerA === rowTeam.jugador &&
                        selectedPair.playerB === colTeam.jugador) ||
                        (selectedPair.playerA === colTeam.jugador &&
                          selectedPair.playerB === rowTeam.jugador))
                  );

                  return (
                    <td
                      key={colTeam.jugador}
                      className="p-0 border-l border-slate-100 dark:border-[#262c38]"
                    >
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <button
                              type="button"
                              onClick={() => onSelectPair(rowTeam.jugador, colTeam.jugador)}
                              className={cn(
                                "w-full h-full min-h-[40px] px-1 py-1.5 flex flex-col items-center justify-center font-mono tabular-nums transition-all cursor-pointer hover:brightness-95 dark:hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                                getHeatmapCellClasses(cell, isSelected)
                              )}
                            >
                              <span className="text-[11px] leading-tight">
                                {cell.wins}-{cell.losses}
                              </span>
                              {cell.draws > 0 && (
                                <span className="text-[9px] opacity-75 leading-none mt-0.5">
                                  {cell.draws}E
                                </span>
                              )}
                            </button>
                          }
                        />
                        <TooltipContent
                          side="top"
                          sideOffset={6}
                          className="w-60 flex-col items-start gap-1 rounded-xl bg-slate-900 dark:bg-[#0f1117] text-slate-100 border border-slate-700/80 px-3 py-2.5 shadow-xl text-left font-normal"
                        >
                          <span className="font-bold text-amber-300 text-xs block">
                            {rowTeam.nombreEquipo} vs {colTeam.nombreEquipo}
                          </span>
                          <span className="text-[11px] text-slate-200 font-mono tabular-nums block">
                            Balance: <strong>{cell.wins}V</strong> · {cell.draws}E ·{" "}
                            <strong>{cell.losses}D</strong> ({cell.winRatePct.toFixed(1)}%)
                          </span>
                          <span className="text-[11px] text-slate-300 font-mono tabular-nums block">
                            Puntos: {cell.ptsFor.toLocaleString()} – {cell.ptsAgainst.toLocaleString()} (
                            {cell.netDiff > 0 ? `+${cell.netDiff}` : cell.netDiff})
                          </span>
                          <span className="text-[10px] text-slate-400 block pt-0.5 border-t border-slate-700/70 w-full">
                            Pulsa en la celda para abrir el Cara a Cara detallado.
                          </span>
                        </TooltipContent>
                      </Tooltip>
                    </td>
                  );
                })}
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Compact color legend */}
      <div className="px-4 py-3 border-t border-slate-200/80 dark:border-[#2f3644] bg-slate-50/50 dark:bg-[#15181e]/70 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-300">Leyenda (Fila vs Columna):</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-emerald-600/90 dark:bg-emerald-500/40" />
          Dominio claro (≥65%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300/60 dark:border-emerald-500/30" />
          Ventaja (53–64%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-slate-100 dark:bg-[#242934] border border-slate-300/60 dark:border-slate-600" />
          Igualado (48–52%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-rose-100 dark:bg-rose-500/20 border border-rose-300/60 dark:border-rose-500/30" />
          Desventaja (36–47%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-rose-600/90 dark:bg-rose-500/40" />
          Dominado (≤35%)
        </span>
      </div>
    </ReportCard>
  );
};
