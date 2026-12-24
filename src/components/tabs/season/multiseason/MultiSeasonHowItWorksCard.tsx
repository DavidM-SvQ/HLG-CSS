import React, { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import {
  PixelCalendar,
  PixelTimeline,
  PixelTeamUsers,
  PixelTarget,
} from "../../../ui/PixelArtIcons";

export const MultiSeasonHowItWorksCard: React.FC = () => {
  const [expanded, setExpanded] = useState(true);

  return (
    <section
      aria-label="Cómo funciona el Comparador Multi-Temporada"
      className="rounded-2xl border border-amber-200/90 dark:border-amber-400/25 bg-gradient-to-br from-amber-50/75 via-white to-white dark:from-[#211d16] dark:via-[#1a1d24] dark:to-[#1a1d24] shadow-2xs overflow-hidden transition-colors"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-amber-50/60 dark:hover:bg-[#242934]/60 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-100/90 dark:bg-amber-400/15 border border-amber-300/70 dark:border-amber-400/30 flex items-center justify-center shrink-0">
            <PixelTimeline className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                ¿Cómo funciona el Comparador Multi-Temporada?
              </h3>
              <Info className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
              Guía rápida de alineación de fechas, fecha de corte justa e indicadores interanuales
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 dark:text-amber-300 shrink-0">
          <span className="hidden sm:inline">
            {expanded ? "Ocultar guía" : "Ver explicación"}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="px-5 pb-4 pt-1 border-t border-amber-200/60 dark:border-[#2f3644] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs leading-relaxed">
          <div className="rounded-xl bg-white/90 dark:bg-[#15181e] border border-slate-200/80 dark:border-[#2f3644] p-3 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <PixelCalendar className="w-4 h-4 shrink-0" />
              <span>1. Mismo calendario (DD/MM)</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              Cada temporada se proyecta sobre un eje común del{" "}
              <strong className="text-slate-800 dark:text-slate-100">
                1 de enero al 31 de diciembre
              </strong>
              . Así, el <em>15 de mayo de 2026</em> coincide exactamente en vertical con el{" "}
              <em>15 de mayo de 2027</em>.
            </p>
          </div>

          <div className="rounded-xl bg-white/90 dark:bg-[#15181e] border border-slate-200/80 dark:border-[#2f3644] p-3 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <PixelTarget className="w-4 h-4 shrink-0" />
              <span>2. Corte automático sin desfase</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              El deslizador se sitúa por defecto en la{" "}
              <strong className="text-slate-800 dark:text-slate-100">
                última fecha con resultados cargados
              </strong>{" "}
              (nunca en la fecha de hoy del reloj). Así, aunque pasen varios días sin subir una
              carrera reciente, nunca hay desfase entre fechas y pruebas disputadas.
            </p>
          </div>

          <div className="rounded-xl bg-white/90 dark:bg-[#15181e] border border-slate-200/80 dark:border-[#2f3644] p-3 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <PixelTeamUsers className="w-4 h-4 shrink-0" />
              <span>3. Emparejamiento automático</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              Los <strong className="text-slate-800 dark:text-slate-100">Mánagers</strong> se
              enlazan entre años por equipo o nombre de mánager (aunque cambien el nombre del
              equipo) y los <strong className="text-slate-800 dark:text-slate-100">Ciclistas</strong>{" "}
              por nombre normalizado sin acentos.
            </p>
          </div>

          <div className="rounded-xl bg-white/90 dark:bg-[#15181e] border border-slate-200/80 dark:border-[#2f3644] p-3 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
              <PixelTimeline className="w-4 h-4 shrink-0" />
              <span>4. Cómo leer Δ y Pos. al corte</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              <strong className="text-emerald-700 dark:text-emerald-400">Δ Pts / Δ %</strong>{" "}
              indica si vas por delante o por detrás respecto a la temporada de referencia a esa
              misma fecha.{" "}
              <strong className="text-slate-800 dark:text-slate-100">Pos. al corte</strong>{" "}
              recalcula la clasificación real de la liga exactamente en ese día.
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
