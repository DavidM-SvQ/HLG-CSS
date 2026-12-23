import React from "react";
import {
  Save,
  Loader2,
  Calendar,
  Eye,
  EyeOff,
  ListOrdered,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
} from "lucide-react";
import { Button } from "../../../ui/button";
import type { SeasonOption } from "../../../../lib/types";

interface SeasonsConfigCardProps {
  activeSeasonConfig: string;
  setActiveSeasonConfig: (val: string) => void;
  seasonOptionsConfig: SeasonOption[];
  newSeasonId: string;
  setNewSeasonId: (val: string) => void;
  newSeasonLabel: string;
  setNewSeasonLabel: (val: string) => void;
  newSeasonVisible: boolean;
  setNewSeasonVisible: (val: boolean) => void;
  isSaving: boolean;
  onSave: () => void;
  onAddSeason: () => void;
  onUpdateSeasonLabel: (id: string, label: string) => void;
  onToggleSeasonVisibility: (id: string, visible: boolean) => void;
  onRemoveSeason: (id: string) => void;
  onMoveSeason: (index: number, direction: "up" | "down") => void;
}

export const SeasonsConfigCard = React.memo(function SeasonsConfigCard({
  activeSeasonConfig,
  setActiveSeasonConfig,
  seasonOptionsConfig,
  newSeasonId,
  setNewSeasonId,
  newSeasonLabel,
  setNewSeasonLabel,
  newSeasonVisible,
  setNewSeasonVisible,
  isSaving,
  onSave,
  onAddSeason,
  onUpdateSeasonLabel,
  onToggleSeasonVisibility,
  onRemoveSeason,
  onMoveSeason,
}: SeasonsConfigCardProps) {
  return (
    <div className="bg-white border border-neutral-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="p-6 border-b border-neutral-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-neutral-900">Gestión de Temporadas y Desplegable Superior</h2>
            <p className="text-sm text-neutral-500 mt-1">
              Elige qué temporadas mostrar en el menú desplegable superior, personaliza el texto exacto con el que aparecen y define la temporada activa por defecto.
            </p>
          </div>
        </div>
        <Button onClick={onSave} disabled={isSaving} className="w-full sm:w-auto">
          {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Guardar cambios
        </Button>
      </div>

      <div className="p-6 space-y-6">
        <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-neutral-900">Temporada Activa (Por Defecto)</h3>
              <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                En curso
              </span>
            </div>
            <p className="text-sm text-neutral-500 mt-1 max-w-xl">
              Es la temporada que se cargará por defecto a todos los visitantes cuando abran la web.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={activeSeasonConfig}
              onChange={(e) => setActiveSeasonConfig(e.target.value)}
              className="bg-white border border-neutral-300 text-neutral-900 font-bold text-sm rounded-lg px-3 py-2 shadow-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
            >
              {seasonOptionsConfig.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} ({opt.id})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-[#21252f] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-[#2f3644] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-amber-100 dark:bg-amber-400/15 border border-amber-200/80 dark:border-amber-400/30 rounded-lg text-amber-700 dark:text-amber-400">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Vista Previa del Desplegable en la Cabecera Superior
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Así verán los usuarios las opciones visibles en la barra de navegación:
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] rounded-lg px-3 py-1.5 w-fit shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Temp:</span>
            <select
              className="bg-transparent text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none cursor-pointer"
              defaultValue={activeSeasonConfig}
            >
              {seasonOptionsConfig
                .filter((o) => o.visible)
                .map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-white dark:bg-[#1a1d24] text-slate-900 dark:text-slate-100">
                    {opt.label}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-neutral-900 flex items-center gap-2">
                <ListOrdered className="w-4 h-4 text-blue-600" />
                Temporadas y Textos del Desplegable
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Activa o desactiva la visibilidad en el menú superior y escribe el texto exacto con el que deseas que aparezca cada temporada.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-neutral-100 text-neutral-600 rounded-lg w-fit border border-neutral-200">
              {seasonOptionsConfig.filter((s) => s.visible).length} de {seasonOptionsConfig.length} visibles
            </span>
          </div>

          <div className="border border-neutral-200 rounded-xl overflow-hidden divide-y divide-neutral-100 bg-white">
            <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-neutral-50 text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
              <div className="col-span-2 sm:col-span-1 text-center">Orden</div>
              <div className="col-span-3 sm:col-span-2 text-center">Mostrar</div>
              <div className="col-span-3 sm:col-span-2">ID / Año</div>
              <div className="col-span-4 sm:col-span-6">Texto a Mostrar en el Desplegable</div>
              <div className="hidden sm:block sm:col-span-1 text-right">Acción</div>
            </div>

            {seasonOptionsConfig.map((opt, idx) => {
              const isActive = opt.id === activeSeasonConfig;
              return (
                <div
                  key={opt.id}
                  className={`grid grid-cols-12 gap-2 px-4 py-3 items-center transition-colors ${
                    opt.visible ? "bg-white" : "bg-neutral-50/80 text-neutral-400 opacity-75"
                  }`}
                >
                  <div className="col-span-2 sm:col-span-1 flex items-center justify-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveSeason(idx, "up")}
                      className="p-1 rounded text-neutral-400 hover:text-neutral-700 disabled:opacity-20 hover:bg-neutral-100 transition-colors"
                      title="Subir"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === seasonOptionsConfig.length - 1}
                      onClick={() => onMoveSeason(idx, "down")}
                      className="p-1 rounded text-neutral-400 hover:text-neutral-700 disabled:opacity-20 hover:bg-neutral-100 transition-colors"
                      title="Bajar"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="col-span-3 sm:col-span-2 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => onToggleSeasonVisibility(opt.id, !opt.visible)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                        opt.visible
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-neutral-100 text-neutral-500 border-neutral-200 hover:bg-neutral-200"
                      }`}
                      title={opt.visible ? "Ocultar del desplegable superior" : "Mostrar en el desplegable superior"}
                    >
                      {opt.visible ? (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Visible</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-neutral-400" />
                          <span>Oculto</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="col-span-3 sm:col-span-2 flex items-center gap-1.5">
                    <span className="font-mono font-bold text-xs bg-neutral-100 text-neutral-800 px-2 py-0.5 rounded border border-neutral-200">
                      {opt.id}
                    </span>
                    {isActive && (
                      <span className="text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                        Activa
                      </span>
                    )}
                  </div>

                  <div className="col-span-4 sm:col-span-6 flex items-center gap-2">
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => onUpdateSeasonLabel(opt.id, e.target.value)}
                      placeholder={`Ej. Temporada ${opt.id}`}
                      className="w-full text-xs md:text-sm font-semibold bg-neutral-50 hover:bg-white focus:bg-white border border-neutral-200 focus:border-blue-500 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all text-neutral-900"
                    />
                  </div>

                  <div className="hidden sm:flex col-span-1 justify-end">
                    {isActive ? (
                      <span className="text-[11px] text-neutral-400 italic" title="No se puede eliminar la activa">
                        -
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRemoveSeason(opt.id)}
                        className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title={`Eliminar temporada ${opt.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 space-y-3">
          <h4 className="font-semibold text-xs text-neutral-700 uppercase tracking-wider flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            Añadir Nueva Temporada al Desplegable
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                Año / ID (ej. 2025)
              </label>
              <input
                type="text"
                value={newSeasonId}
                onChange={(e) => setNewSeasonId(e.target.value)}
                placeholder="2025"
                maxLength={10}
                className="w-full bg-white border border-neutral-300 rounded-lg px-3 py-1.5 text-xs font-bold text-neutral-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                Texto a mostrar en el desplegable
              </label>
              <input
                type="text"
                value={newSeasonLabel}
                onChange={(e) => setNewSeasonLabel(e.target.value)}
                placeholder="Ej. Temporada 2025 (Histórico)"
                className="w-full bg-white border border-neutral-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-neutral-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onAddSeason();
                  }
                }}
              />
            </div>

            <div className="sm:col-span-2 flex items-center sm:pt-4">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newSeasonVisible}
                  onChange={(e) => setNewSeasonVisible(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                />
                <span>Visible</span>
              </label>
            </div>

            <div className="sm:col-span-2 sm:pt-4">
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={onAddSeason}
                className="w-full flex items-center justify-center gap-1.5 font-semibold text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Añadir
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
