import React, { useMemo } from "react";
import {
  Save,
  Loader2,
  CalendarClock,
  Eye,
  EyeOff,
  Bell,
  Megaphone,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Lock,
  CalendarRange,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "../../../ui/button";
import { PixelClapperboard } from "../../../ui/PixelArtIcons";
import {
  RecapVisibilityConfig,
  RecapVisibilityMode,
  SPANISH_MONTHS,
  clampDayForMonth,
  evaluateRecapAvailability,
  formatRecapTemplate,
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  sendBrowserRecapNotification,
} from "../../../../lib/config/recapConfig";
import { cn } from "../../../../lib/utils";

interface RecapVisibilityConfigCardProps {
  recapConfig: RecapVisibilityConfig;
  setRecapConfig: React.Dispatch<React.SetStateAction<RecapVisibilityConfig>>;
  activeSeason: string;
  isSaving: boolean;
  onSave: () => void;
  onRelaunchAnnouncement: () => void;
}

const MODE_OPTIONS: Array<{
  id: RecapVisibilityMode;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "auto_december",
    title: "Automático en diciembre",
    subtitle: "Oculto de enero a noviembre; visible del 1 al 31 de diciembre.",
    icon: CalendarClock,
  },
  {
    id: "custom_window",
    title: "Fechas personalizadas",
    subtitle: "Define el rango exacto (día/mes inicio y fin) cada año.",
    icon: CalendarRange,
  },
  {
    id: "always_visible",
    title: "Siempre visible",
    subtitle: "Fuerza la publicación del Recap para toda la liga ahora mismo.",
    icon: Eye,
  },
  {
    id: "always_hidden",
    title: "Siempre oculto",
    subtitle: "Mantiene el Recap oculto al público en cualquier fecha.",
    icon: EyeOff,
  },
];

