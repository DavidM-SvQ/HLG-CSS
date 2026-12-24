import React from "react";
import { TrendingUp, TrendingDown, Minus, User } from "lucide-react";
import { cn } from "../../../../lib/utils";
import { formatNumberSpanish } from "../../../../lib/data-processing";
import { getTeamOrderFormatted } from "../../../../lib/formatters";
import { TeamDailyStat } from "../hooks/useDailyEvolutionData";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../../ui/MyTeamBadge";

interface DailyPointsRowProps {
  team: TeamDailyStat;
  index: number;
  isCompact: boolean;
  isExpanded: boolean;
  teamColor?: string;
  formattedSelectedDate: string;
  onToggleExpand: (teamKey: string) => void;
}

export const DailyPointsRow = React.memo(function DailyPointsRow({
  team,
  index,
  isCompact,
  isExpanded,
  teamColor,
  formattedSelectedDate,
  onToggleExpand,
}: DailyPointsRowProps) {
  const isMyTeamFn = useIsMyTeam();
  const isMyTeam = isMyTeamFn(team.nombreEquipo, team.jugador);
  const hasPoints = team.puntosDia > 0;
  const { cleanName, order, fullName } = getTeamOrderFormatted(team.nombreEquipo, team.orden);

  return (
    <React.Fragment>
      <tr
        className={cn(
          "transition-colors",
          isMyTeam
            ? MY_TEAM_ROW_CLASS
            : index % 2 === 1
            ? "bg-slate-50/35 dark:bg-slate-800/30 hover:bg-slate-50/80 dark:hover:bg-slate-800/70"
            : "bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/70",
          hasPoints && "font-medium"
        )}
      >
        {/* Pos Previa */}
        <td
          className={cn(
            "text-center text-slate-500 dark:text-slate-400 font-mono tabular-nums",
            isCompact ? "py-1.5 px-2 text-xs" : "py-2.5 px-3 text-sm"
          )}
        >
          {team.posPrevia}º
        </td>

        {/* Equipo */}
        <td
          className={cn(
            "text-slate-900 dark:text-slate-100 whitespace-nowrap",
            isCompact ? "py-1.5 px-3 text-xs" : "py-2.5 px-4 text-sm"
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            {teamColor && (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: teamColor }}
              />
            )}
            <span
              className="font-semibold text-slate-900 dark:text-slate-100 truncate inline-flex items-center gap-1.5"
              title={`${fullName}${team.jugador ? ` (${team.jugador})` : ""}`}
            >
              {isMyTeam && <MyTeamBadge compact />}
              <span>{cleanName}</span>
              {order && (
                <span className="font-mono text-slate-400 dark:text-slate-500 font-normal text-[11px] sm:text-xs">
                  [#{order}]
                </span>
              )}
            </span>
          </div>
        </td>

        {/* Pts Día */}
        <td
          className={cn(
            "text-right font-mono tabular-nums font-bold",
            isCompact ? "py-1.5 px-3 text-xs" : "py-2.5 px-4 text-sm",
            hasPoints ? "text-emerald-700 dark:text-emerald-400" : "text-slate-400 dark:text-slate-600 font-normal"
          )}
        >
          {hasPoints ? (
            <span className="inline-block bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-200/70 dark:border-emerald-500/30">
              +{formatNumberSpanish(team.puntosDia)}
            </span>
          ) : (
            "0"
          )}
        </td>

        {/* Nueva Pos */}
        <td
          className={cn(
            "text-center font-bold font-mono tabular-nums",
            isCompact ? "py-1.5 px-2.5 text-xs" : "py-2.5 px-3.5 text-sm",
            team.posNueva === 1
              ? "text-amber-600 dark:text-amber-400 font-black text-sm"
              : team.posNueva <= 3
              ? "text-slate-900 dark:text-slate-100 font-black"
              : "text-slate-800 dark:text-slate-200"
          )}
        >
          <span
            className={cn(
              "inline-flex items-center justify-center rounded-md px-1.5 py-0.5",
              team.posNueva === 1
                ? "bg-amber-100 dark:bg-amber-400/20 text-amber-900 dark:text-amber-300"
                : team.posNueva === 2
                ? "bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100"
                : team.posNueva === 3
                ? "bg-orange-100 dark:bg-orange-500/20 text-orange-900 dark:text-orange-300"
                : ""
            )}
          >
            {team.posNueva}º
          </span>
        </td>

        {/* Delta Posición */}
        <td
          className={cn(
            "text-center font-mono tabular-nums",
            isCompact ? "py-1.5 px-2.5 text-xs" : "py-2.5 px-3.5 text-sm"
          )}
        >
          {team.deltaPos > 0 ? (
            <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/30">
              <TrendingUp className="w-3.5 h-3.5" />
              +{team.deltaPos}
            </span>
          ) : team.deltaPos < 0 ? (
            <span className="inline-flex items-center gap-0.5 text-rose-700 dark:text-rose-300 font-bold bg-rose-50 dark:bg-rose-500/15 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-500/30">
              <TrendingDown className="w-3.5 h-3.5" />
              {team.deltaPos}
            </span>
          ) : (
            <span className="text-slate-400 dark:text-slate-500 inline-flex items-center gap-0.5">
              <Minus className="w-3 h-3" />
            </span>
          )}
        </td>

        {/* Pts Totales */}
        <td
          className={cn(
            "text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100",
            isCompact ? "py-1.5 px-3 text-xs" : "py-2.5 px-4 text-sm"
          )}
        >
          {formatNumberSpanish(team.puntosAcumulados)}
        </td>

        {/* Dif Líder */}
        <td
          className={cn(
            "text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 hidden sm:table-cell text-xs",
            isCompact ? "py-1.5 px-2.5" : "py-2.5 px-3"
          )}
        >
          {team.difLider === 0 ? (
            <span className="text-amber-600 dark:text-amber-400 font-semibold">Líder</span>
          ) : (
            `${formatNumberSpanish(team.difLider)}`
          )}
        </td>

        {/* Ciclistas Button */}
        <td
          className={cn(
            "text-center",
            isCompact ? "py-1.5 px-3" : "py-2.5 px-4"
          )}
        >
          {team.ciclistasDia.length > 0 ? (
            <button
              type="button"
              onClick={() => onToggleExpand(team.teamKey)}
              className={cn(
                "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer",
                isExpanded
                  ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                  : "bg-amber-50 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-400/25 border border-amber-200 dark:border-amber-400/30"
              )}
              title="Ver corredores que puntuaron hoy"
            >
              <User className="w-3 h-3" />
              <span>{team.ciclistasDia.length}</span>
            </button>
          ) : (
            <span className="text-slate-300 dark:text-slate-600 text-xs">-</span>
          )}
        </td>
      </tr>

      {/* Expandable Cyclist Breakdown Row */}
      {isExpanded && team.ciclistasDia.length > 0 && (
        <tr className="bg-amber-50/40 dark:bg-slate-800/70 border-b border-amber-100 dark:border-slate-700">
          <td colSpan={8} className="p-3 pl-8">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider">
                Corredores de {fullName} que puntuaron el {formattedSelectedDate}:
              </span>
              <div className="flex flex-wrap gap-2 pt-0.5">
                {team.ciclistasDia.map((c, cIdx) => (
                  <div
                    key={cIdx}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs shadow-2xs flex items-center gap-1.5"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{c.ciclista}</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      ({c.carrera} {c.etapa ? `· ${c.etapa}` : ""})
                    </span>
                    <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 ml-1">
                      +{c.puntos} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </td>
        </tr>
      )}
    </React.Fragment>
  );
});
