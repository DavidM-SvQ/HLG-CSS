import React, { useState } from "react";
import { toast } from "sonner";
import { ClipboardCheck, AlertTriangle, ChevronDown, ChevronRight } from "lucide-react";
import { ReportCard } from "../../../ui/ReportCard";
import { EmptyState } from "../../../ui/EmptyState";
import { cn } from "../../../../lib/utils";
import { MetricInfoHint } from "./MetricInfoHint";
import { MetricExplanationBox } from "./MetricExplanationBox";
import type {
  TeamBadLuckRow,
  TeamStartlistConversionRow,
} from "./useManagerStrategyData";

interface StrategyStartlistBadLuckSectionProps {
  season: string;
  teamStartlistConversion: TeamStartlistConversionRow[];
  startlistRacesCompletedCount: number;
  startlistRacesTotalCount: number;
  teamBadLuck: TeamBadLuckRow[];
  totalLeagueRetirements: number;
}

export const StrategyStartlistBadLuckSection: React.FC<StrategyStartlistBadLuckSectionProps> = ({
  season,
  teamStartlistConversion,
  startlistRacesCompletedCount,
  startlistRacesTotalCount,
  teamBadLuck,
  totalLeagueRetirements,
}) => {
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const [copyingKey, setCopyingKey] = useState<string | null>(null);

  const activeStartlistRows = teamStartlistConversion.filter((r) => r.convocados > 0);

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

  const handleCopyStartlistText = () => {
    const lines = [
      `🎯 TASA DE CONVERSIÓN DE STARTLIST — Temporada ${season}`,
      `Carreras con startlist y resultados: ${startlistRacesCompletedCount}`,
      "",
      ...activeStartlistRows.map(
        (r, i) =>
          `${i + 1}. ${r.nombreEquipo} — ${r.conversionRate.toFixed(1)}% (${r.puntuaron}/${r.convocados}) | ${r.avgPtsPerStarter.toFixed(1)} pts/convocado | ${r.puntosGenerados} pts`
      ),
    ];
    copyTextBlock("startlist-conv", lines.join("\n"));
  };

  const handleCopyBadLuckText = () => {
    const lines = [
      `🚑 ÍNDICE DE MALA SUERTE (ABANDONOS) — Temporada ${season}`,
      `Total bajas registradas en liga: ${totalLeagueRetirements}`,
      "",
      ...teamBadLuck.map(
        (r, i) =>
          `${i + 1}. ${r.nombreEquipo} — ${r.totalRetirements} bajas (DNF: ${r.dnfCount}, DNS: ${r.dnsCount}${r.otherRetCount > 0 ? `, Otros: ${r.otherRetCount}` : ""}) | ~${r.estimatedLostDays} días perdidos | Tasa: ${r.retirementRate.toFixed(1)}%`
      ),
    ];
    copyTextBlock("bad-luck", lines.join("\n"));
  };

  return (
    <div className="space-y-6">
      {/* 1. Tasa de Conversión de Startlist */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Tasa de Conversión de Startlist</span>
            <MetricInfoHint description="Cruza las startlists guardadas con los resultados reales de carreras ya disputadas. Calcula qué porcentaje de tus corredores convocados acaba puntuando y cuántos puntos medios aporta cada corredor que tomas en la salida. Las startlists de carreras aún sin resultados no penalizan." />
          </span>
        }
        subtitle={
          startlistRacesTotalCount > 0
            ? `${startlistRacesCompletedCount} carreras cruzadas con resultados (de ${startlistRacesTotalCount} startlists guardadas).`
            : "Efectividad real de los corredores alineados en startlists frente a los puntos conseguidos."
        }
        icon={<ClipboardCheck />}
        filename={`conversion-startlist-${season}`}
        toolbarProps={
          activeStartlistRows.length > 0
            ? {
                onCopyText: handleCopyStartlistText,
                isTextCopying: copyingKey === "startlist-conv",
              }
            : undefined
        }
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Mide la puntería real de cada equipo: qué proporción de los ciclistas alineados en las startlists acaba sumando puntos y cuánto aporta cada salida."
          formula="Cruza las startlists guardadas únicamente con carreras ya disputadas: Conversión % = (Convocados que puntúan ÷ Total convocados) × 100 · Pts / Salida = Puntos generados ÷ Total convocados."
        />
        {activeStartlistRows.length === 0 ? (
          <div className="p-6">
          <EmptyState
            icon={ClipboardCheck}
            title="Sin cruces de startlist disponibles"
            description={
              startlistRacesTotalCount > 0
                ? `Hay ${startlistRacesTotalCount} startlist(s) guardadas, pero todavía no coinciden con carreras que tengan resultados cargados.`
                : "Guarda startlists desde la sección de Gestión de Startlists para medir qué porcentaje de convocados acaba puntuando."
            }
          />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                  <th className="py-2.5 px-3">Equipo</th>
                  <th className="py-2.5 px-3 text-right">Carreras</th>
                  <th className="py-2.5 px-3 text-right">Convocados</th>
                  <th className="py-2.5 px-3 text-right">Puntúan</th>
                  <th className="py-2.5 px-3 text-right">
                    <MetricInfoHint
                      label="Conversión %"
                      description="Porcentaje de corredores alineados en startlist que han sumado al menos 1 punto en esa carrera."
                      align="right"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <MetricInfoHint
                      label="Pts / Salida"
                      description="Puntos medios generados por cada ciclista alineado en la salida."
                      align="right"
                    />
                  </th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Pts Totales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                {activeStartlistRows.map((row, idx) => (
                  <tr
                    key={row.jugador}
                    className="hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {row.nombreEquipo}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {row.racesTracked}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.convocados}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.puntuaron}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <div className="hidden sm:block w-16 h-1.5 bg-slate-100 dark:bg-[#262c38] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 dark:bg-emerald-400 rounded-full"
                            style={{ width: `${Math.min(100, row.conversionRate)}%` }}
                          />
                        </div>
                        <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                          {row.conversionRate.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {row.avgPtsPerStarter.toFixed(1)}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {row.puntosGenerados.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ReportCard>

      {/* 2. Índice de Mala Suerte (Impacto de Abandonos) */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Índice de Mala Suerte (Abandonos)</span>
            <MetricInfoHint description="Recoge todos los abandonos (DNF, DNS, OTL, DSQ, OOT) de ciclistas drafteados en los resultados oficiales, deduplicados por carrera y ciclista. Estima los días de competición perdidos según la etapa en que se produjo la baja respecto a la duración de la prueba." />
          </span>
        }
        subtitle={`Impacto de DNF/DNS/OTL/DSQ por equipo (${totalLeagueRetirements} bajas registradas). Haz clic en un equipo para ver el detalle.`}
        icon={<AlertTriangle />}
        filename={`indice-mala-suerte-${season}`}
        toolbarProps={
          totalLeagueRetirements > 0
            ? {
                onCopyText: handleCopyBadLuckText,
                isTextCopying: copyingKey === "bad-luck",
              }
            : undefined
        }
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Cuantifica cuánto castigan las caídas, enfermedades o descalificaciones (DNF, DNS, OTL, DSQ, OOT) a cada equipo a lo largo de la temporada."
          formula="Bajas únicas por (carrera, ciclista) drafteado · Tasa % = (Bajas ÷ Participaciones totales) × 100 · Días Perdidos (est.) suma las etapas restantes desde el abandono (1 día en clásicas) · Tempranas = abandono en la 1ª mitad de una vuelta o DNS."
        />
        {totalLeagueRetirements === 0 ? (
          <div className="p-6">
          <EmptyState
            icon={AlertTriangle}
            title="Sin abandonos registrados"
            description="No se han detectado posiciones DNF, DNS, OTL, DSQ ni OOT para ciclistas drafteados en los resultados actuales."
          />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                  <th className="py-2.5 px-3">Equipo</th>
                  <th className="py-2.5 px-3 text-right">Bajas</th>
                  <th className="py-2.5 px-3 text-right">DNF / DNS / Otros</th>
                  <th className="py-2.5 px-3 text-right">
                    <MetricInfoHint
                      label="Tempranas"
                      description="Abandonos producidos en la primera mitad de una vuelta por etapas o bajas antes de salir (DNS)."
                      align="right"
                    />
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <MetricInfoHint
                      label="Tasa %"
                      description="Porcentaje de salidas que acabaron en abandono respecto al total de participaciones en carreras del equipo."
                      align="right"
                    />
                  </th>
                  <th className="py-2.5 pl-3 pr-4 text-right">
                    <MetricInfoHint
                      label="Días Perdidos (est.)"
                      description="Estimación de jornadas de competición perdidas: en carreras por etapas se calculan las etapas restantes desde el abandono."
                      align="right"
                    />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                {teamBadLuck.map((row, idx) => {
                  const isOpen = expandedTeam === row.jugador;
                  const canExpand = row.incidents.length > 0;
                  return (
                    <React.Fragment key={row.jugador}>
                      <tr
                        onClick={() =>
                          canExpand &&
                          setExpandedTeam(isOpen ? null : row.jugador)
                        }
                        className={cn(
                          "transition-colors",
                          canExpand &&
                            "cursor-pointer hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60"
                        )}
                      >
                        <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-slate-400 dark:text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {canExpand ? (
                              isOpen ? (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 copy-button-ignore" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 copy-button-ignore" />
                              )
                            ) : (
                              <span className="w-3.5 shrink-0" />
                            )}
                            <span>{row.nombreEquipo}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                          {row.totalRetirements}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                          {row.dnfCount} / {row.dnsCount} / {row.otherRetCount}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-amber-600 dark:text-amber-400 font-semibold">
                          {row.earlyRetirements}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                          {row.retirementRate.toFixed(1)}%
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pl-3 pr-4 text-right font-mono tabular-nums font-bold",
                            row.estimatedLostDays > 0
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          )}
                        >
                          {row.estimatedLostDays > 0 ? `~${row.estimatedLostDays} d` : "0 d"}
                        </td>
                      </tr>

                      {isOpen && canExpand && (
                        <tr className="bg-slate-50/80 dark:bg-[#15181e]">
                          <td colSpan={7} className="px-6 py-3">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                              Detalle de bajas de {row.nombreEquipo} ({row.incidents.length})
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {row.incidents.map((inc, i) => (
                                <div
                                  key={`${inc.ciclista}-${inc.carrera}-${i}`}
                                  className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200/80 dark:border-[#2f3644] text-xs"
                                >
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                                      {inc.ciclista}
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                      {inc.carrera}
                                    </div>
                                  </div>
                                  <div className="text-right font-mono tabular-nums shrink-0">
                                    <div className="font-bold text-rose-600 dark:text-rose-400">
                                      {inc.status}
                                    </div>
                                    <div className="text-[10px] text-slate-400">
                                      ~{inc.lostDays}d
                                    </div>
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
        )}
      </ReportCard>
    </div>
  );
};
