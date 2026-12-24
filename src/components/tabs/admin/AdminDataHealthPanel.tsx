import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ShieldCheck,
  AlertTriangle,
  ClipboardList,
  SpellCheck2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useDataStore } from "../../../lib/stores/useDataStore";
import { useComputedStore } from "../../../lib/stores/useComputedStore";
import { cn } from "../../../lib/utils";
import { MetricKpiCard } from "../../ui/MetricKpiCard";
import { ReportCard } from "../../ui/ReportCard";
import { MetricInfoHint } from "../draft/strategy/MetricInfoHint";
import { MetricExplanationBox } from "../draft/strategy/MetricExplanationBox";
import { useDataHealthReport } from "./hooks/useDataHealthReport";

export const AdminDataHealthPanel: React.FC = () => {
  const { files, selectedSeason } = useDataStore(
    useShallow((s) => ({
      files: s.files,
      selectedSeason: s.selectedSeason,
    }))
  );

  const { assignedPointsLog, unassignedPointsLog, uniqueRaces } = useComputedStore(
    useShallow((s) => ({
      assignedPointsLog: s.assignedPointsLog || [],
      unassignedPointsLog: s.unassignedPointsLog || [],
      uniqueRaces: s.uniqueRaces || [],
    }))
  );

  const report = useDataHealthReport(
    files,
    assignedPointsLog,
    unassignedPointsLog,
    uniqueRaces
  );

  const [expandedReason, setExpandedReason] = useState<string | null>(null);
  const [normFilter, setNormFilter] = useState<"all" | "ciclista" | "carrera">("all");
  const [copyingKey, setCopyingKey] = useState<string | null>(null);

  const seasonLabel = selectedSeason || "2026";

  const filteredWarnings = useMemo(() => {
    if (normFilter === "all") return report.normalizationWarnings;
    return report.normalizationWarnings.filter((w) => w.entityType === normFilter);
  }, [report.normalizationWarnings, normFilter]);

  const copyText = async (key: string, text: string) => {
    try {
      setCopyingKey(key);
      await navigator.clipboard.writeText(text);
      toast.success("Informe de salud copiado al portapapeles");
    } catch {
      toast.error("No se pudo copiar el texto");
    } finally {
      setTimeout(() => setCopyingKey(null), 1200);
    }
  };

  const handleCopyHealthSummary = () => {
    const lines = [
      `🩺 INFORME DE SALUD DE DATOS — Temporada ${seasonLabel}`,
      `Índice de Salud: ${report.healthScore}/100`,
      `Filas sin asignar: ${report.unassignedRowsCount} (${report.unassignedRatePct.toFixed(2)}%) de ${report.assignedRowsCount + report.unassignedRowsCount} evaluadas`,
      `Startlists sin resultados: ${report.startlistsWithoutResults.length} (${report.startlistsPastDueCount} con fecha pasada)`,
      `Avisos de normalización: ${report.normalizationWarnings.length} (${report.unmatchedRacesCount} carreras, ${report.unmatchedCyclistsCount} ciclistas)`,
      "",
      ...(report.unassignedByReason.length > 0
        ? [
            "Principales motivos de filas sin asignar:",
            ...report.unassignedByReason
              .slice(0, 6)
              .map((r) => `• ${r.count}× — ${r.reason}`),
          ]
        : ["✅ 0 filas sin asignar."]),
    ];
    copyText("health-unassigned", lines.join("\n"));
  };

  const handleCopyPendingStartlists = () => {
    const lines = [
      `📋 STARTLISTS SIN CLASIFICACIÓN FINAL — Temporada ${seasonLabel}`,
      ...report.startlistsWithoutResults.map(
        (s) =>
          `• ${s.carrera} — ${s.isPastDue ? "ATRASADA" : "Próxima"}${s.calendarDate ? ` (${s.calendarDate})` : ""} · ${s.ridersCount} ciclistas`
      ),
    ];
    copyText("health-startlists", lines.join("\n"));
  };

  const handleCopyWarnings = () => {
    const lines = [
      `🔤 AVISOS DE NOMBRES NO NORMALIZADOS — Temporada ${seasonLabel}`,
      ...filteredWarnings.slice(0, 40).map(
        (w) =>
          `• [${w.source.toUpperCase()} · ${w.entityType}] "${w.rawName}" (${w.occurrences}×) — ${w.issue}${w.suggestion ? ` → Sugerencia: "${w.suggestion}"` : ""}`
      ),
    ];
    copyText("health-norm", lines.join("\n"));
  };

  const healthVariant =
    report.healthScore >= 90
      ? "emerald"
      : report.healthScore >= 70
      ? "amber"
      : "rose";

  return (
    <div className="space-y-6">
      {/* Top 4 Data Health KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          variant={healthVariant}
          icon={ShieldCheck}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Índice de Salud</span>
              <MetricInfoHint
                description="Puntuación global (0–100) que parte de 100 y penaliza el % de filas sin asignar (hasta −45 pts), startlists cuya fecha ya pasó sin resultados (hasta −25 pts) y avisos de nombres no normalizados (hasta −30 pts)."
                align="left"
              />
            </span>
          }
          value={`${report.healthScore}`}
          unit="/ 100"
          subtitle={`Temporada ${seasonLabel} · ${report.totalResultRows.toLocaleString()} filas en Resultados`}
          progress={report.healthScore}
        />

        <MetricKpiCard
          variant={report.unassignedRowsCount === 0 ? "emerald" : "rose"}
          icon={AlertTriangle}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Filas Sin Asignar</span>
              <MetricInfoHint description="Porcentaje de filas evaluadas en Resultados que no pudieron recibir puntos por falta de categoría, regla de baremo o formato incorrecto (Sin asignar ÷ (Asignadas + Sin asignar) × 100)." />
            </span>
          }
          value={`${report.unassignedRatePct.toFixed(1)}%`}
          badge={`${report.unassignedRowsCount} filas`}
          subtitle={`${report.assignedRowsCount.toLocaleString()} filas asignadas correctamente`}
        />

        <MetricKpiCard
          variant={report.startlistsPastDueCount > 0 ? "amber" : "blue"}
          icon={ClipboardList}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Startlists Pendientes</span>
              <MetricInfoHint description="Carreras con startlist guardada que todavía no tienen clasificación final cargada en Resultados. Se destacan aparte las que ya tienen fecha pasada en el calendario." />
            </span>
          }
          value={report.startlistsWithoutResults.length}
          unit={`/ ${report.totalStartlistsCount}`}
          badge={
            report.startlistsPastDueCount > 0
              ? `${report.startlistsPastDueCount} atrasadas`
              : "Al día"
          }
          subtitle={
            report.startlistsPastDueCount > 0
              ? "Hay carreras con fecha pasada sin resultados"
              : "Todas las pendientes son carreras futuras"
          }
        />

        <MetricKpiCard
          variant={report.normalizationWarnings.length === 0 ? "emerald" : "amber"}
          icon={SpellCheck2}
          title={
            <span className="inline-flex items-center gap-1">
              <span>Nombres No Normalizados</span>
              <MetricInfoHint
                description="Detecta carreras que no coinciden con la hoja Carreras y ciclistas con diferencias de acentos, mayúsculas, orden de nombre/apellidos invertido o grafías duplicadas."
                align="right"
              />
            </span>
          }
          value={report.normalizationWarnings.length}
          badge={`${report.unmatchedRacesCount} carr. · ${report.unmatchedCyclistsCount} cic.`}
          subtitle={
            report.cyclistVariantDuplicatesCount > 0
              ? `${report.cyclistVariantDuplicatesCount} ciclistas con doble grafía en Resultados`
              : "Sin duplicados de grafía en Resultados"
          }
        />
      </div>

      {/* 1. Filas Sin Asignar */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Auditoría de Filas Sin Asignar</span>
            <MetricInfoHint description="Agrupa por motivo todas las filas de la hoja Resultados que el motor no pudo puntuar. Pulsa sobre cualquier motivo para inspeccionar ejemplos concretos y corregir el Excel." />
          </span>
        }
        subtitle={`${report.unassignedRowsCount} filas sin asignar (${report.unassignedRatePct.toFixed(2)}%) frente a ${report.assignedRowsCount.toLocaleString()} filas puntuadas.`}
        icon={<AlertTriangle />}
        filename={`salud-filas-sin-asignar-${seasonLabel}`}
        toolbarProps={{
          onCopyText: handleCopyHealthSummary,
          isTextCopying: copyingKey === "health-unassigned",
        }}
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Detecta errores silenciosos al subir el Excel (por ejemplo, una carrera sin categoría en 'Carreras', un tipo de resultado mal escrito o una posición fuera de baremo) que impiden sumar puntos."
          formula="% Sin Asignar = Filas rechazadas en el cálculo ÷ (Filas puntuadas + Filas rechazadas) × 100. Haz clic en cada motivo para ver qué filas concretas están afectadas."
        />

        {report.unassignedByReason.length === 0 ? (
          <div className="p-6 flex items-center gap-3 text-sm text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="font-medium">
              ¡Excelente! Todas las filas puntuables de Resultados han sido asignadas sin errores.
            </span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#262c38]">
            {report.unassignedByReason.map((group) => {
              const isOpen = expandedReason === group.reason;
              return (
                <div key={group.reason}>
                  <button
                    type="button"
                    onClick={() => setExpandedReason(isOpen ? null : group.reason)}
                    className="w-full px-5 py-3 flex items-center justify-between gap-4 text-left hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100">
                        {group.reason}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-bold text-rose-600 dark:text-rose-400 shrink-0">
                      {group.count} {group.count === 1 ? "fila" : "filas"}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-6 pb-3.5 pt-1 bg-slate-50/70 dark:bg-[#15181e]">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-[#2f3644] text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              <th className="py-1.5 pr-3">Ciclista</th>
                              <th className="py-1.5 px-3">Carrera</th>
                              <th className="py-1.5 px-3">Tipo</th>
                              <th className="py-1.5 pl-3 text-right">Posición</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-[#262c38]">
                            {group.sampleRows.map((row, idx) => (
                              <tr key={`${row.ciclista}-${row.carrera}-${idx}`}>
                                <td className="py-1.5 pr-3 font-medium text-slate-800 dark:text-slate-200">
                                  {row.ciclista || "—"}
                                </td>
                                <td className="py-1.5 px-3 text-slate-600 dark:text-slate-300">
                                  {row.carrera || "—"}
                                </td>
                                <td className="py-1.5 px-3 text-slate-500 dark:text-slate-400">
                                  {row.tipoResultado || "—"}
                                </td>
                                <td className="py-1.5 pl-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                  {row.posicion || "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {group.count > group.sampleRows.length && (
                        <p className="text-[11px] text-slate-400 mt-2">
                          Mostrando las {group.sampleRows.length} primeras de {group.count} filas con este motivo.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </ReportCard>

      {/* 2. Startlists sin Clasificación Final */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Startlists sin Clasificación Final</span>
            <MetricInfoHint description="Cruza las startlists guardadas con las carreras que ya tienen resultados cargados. Si la fecha del calendario ya pasó y aún no hay resultados, se marca como 'Atrasada' para que el admin sepa qué carrera falta subir." />
          </span>
        }
        subtitle={`${report.startlistsWithoutResults.length} startlists pendientes (${report.startlistsPastDueCount} con fecha ya pasada).`}
        icon={<ClipboardList />}
        filename={`salud-startlists-pendientes-${seasonLabel}`}
        toolbarProps={
          report.startlistsWithoutResults.length > 0
            ? {
                onCopyText: handleCopyPendingStartlists,
                isTextCopying: copyingKey === "health-startlists",
              }
            : undefined
        }
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Ayuda al administrador a controlar qué carreras tienen ya su startlist publicada pero todavía no tienen resultados subidos al Excel."
          formula="Compara cada entrada de Startlist frente a Resultados usando el normalizador oficial de carreras (isSameRace) y cruza su fecha con la hoja Carreras para distinguir 'Atrasada' (fecha < hoy) frente a 'Próxima'."
        />

        {report.startlistsWithoutResults.length === 0 ? (
          <div className="p-6 flex items-center gap-3 text-sm text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="font-medium">
              Todas las startlists guardadas cuentan ya con clasificación final en Resultados.
            </span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-3">Carrera (Startlist)</th>
                  <th className="py-2.5 px-3">Fecha Calendario</th>
                  <th className="py-2.5 px-3 text-right">Ciclistas</th>
                  <th className="py-2.5 px-3 text-right">Equipos</th>
                  <th className="py-2.5 pl-3 pr-4">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                {report.startlistsWithoutResults.map((item) => (
                  <tr
                    key={item.carrera}
                    className="hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors"
                  >
                    <td className="py-2.5 pl-4 pr-3 font-semibold text-slate-900 dark:text-slate-100">
                      {item.carrera}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {item.calendarDate || "Sin fecha"}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {item.ridersCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {item.teamsCount}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 pl-3 pr-4 text-xs font-semibold whitespace-nowrap",
                        item.isPastDue
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-sky-700 dark:text-sky-400"
                      )}
                    >
                      {item.isPastDue ? "Atrasada (sin resultados)" : "Próxima carrera"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ReportCard>

      {/* 3. Avisos de Nombres No Normalizados */}
      <ReportCard
        title={
          <span className="inline-flex items-center gap-2">
            <span>Avisos de Nombres No Normalizados</span>
            <MetricInfoHint description="Lista inconsistencias de escritura en carreras y ciclistas (acentos distintos, mayúsculas, orden 'Apellido Nombre' invertido o carreras ausentes de la hoja Carreras) con sugerencia automática del nombre canónico." />
          </span>
        }
        subtitle={`${filteredWarnings.length} avisos detectados entre Resultados, Startlist y hojas maestras.`}
        icon={<SpellCheck2 />}
        filename={`salud-normalizacion-${seasonLabel}`}
        toolbarProps={
          filteredWarnings.length > 0
            ? {
                onCopyText: handleCopyWarnings,
                isTextCopying: copyingKey === "health-norm",
              }
            : undefined
        }
        headerExtra={
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#15181e] p-0.5 copy-button-ignore">
            {(
              [
                { id: "all", label: `Todos (${report.normalizationWarnings.length})` },
                { id: "carrera", label: `Carreras (${report.unmatchedRacesCount})` },
                { id: "ciclista", label: `Ciclistas (${report.unmatchedCyclistsCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setNormFilter(opt.id)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  normFilter === opt.id
                    ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
        bodyClassName="p-0"
      >
        <MetricExplanationBox
          meaning="Previene pérdidas de puntos o desajustes en estadísticas causados por pequeños cambios de ortografía entre FirstCycling, Startlists y tus hojas de Google Sheets."
          formula="Compara cada nombre de Resultados y Startlist contra las hojas maestras (Carreras, Ciclistas y Elecciones) buscando grafías duplicadas, acentos/mayúsculas distintos, nombres invertidos y carreras sin correspondencia."
        />

        {filteredWarnings.length === 0 ? (
          <div className="p-6 flex items-center gap-3 text-sm text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="font-medium">
              No se han detectado nombres no normalizados en esta vista.
            </span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2f3644] bg-slate-50/80 dark:bg-[#21252f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-3">Origen</th>
                  <th className="py-2.5 px-3">Nombre Detectado</th>
                  <th className="py-2.5 px-3">Tipo de Aviso</th>
                  <th className="py-2.5 px-3">Sugerencia Canónica</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Apariciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#262c38] text-sm">
                {filteredWarnings.slice(0, 60).map((w, idx) => (
                  <tr
                    key={`${w.source}-${w.rawName}-${idx}`}
                    className="hover:bg-slate-50/90 dark:hover:bg-[#21252f]/60 transition-colors"
                  >
                    <td className="py-2.5 pl-4 pr-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {w.source} · {w.entityType}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100">
                      {w.rawName}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-amber-700 dark:text-amber-300">
                      {w.issue}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {w.suggestion || <span className="text-slate-400">Revisar hoja maestra</span>}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {w.occurrences}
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
