import React, { useState, useEffect, useMemo } from "react";
import { cn } from "../../../lib/utils";
import { useDebounce } from "../../../lib/hooks/useDebounce";
import { Users, Layers, SlidersHorizontal, ChevronDown, RotateCcw } from "lucide-react";
import { MultiSelectDropdown } from "../../ui/MultiSelectDropdown";

export function StartlistFilters(props: any) {
  const {
    startlistFilterTeam,
    setStartlistFilterTeam,
    uniqueTeams = [],
    startlistFilterRondas,
    setStartlistFilterRondas,
    uniqueRondas = [],
    startlistFilterDiasMin,
    setStartlistFilterDiasMin,
    startlistFilterDiasMax,
    setStartlistFilterDiasMax,
    startlistFilterPuntosMin,
    setStartlistFilterPuntosMin,
    startlistFilterPuntosMax,
    setStartlistFilterPuntosMax,
    startlistFilterDebut,
    setStartlistFilterDebut,
  } = props;

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [localDiasMin, setLocalDiasMin] = useState<number | "">(startlistFilterDiasMin);
  const [localDiasMax, setLocalDiasMax] = useState<number | "">(startlistFilterDiasMax);
  const [localPuntosMin, setLocalPuntosMin] = useState<number | "">(startlistFilterPuntosMin);
  const [localPuntosMax, setLocalPuntosMax] = useState<number | "">(startlistFilterPuntosMax);

  const debouncedDiasMin = useDebounce(localDiasMin, 500);
  const debouncedDiasMax = useDebounce(localDiasMax, 500);
  const debouncedPuntosMin = useDebounce(localPuntosMin, 500);
  const debouncedPuntosMax = useDebounce(localPuntosMax, 500);

  useEffect(() => {
    if (String(debouncedDiasMin) !== String(startlistFilterDiasMin)) setStartlistFilterDiasMin(debouncedDiasMin);
  }, [debouncedDiasMin, startlistFilterDiasMin, setStartlistFilterDiasMin]);

  useEffect(() => {
    if (String(debouncedDiasMax) !== String(startlistFilterDiasMax)) setStartlistFilterDiasMax(debouncedDiasMax);
  }, [debouncedDiasMax, startlistFilterDiasMax, setStartlistFilterDiasMax]);

  useEffect(() => {
    if (String(debouncedPuntosMin) !== String(startlistFilterPuntosMin)) setStartlistFilterPuntosMin(debouncedPuntosMin);
  }, [debouncedPuntosMin, startlistFilterPuntosMin, setStartlistFilterPuntosMin]);

  useEffect(() => {
    if (String(debouncedPuntosMax) !== String(startlistFilterPuntosMax)) setStartlistFilterPuntosMax(debouncedPuntosMax);
  }, [debouncedPuntosMax, startlistFilterPuntosMax, setStartlistFilterPuntosMax]);

  // Handle external reset
  useEffect(() => { if (startlistFilterDiasMin === "") setLocalDiasMin(""); }, [startlistFilterDiasMin]);
  useEffect(() => { if (startlistFilterDiasMax === "") setLocalDiasMax(""); }, [startlistFilterDiasMax]);
  useEffect(() => { if (startlistFilterPuntosMin === "") setLocalPuntosMin(""); }, [startlistFilterPuntosMin]);
  useEffect(() => { if (startlistFilterPuntosMax === "") setLocalPuntosMax(""); }, [startlistFilterPuntosMax]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (Array.isArray(startlistFilterTeam) && startlistFilterTeam.length > 0 && startlistFilterTeam.length < uniqueTeams.length) count++;
    if (Array.isArray(startlistFilterRondas) && startlistFilterRondas.length > 0 && startlistFilterRondas.length < uniqueRondas.length) count++;
    if (localDiasMin !== "" || localDiasMax !== "") count++;
    if (localPuntosMin !== "" || localPuntosMax !== "") count++;
    if (startlistFilterDebut && startlistFilterDebut !== "Todos") count++;
    return count;
  }, [
    startlistFilterTeam,
    uniqueTeams.length,
    startlistFilterRondas,
    uniqueRondas.length,
    localDiasMin,
    localDiasMax,
    localPuntosMin,
    localPuntosMax,
    startlistFilterDebut,
  ]);

  const handleClearAll = () => {
    setStartlistFilterTeam(uniqueTeams);
    setStartlistFilterRondas(uniqueRondas);
    setLocalDiasMin("");
    setLocalDiasMax("");
    setLocalPuntosMin("");
    setLocalPuntosMax("");
    setStartlistFilterDiasMin("");
    setStartlistFilterDiasMax("");
    setStartlistFilterPuntosMin("");
    setStartlistFilterPuntosMax("");
    setStartlistFilterDebut("Todos");
  };

  return (
    <div className="copy-button-ignore bg-slate-50/90 dark:bg-slate-900/75 rounded-xl border border-slate-200 dark:border-slate-800">
      {/* Mobile collapsible header */}
      <div className="flex sm:hidden items-center justify-between px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setIsMobileOpen((prev) => !prev)}
          className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          aria-expanded={isMobileOpen}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>
            Filtros {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ""}
          </span>
          <ChevronDown
            className={cn(
              "w-3.5 h-3.5 text-slate-400 transition-transform",
              isMobileOpen && "rotate-180"
            )}
          />
        </button>

        {activeFiltersCount > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Limpiar</span>
          </button>
        )}
      </div>

      {/* Filters body */}
      <div
        className={cn(
          "flex-wrap gap-4 items-end p-4 border-t border-slate-200 dark:border-slate-800 sm:border-t-0",
          isMobileOpen ? "flex" : "hidden sm:flex"
        )}
      >
        <MultiSelectDropdown
          label="Equipo"
          allItems={uniqueTeams}
          selectedItems={startlistFilterTeam}
          onChange={setStartlistFilterTeam}
          placeholderAll="Todos los equipos"
          placeholderNone="Ningún equipo"
          unitLabelSingular="equipo"
          unitLabelPlural="equipos"
          icon={<Users className="w-3.5 h-3.5 text-slate-400" />}
        />

        <MultiSelectDropdown
          label="Rondas"
          allItems={uniqueRondas}
          selectedItems={startlistFilterRondas}
          onChange={setStartlistFilterRondas}
          placeholderAll="Todas las rondas"
          placeholderNone="Ninguna ronda"
          unitLabelSingular="ronda"
          unitLabelPlural="rondas"
          icon={<Layers className="w-3.5 h-3.5 text-slate-400" />}
        />

        <div className="flex flex-col gap-1 flex-1 min-w-[180px]">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase flex gap-1 items-center">
            Días{" "}
            <span className="text-slate-400 dark:text-slate-500 font-normal">(Min - Max)</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={localDiasMin}
              onChange={(e) =>
                setLocalDiasMin(
                  e.target.value === "" ? "" : Number(e.target.value),
                )
              }
              placeholder="Mín"
              className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-amber-500/40 placeholder:text-slate-400"
            />
            <span className="text-slate-400">-</span>
            <input
              type="number"
              value={localDiasMax}
              onChange={(e) =>
                setLocalDiasMax(
                  e.target.value === "" ? "" : Number(e.target.value),
                )
              }
              placeholder="Máx"
              className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-amber-500/40 placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1 flex-1 min-w-[180px]">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase flex gap-1 items-center">
            Puntos{" "}
            <span className="text-slate-400 dark:text-slate-500 font-normal">(Min - Max)</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={localPuntosMin}
              onChange={(e) =>
                setLocalPuntosMin(
                  e.target.value === "" ? "" : Number(e.target.value),
                )
              }
              placeholder="Mín"
              className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-amber-500/40 placeholder:text-slate-400"
            />
            <span className="text-slate-400">-</span>
            <input
              type="number"
              value={localPuntosMax}
              onChange={(e) =>
                setLocalPuntosMax(
                  e.target.value === "" ? "" : Number(e.target.value),
                )
              }
              placeholder="Máx"
              className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-amber-500/40 placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Debut
          </label>
          <select
            value={startlistFilterDebut}
            onChange={(e) => setStartlistFilterDebut(e.target.value)}
            className="px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm outline-none text-slate-700 dark:text-slate-100 font-medium hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
          >
            <option value="Todos">Todos</option>
            <option value="Sí">Sí</option>
            <option value="No">No</option>
          </select>
        </div>
      </div>
    </div>
  );
}