export const RecapVisibilityConfigCard = React.memo(
  function RecapVisibilityConfigCard({
    recapConfig,
    setRecapConfig,
    activeSeason,
    isSaving,
    onSave,
    onRelaunchAnnouncement,
  }: RecapVisibilityConfigCardProps) {
    const availability = useMemo(
      () => evaluateRecapAvailability(recapConfig),
      [recapConfig]
    );

    const previewTitle = formatRecapTemplate(
      recapConfig.bannerTitle,
      activeSeason || "2026"
    );
    const previewMessage = formatRecapTemplate(
      recapConfig.bannerMessage,
      activeSeason || "2026"
    );

    const updateField = <K extends keyof RecapVisibilityConfig>(
      key: K,
      value: RecapVisibilityConfig[K]
    ) => {
      setRecapConfig((prev) => ({ ...prev, [key]: value }));
    };

    const handleStartMonthChange = (month: number) => {
      setRecapConfig((prev) => ({
        ...prev,
        startMonth: month,
        startDay: clampDayForMonth(month, prev.startDay),
      }));
    };

    const handleEndMonthChange = (month: number) => {
      setRecapConfig((prev) => ({
        ...prev,
        endMonth: month,
        endDay: clampDayForMonth(month, prev.endDay),
      }));
    };

    const handleTestNotification = async () => {
      toast(previewTitle, {
        description: previewMessage,
        duration: 6000,
        action: {
          label: "Abrir Recap",
          onClick: () => {
            window.location.assign("/season?seasonSubTab=recap");
          },
        },
      });

      if (recapConfig.enableBrowserNotification) {
        const perm = getBrowserNotificationPermission();
        if (perm === "granted") {
          sendBrowserRecapNotification(previewTitle, previewMessage);
        } else if (perm === "default") {
          const nextPerm = await requestBrowserNotificationPermission();
          if (nextPerm === "granted") {
            sendBrowserRecapNotification(previewTitle, previewMessage);
          }
        }
      }
    };

    return (
      <div className="bg-white dark:bg-[#1a1d24] border border-neutral-200 dark:border-[#2f3644] rounded-2xl shadow-sm overflow-hidden">
        {/* Card Header */}
        <div className="p-6 border-b border-neutral-200 dark:border-[#2f3644] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-50 dark:bg-amber-400/15 border border-amber-200/80 dark:border-amber-400/30 rounded-lg">
              <PixelClapperboard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-slate-100">
                Calendario, Visibilidad y Avisos del Recap
              </h2>
              <p className="text-sm text-neutral-500 dark:text-slate-400 mt-1">
                Controla cuándo aparece el Resumen Visual de la temporada, el aviso destacado en la web y las notificaciones a los usuarios.
              </p>
            </div>
          </div>
          <Button
            onClick={onSave}
            disabled={isSaving}
            className="w-full sm:w-auto shrink-0"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Guardar cambios
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Live Status Summary */}
          <div
            className={cn(
              "p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3",
              availability.isSeasonRecapVisible
                ? "bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30"
                : "bg-slate-50 dark:bg-[#21252f] border-slate-200 dark:border-[#2f3644]"
            )}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "p-2 rounded-lg shrink-0 mt-0.5",
                  availability.isSeasonRecapVisible
                    ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                    : "bg-slate-200/80 dark:bg-[#2c3240] text-slate-700 dark:text-slate-300"
                )}
              >
                {availability.isSeasonRecapVisible ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Estado público hoy ({availability.todayLabel}):
                  </span>
                  <span
                    className={cn(
                      "text-xs font-bold px-2 py-0.5 rounded-md border",
                      availability.isSeasonRecapVisible
                        ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border-emerald-300/80 dark:border-emerald-500/40"
                        : "bg-slate-200/80 dark:bg-[#2c3240] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-[#3c4557]"
                    )}
                  >
                    {availability.isSeasonRecapVisible
                      ? "VISIBLE PARA TODOS"
                      : "OCULTO AL PÚBLICO"}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  {availability.reasonLabel}{" "}
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Como administrador siempre puedes previsualizarlo en Temporada → Recap.
                  </span>
                </p>
              </div>
            </div>

            {availability.daysUntilUnlock !== null &&
              availability.daysUntilUnlock > 0 && (
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Próxima apertura
                  </p>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                    En {availability.daysUntilUnlock}{" "}
                    {availability.daysUntilUnlock === 1 ? "día" : "días"}
                  </p>
                </div>
              )}
          </div>

          {/* Mode Selector */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-slate-100">
              Regla de visibilidad del Recap de Temporada
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = recapConfig.mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField("mode", opt.id)}
                    className={cn(
                      "text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5",
                      selected
                        ? "bg-amber-50/90 dark:bg-amber-400/10 border-amber-400 dark:border-amber-400/60 ring-1 ring-amber-400/50"
                        : "bg-neutral-50/70 dark:bg-[#21252f] border-neutral-200 dark:border-[#2f3644] hover:border-neutral-300 dark:hover:border-[#3e4658]"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        className={cn(
                          "w-4 h-4 shrink-0",
                          selected
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-slate-500 dark:text-slate-400"
                        )}
                      />
                      <span
                        className={cn(
                          "text-xs font-bold",
                          selected
                            ? "text-slate-950 dark:text-amber-200"
                            : "text-slate-800 dark:text-slate-200"
                        )}
                      >
                        {opt.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {opt.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Date Window Picker */}
          {recapConfig.mode === "custom_window" && (
            <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-400/5 border border-amber-200/80 dark:border-amber-400/25 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                  Ventana anual activa (DD/MM)
                </h4>
                <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  {availability.windowSummary}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Start Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Fecha de activación (inicio)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={recapConfig.startDay}
                      onChange={(e) =>
                        updateField(
                          "startDay",
                          clampDayForMonth(
                            recapConfig.startMonth,
                            Number(e.target.value)
                          )
                        )
                      }
                      aria-label="Día de inicio"
                      className="w-20 bg-white dark:bg-[#1a1d24] border border-neutral-300 dark:border-[#343b4a] rounded-lg px-3 py-1.5 text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                    <select
                      value={recapConfig.startMonth}
                      onChange={(e) =>
                        handleStartMonthChange(Number(e.target.value))
                      }
                      aria-label="Mes de inicio"
                      className="flex-1 bg-white dark:bg-[#1a1d24] border border-neutral-300 dark:border-[#343b4a] rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 capitalize cursor-pointer"
                    >
                      {SPANISH_MONTHS.map((label, idx) => (
                        <option key={label} value={idx + 1}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* End Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Fecha de cierre (fin)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={recapConfig.endDay}
                      onChange={(e) =>
                        updateField(
                          "endDay",
                          clampDayForMonth(
                            recapConfig.endMonth,
                            Number(e.target.value)
                          )
                        )
                      }
                      aria-label="Día de fin"
                      className="w-20 bg-white dark:bg-[#1a1d24] border border-neutral-300 dark:border-[#343b4a] rounded-lg px-3 py-1.5 text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                    <select
                      value={recapConfig.endMonth}
                      onChange={(e) =>
                        handleEndMonthChange(Number(e.target.value))
                      }
                      aria-label="Mes de fin"
                      className="flex-1 bg-white dark:bg-[#1a1d24] border border-neutral-300 dark:border-[#343b4a] rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 capitalize cursor-pointer"
                    >
                      {SPANISH_MONTHS.map((label, idx) => (
                        <option key={label} value={idx + 1}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Puedes cruzar el cambio de año si lo deseas (por ejemplo, del 15 de diciembre al 10 de enero).
              </p>
            </div>
          )}

          {/* Race Recap Scope Toggle */}
          <div className="flex items-center justify-between p-4 bg-neutral-50 dark:bg-[#21252f] rounded-xl border border-neutral-200 dark:border-[#2f3644]">
            <div className="pr-4">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-slate-100">
                Mantener visible el «Recap Visual» en carreras individuales todo el año
              </h3>
              <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5 max-w-2xl">
                Si está activado, cada carrera terminada en «Clasificación» conserva su Recap Visual durante toda la temporada, mientras el Recap global de Temporada sigue el calendario configurado arriba. Desactívalo si quieres ocultar ambos a la vez.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={recapConfig.raceRecapAlwaysVisible}
                onChange={(e) =>
                  updateField("raceRecapAlwaysVisible", e.target.checked)
                }
              />
              <div className="w-11 h-6 bg-neutral-200 dark:bg-slate-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-amber-300/40 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500" />
            </label>
          </div>

          {/* Announcement Banner & Notification Controls */}
          <div className="space-y-4 pt-2 border-t border-neutral-200 dark:border-[#2f3644]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-sm font-bold text-neutral-900 dark:text-slate-100">
                  Aviso en la web y notificaciones al activarse
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Versión de aviso: v{recapConfig.announcementVersion}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Toggle Web Banner */}
              <div className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 dark:bg-[#21252f] border border-neutral-200 dark:border-[#2f3644]">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Banner destacado en la web
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Franja visible en la portada y pestañas públicas con acceso directo al Recap.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={recapConfig.showWebBanner}
                    onChange={(e) =>
                      updateField("showWebBanner", e.target.checked)
                    }
                  />
                  <div className="w-10 h-5 bg-neutral-200 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500" />
                </label>
              </div>

              {/* Toggle Toast Notification */}
              <div className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 dark:bg-[#21252f] border border-neutral-200 dark:border-[#2f3644]">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Aviso emergente al entrar
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Lanza una notificación interactiva con botón «Abrir Recap» una vez por temporada.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={recapConfig.enableToastNotification}
                    onChange={(e) =>
                      updateField("enableToastNotification", e.target.checked)
                    }
                  />
                  <div className="w-10 h-5 bg-neutral-200 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500" />
                </label>
              </div>

              {/* Toggle Browser Notification */}
              <div className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 dark:bg-[#21252f] border border-neutral-200 dark:border-[#2f3644]">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Notificación del navegador
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Envía alerta nativa del sistema a usuarios que hayan activado permisos.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={recapConfig.enableBrowserNotification}
                    onChange={(e) =>
                      updateField("enableBrowserNotification", e.target.checked)
                    }
                  />
                  <div className="w-10 h-5 bg-neutral-200 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500" />
                </label>
              </div>
            </div>

            {/* Banner Title & Message Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Título del aviso y notificación{" "}
                  <span className="font-normal text-slate-400">
                    (usa {"{season}"} para el año)
                  </span>
                </label>
                <input
                  type="text"
                  value={recapConfig.bannerTitle}
                  onChange={(e) => updateField("bannerTitle", e.target.value)}
                  maxLength={120}
                  className="w-full bg-white dark:bg-[#15181e] border border-neutral-300 dark:border-[#343b4a] rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-amber-500/40 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Mensaje descriptivo
                </label>
                <input
                  type="text"
                  value={recapConfig.bannerMessage}
                  onChange={(e) => updateField("bannerMessage", e.target.value)}
                  maxLength={220}
                  className="w-full bg-white dark:bg-[#15181e] border border-neutral-300 dark:border-[#343b4a] rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-amber-500/40 focus:outline-none"
                />
              </div>
            </div>

            {/* Live Compact Preview of Public Banner */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Vista previa del aviso en la web
              </p>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-400/10 border border-amber-300/90 dark:border-amber-400/35 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-white dark:bg-[#1a1d24] border border-amber-300/80 dark:border-amber-400/40 flex items-center justify-center shrink-0">
                    <PixelClapperboard className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-950 dark:text-amber-200 truncate">
                      {previewTitle}
                    </p>
                    <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
                      {previewMessage}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-950 dark:bg-amber-400 text-white dark:text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                  Ver Recap {activeSeason}
                </span>
              </div>
            </div>

            {/* Test & Relaunch Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleTestNotification}
                  className="text-xs font-semibold"
                >
                  <Bell className="w-3.5 h-3.5 mr-1.5" />
                  Probar notificación aquí
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSaving}
                  onClick={onRelaunchAnnouncement}
                  className="text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  Guardar y relanzar aviso a todos
                </Button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                «Relanzar aviso» vuelve a mostrar el banner y la notificación incluso a quienes ya lo habían cerrado.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }
);
