import React, { useState, useEffect } from "react";
import { cn } from "../../../lib/utils";
import { formatNumberSpanish } from "../../../lib/data-processing";
import { Search } from "lucide-react";
import { Button } from "../../ui/button";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useDataStore } from "../../../lib/stores/useDataStore";
import { getCyclistAvatar } from "../../../lib/utils/teamColors";
import { useTheme } from "../../../lib/theme/ThemeContext";
import { SortableHeader } from "../../ui/SortableHeader";
import {
  useIsMyTeam,
  MY_TEAM_ROW_CLASS,
  MY_TEAM_STICKY_CELL_CLASS,
} from "../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../ui/MyTeamBadge";

export function StartlistTable(props: any) {
  const files = useDataStore((s) => s.files);
  const configuracionData = files.configuracion?.data || [];
  const getValue = (key: string, defaultValue: any) => {
    const item = configuracionData.find((item: any) => item.key === key);
    if (item === undefined) return defaultValue;
    if (item.value === "true") return true;
    if (item.value === "false") return false;
    return item.value;
  };
  const fantasyCardsEnabled = getValue("fantasy_cards_enabled", true);

  const {
    startlistScrollRef, startlistSortCol, startlistSortDir, toggleSort,
    filteredRowPagination, filteredRows, memoizedData, 
    setStartlistFilterTeam, setStartlistFilterRondas, setStartlistFilterDiasMin, setStartlistFilterDiasMax, 
    setStartlistFilterDebut, setStartlistFilterPuntosMin, setStartlistFilterPuntosMax, isStartlistCopying,
    isExpanded
  } = props;
  
  const { mobileTableView } = useTheme();
  const isMyTeamFn = useIsMyTeam();
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const isMobileCards = isMobile && mobileTableView === "cards";

  const rowVirtualizer = useVirtualizer({
    count: filteredRows.length,
    getScrollElement: () => startlistScrollRef.current,
    estimateSize: () => isMobileCards ? 180 : 42,
    overscan: 10,
  });

  useEffect(() => {
    rowVirtualizer.measure();
  }, [isMobileCards, rowVirtualizer]);

  const virtualItems = rowVirtualizer.getVirtualItems();
  const paddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0;
  const paddingBottom = virtualItems.length > 0
    ? rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end
    : 0;

  return (
    <>
      <div
        ref={startlistScrollRef}
        className={cn(
          "table-responsive-wrapper min-h-[300px] overflow-auto border-0 md:border md:border-neutral-200 rounded-lg flex-1 crosshair-container w-full h-full",
          isExpanded ? "max-h-none" : "max-h-[800px]"
        )}
      >
        <table className="w-full text-[13px] text-left block md:table min-w-0 md:min-w-[750px] md:table-fixed border-collapse">
          <thead className="text-[11px] text-neutral-500 uppercase sticky top-0 z-10 bg-neutral-50 shadow-[0_1px_0_0_#e5e5e5] hidden md:table-header-group">
            <tr>
              <SortableHeader
                label="Equipo"
                sortKey="jugador"
                activeSortKey={startlistSortCol}
                sortDirection={startlistSortDir}
                onSort={toggleSort}
                meaning="Equipo fantasy propietario del ciclista y su número de orden en el draft [#]."
                formula="Cruce entre la lista de salida y la hoja de Elecciones del draft."
                className="px-3 py-2.5 w-[24%] sticky left-0 bg-neutral-50 z-20 shadow-[1px_0_0_0_#e5e5e5,4px_0_8px_-2px_rgba(0,0,0,0.05)]"
              />
              <SortableHeader
                label="Dorsal"
                sortKey="dorsal"
                activeSortKey={startlistSortCol}
                sortDirection={startlistSortDir}
                onSort={toggleSort}
                align="center"
                meaning="Número de dorsal oficial asignado al ciclista en esta carrera."
                formula="Extraído directamente de la startlist oficial importada."
                className="px-2 py-2.5 w-16 font-medium"
              />
              <SortableHeader
                label="Ciclista"
                sortKey="ciclista"
                activeSortKey={startlistSortCol}
                sortDirection={startlistSortDir}
                onSort={toggleSort}
                meaning="Nombre del corredor convocado en la lista de salida."
                formula="Orden alfabético según el registro oficial de la startlist."
                className="px-3 py-2.5 text-neutral-800 font-semibold w-[23%]"
              />
              <SortableHeader
                label="País"
                sortKey="pais"
                activeSortKey={startlistSortCol}
                sortDirection={startlistSortDir}
                onSort={toggleSort}
                align="center"
                meaning="Nacionalidad deportiva del ciclista."
                formula="Código UCI de país cargado desde la ficha de ciclistas."
                className="px-2 py-2.5 w-[9%]"
              />
              <SortableHeader
                label="Escuadra"
                sortKey="equipo"
                activeSortKey={startlistSortCol}
                sortDirection={startlistSortDir}
                onSort={toggleSort}
                align="center"
                meaning="Equipo profesional UCI real con el que compite el corredor."
                formula="Código abreviado del equipo UCI procedente del archivo de Ciclistas."
                className="px-2 py-2.5 w-[10%]"
              />
              <SortableHeader
                label="RND"
                sortKey="ronda"
                activeSortKey={startlistSortCol}
                sortDirection={startlistSortDir}
                onSort={toggleSort}
                align="center"
                meaning="Ronda del draft en la que fue seleccionado este corredor."
                formula="Número de ronda en Elecciones (R01–R03 resaltadas en amarillo como primeras rondas)."
                className="px-2 py-2.5 w-16"
              />
              <SortableHeader
                label="Días"
                sortKey="dias"
                activeSortKey={startlistSortCol}
                sortDirection={startlistSortDir}
                onSort={toggleSort}
                align="center"
                meaning="Días de competición acumulados por el ciclista durante la temporada."
                formula="Conteo total de días de carrera registrados en el archivo de Ciclistas."
                className="px-2 py-2.5 w-16"
              />
              <SortableHeader
                label="Debut"
                sortKey="debut"
                activeSortKey={startlistSortCol}
                sortDirection={startlistSortDir}
                onSort={toggleSort}
                align="center"
                meaning="Indica si el ciclista debuta esta temporada sin días de competición previos."
                formula="Marca 'Sí' cuando el ciclista registra 0 días de competición previos."
                className="px-2 py-2.5 w-[8%]"
              />
              <SortableHeader
                label="Ptos"
                sortKey="puntos"
                activeSortKey={startlistSortCol}
                sortDirection={startlistSortDir}
                onSort={toggleSort}
                align="right"
                meaning="Puntos fantasy con los que llega el ciclista antes de disputarse esta carrera."
                formula="Puntos totales de la temporada del ciclista menos los puntos que pudiera tener ya registrados en esta prueba."
                className="px-3 py-2.5 w-20"
              />
              <SortableHeader
                label="Victorias"
                sortKey="victorias"
                activeSortKey={startlistSortCol}
                sortDirection={startlistSortDir}
                onSort={toggleSort}
                align="center"
                meaning="Número de victorias conseguidas por el ciclista en la temporada."
                formula="Suma de primeros puestos (etapas, clásicas y clasificaciones generales) registrados en la temporada."
                className="px-2 py-2.5 w-[10%]"
              />
            </tr>
          </thead>
          <tbody className="divide-y md:divide-neutral-50/50 hover:[&>tr]:bg-neutral-50/50 block md:table-row-group pb-4 md:pb-0 px-2 md:px-0">
            {filteredRows.length === 0 ? (
              <tr className="block">
                <td colSpan={10} className="py-12 border-none block w-full">
                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mb-4">
                      <Search className="w-8 h-8 text-neutral-400" />
                    </div>
                    <h4 className="text-lg font-semibold text-neutral-900 mb-1">
                      No hay resultados
                    </h4>
                    <p className="text-sm text-neutral-500 max-w-sm mb-4">
                      No se han encontrado ciclistas que coincidan con los
                      filtros actuales.
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setStartlistFilterTeam("All");
                        setStartlistFilterRondas([]);
                        setStartlistFilterDiasMin("");
                        setStartlistFilterDiasMax("");
                        setStartlistFilterDebut("Todos");
                        setStartlistFilterPuntosMin("");
                        setStartlistFilterPuntosMax("");
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
                    >
                      Limpiar filtros
                    </Button>
                  </div>
                </td>
              </tr>
            ) : isStartlistCopying ? (
              // BYPASS VIRTUALIZER PARA LA CAPTURA DE IMAGEN
              (isStartlistCopying === "full" ? filteredRows : typeof isStartlistCopying === 'string' && isStartlistCopying.startsWith('p') ? filteredRows.slice((parseInt(isStartlistCopying.substring(1)) - 1) * 50, parseInt(isStartlistCopying.substring(1)) * 50) : filteredRows).map((r, i) => {
                const getCyclistPointsColorStyle = (punt: number) => {
                  if (punt === 0 && memoizedData.maxCyclistPoints === 0)
                    return {};
                  const min = memoizedData.minCyclistPoints;
                  const max = memoizedData.maxCyclistPoints;
                  const range = max - min;
                  const val = punt - min;
                  const t =
                    range === 0 ? 1 : Math.max(0, Math.min(1, val / range));
                  return {
                    backgroundColor: `hsla(${t * 120}, 70%, 50%, 0.15)`,
                    color: `hsla(${t * 120}, 80%, 35%, 1)`,
                  };
                };

                const isMyTeam = isMyTeamFn(r.jugador, r.jugadorName, r.nombreEquipo);
                return (
                  <tr
                    key={i}
                    data-index={i}
                    className={cn(
                      "group flex flex-row flex-wrap md:table-row border border-neutral-200 md:border-none rounded-xl md:rounded-none mb-3 md:mb-0 shadow-sm md:shadow-none divide-y md:divide-y-0 divide-neutral-100",
                      isMyTeam ? MY_TEAM_ROW_CLASS : "bg-white"
                    )}
                  >
                  <td
                    className={cn(
                      "w-full px-4 py-3 md:px-3 md:py-2 font-medium text-neutral-800 truncate sticky left-0 z-10 md:shadow-[1px_0_0_0_#e5e5e5,4px_0_8px_-2px_rgba(0,0,0,0.05)] flex justify-between items-center md:table-cell rounded-t-xl md:rounded-none border-b border-neutral-100 md:border-b-0",
                      isMyTeam
                        ? cn(MY_TEAM_STICKY_CELL_CLASS, "font-bold shadow-[inset_3px_0_0_0_#f59e0b]")
                        : "bg-neutral-50/50 md:bg-white group-hover:bg-blue-50/50"
                    )}
                    title={r.jugador}
                  >
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Equipo ({r.jugadorName})</span>
                    <span className="inline-flex items-center gap-1.5 truncate">
                      {isMyTeam && <MyTeamBadge compact />}
                      <span className="truncate">{r.jugador}</span>
                    </span>
                  </td>
                  
                  <td className={cn("px-4 py-3 md:px-3 md:py-2 flex flex-col md:table-cell items-center gap-1 text-center border-r md:border-r-0 border-neutral-100", isMyTeam ? "bg-transparent" : "bg-white md:bg-transparent")}>
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Dor</span>
                    <span className="text-neutral-500 font-mono tabular-nums text-sm md:text-[11px]">{r.dorsal}</span>
                  </td>

                  <td
                    className={cn(
                      "w-full px-4 py-3 md:px-3 md:py-2 font-semibold text-neutral-900 truncate flex flex-col md:table-cell gap-1 border-t md:border-t-0 border-neutral-100 text-center md:text-left",
                      isMyTeam ? "bg-transparent" : "bg-white md:bg-transparent"
                    )}
                    title={r.ciclista}
                  >
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Ciclista</span>
                    <div className="flex items-center gap-2 justify-center md:justify-start">
                      {fantasyCardsEnabled && (
                        <img src={getCyclistAvatar(r.ciclista)} alt={r.ciclista} className="w-7 h-7 rounded-full bg-neutral-100 border border-neutral-200 shrink-0" loading="lazy" />
                      )}
                      <span className="text-[15px] md:text-[13px] font-bold">{r.ciclista}</span>
                    </div>
                  </td>

                  <td className={cn("px-4 py-3 md:px-3 md:py-2 flex flex-col items-center justify-center md:table-cell gap-1 text-center border-r md:border-r-0 border-neutral-100", isMyTeam ? "bg-transparent" : "bg-white md:bg-transparent")}>
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">País</span>
                    <span className="text-2xl md:text-xl md:text-base leading-none" title={r.paisLetras}>{r.pais}</span>
                  </td>
                  <td className={cn("px-4 py-3 md:px-3 md:py-2 flex flex-col items-center md:table-cell gap-1 text-center", isMyTeam ? "bg-transparent" : "bg-white md:bg-transparent")}>
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Equipo</span>
                    <span className="font-medium text-neutral-700 truncate" title={r.equipo}>{r.equipo}</span>
                  </td>
                  
                  <td className="px-4 py-3 md:px-3 md:py-2 flex flex-col md:table-cell justify-between items-center text-center border-r md:border-r-0 border-neutral-100 gap-1 content-center bg-white md:bg-transparent">
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">RND</span>
                    <div className="flex-1 flex items-center justify-center">
                      <span className={cn(
                        "font-mono tabular-nums text-sm md:text-[11px] px-2 py-0.5 rounded",
                        (r.ronda === "01" || r.ronda === "02" || r.ronda === "03") ? "bg-yellow-100 text-yellow-800 font-bold" : "text-neutral-600"
                      )}>
                        {r.ronda}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 md:px-3 md:py-2 flex flex-col md:table-cell justify-between items-center text-center border-r md:border-r-0 border-neutral-100 gap-1 content-center bg-white md:bg-transparent">
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Días</span>
                    <div className="flex-1 flex items-center justify-center">
                      <span className={cn(
                        "font-mono tabular-nums text-sm md:text-[11px] px-2 py-0.5 rounded",
                        r.dias === 0 && "bg-red-100 text-red-700 font-bold",
                        r.dias > 0 && r.dias === memoizedData?.maxDias && "bg-green-100 text-green-700 font-bold",
                        r.dias > 0 && r.dias === memoizedData?.minDias && r.dias !== memoizedData?.maxDias && "bg-orange-100 text-orange-800 font-bold",
                        r.dias > 0 && r.dias !== memoizedData?.maxDias && r.dias !== memoizedData?.minDias && "text-neutral-600"
                      )}>
                        {r.dias}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 md:px-3 md:py-2 flex flex-col md:table-cell justify-between items-center text-center gap-1 content-center bg-white md:bg-transparent">
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Debut</span>
                    <div className="flex-1 flex items-center justify-center">
                      {r.debut === "Sí" ? (
                        <span className="bg-blue-100 text-blue-700 border border-blue-300 shadow-sm px-2 py-0.5 md:px-1.5 md:py-0.5 rounded uppercase tracking-wider relative text-xs md:text-[10px] font-bold">
                          Sí
                        </span>
                      ) : <span className="text-neutral-400 md:hidden">-</span>}
                    </div>
                  </td>
                  
                  <td
                    className="w-full px-4 py-3 md:px-3 md:py-2 flex justify-between items-center md:table-cell bg-blue-50/30 md:bg-transparent font-mono tabular-nums text-sm md:text-[11px] font-bold text-neutral-700 text-right border-t md:border-t-0 border-neutral-100"
                    style={
                      r.puntos > 0 ? getCyclistPointsColorStyle(r.puntos) : {}
                    }
                  >
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider" style={{color: "inherit", opacity: 0.7}}>Ptos</span>
                    <span className="">{formatNumberSpanish(r.puntos)}</span>
                  </td>
                  <td className="w-full md:w-auto px-4 py-3 md:px-3 md:py-2 flex justify-between items-center md:table-cell rounded-b-xl md:rounded-none bg-blue-50/30 md:bg-transparent font-mono tabular-nums text-sm md:text-[11px] font-bold text-neutral-700 text-center border-t md:border-t-0 border-neutral-100">
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Vic</span>
                    {r.victorias > 0 ? <span className="text-green-700 bg-green-100 px-1.5 py-0.5 rounded font-bold">{r.victorias}</span> : "-"}
                  </td>
                  </tr>
                );
              })
            ) : (
              <>
                {paddingTop > 0 && <tr className="block md:table-row"><td style={{height: `${paddingTop}px`, display: "block"}} colSpan={10} /></tr>}
                {virtualItems.map((virtualRow) => {
                  const i = virtualRow.index;
                  const r = filteredRows[i];

                  const getCyclistPointsColorStyle = (punt: number) => {
                    if (punt === 0 && memoizedData.maxCyclistPoints === 0)
                      return {};
                    const min = memoizedData.minCyclistPoints;
                    const max = memoizedData.maxCyclistPoints;
                    const range = max - min;
                    const val = punt - min;
                    const t =
                      range === 0 ? 1 : Math.max(0, Math.min(1, val / range));
                    return {
                      backgroundColor: `hsla(${t * 120}, 70%, 50%, 0.15)`,
                      color: `hsla(${t * 120}, 80%, 35%, 1)`,
                    };
                  };

                  const isMyTeam = isMyTeamFn(r.jugador, r.jugadorName, r.nombreEquipo);
                  return (
                    <tr
                      key={virtualRow.key}
                      data-index={virtualRow.index}
                      ref={rowVirtualizer.measureElement}
                      className={cn(
                        "group hover:bg-blue-50/50 transition-colors flex flex-row flex-wrap md:table-row border border-neutral-200 md:border-none rounded-xl md:rounded-none mb-3 md:mb-0 shadow-sm md:shadow-none divide-y md:divide-y-0 divide-neutral-100",
                        isMyTeam ? MY_TEAM_ROW_CLASS : "bg-white"
                      )}
                    >
                    <td
                      className={cn(
                        "w-full px-4 py-3 md:px-3 md:py-2 font-medium text-neutral-800 truncate sticky left-0 z-10 md:shadow-[1px_0_0_0_#e5e5e5,4px_0_8px_-2px_rgba(0,0,0,0.05)] flex justify-between items-center md:table-cell rounded-t-xl md:rounded-none border-b border-neutral-100 md:border-b-0",
                        isMyTeam
                          ? cn(MY_TEAM_STICKY_CELL_CLASS, "font-bold shadow-[inset_3px_0_0_0_#f59e0b]")
                          : "bg-neutral-50/50 md:bg-white group-hover:bg-blue-50/50"
                      )}
                      title={r.jugador}
                    >
                      <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Equipo ({r.jugadorName})</span>
                      <span className="inline-flex items-center gap-1.5 truncate">
                        {isMyTeam && <MyTeamBadge compact />}
                        <span className="truncate">{r.jugador}</span>
                      </span>
                    </td>
                    
                    <td className={cn("px-4 py-3 md:px-3 md:py-2 flex flex-col md:table-cell items-center gap-1 text-center border-r md:border-r-0 border-neutral-100", isMyTeam ? "bg-transparent" : "bg-white md:bg-transparent")}>
                      <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Dor</span>
                      <span className="text-neutral-500 font-mono tabular-nums text-sm md:text-[11px]">{r.dorsal}</span>
                    </td>

                    <td
                      className={cn(
                        "w-full px-4 py-3 md:px-3 md:py-2 font-semibold text-neutral-900 truncate flex flex-col md:table-cell gap-1 border-t md:border-t-0 border-neutral-100 text-center md:text-left",
                        isMyTeam ? "bg-transparent" : "bg-white md:bg-transparent"
                      )}
                      title={r.ciclista}
                    >
                      <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Ciclista</span>
                      <span className="text-[15px] md:text-[13px] font-bold">{r.ciclista}</span>
                    </td>

                    <td className={cn("px-4 py-3 md:px-3 md:py-2 flex flex-col items-center justify-center md:table-cell gap-1 text-center border-r md:border-r-0 border-neutral-100", isMyTeam ? "bg-transparent" : "bg-white md:bg-transparent")}>
                      <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">País</span>
                      <span className="text-2xl md:text-xl md:text-base leading-none" title={r.paisLetras}>{r.pais}</span>
                    </td>
                    <td className={cn("px-4 py-3 md:px-3 md:py-2 flex flex-col items-center md:table-cell gap-1 text-center", isMyTeam ? "bg-transparent" : "bg-white md:bg-transparent")}>
                      <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Equipo</span>
                      <span className="font-medium text-neutral-700 truncate" title={r.equipo}>{r.equipo}</span>
                    </td>
                    
                    <td className="px-4 py-3 md:px-3 md:py-2 flex flex-col md:table-cell justify-between items-center text-center border-r md:border-r-0 border-neutral-100 gap-1 content-center bg-white md:bg-transparent">
                      <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">RND</span>
                      <div className="flex-1 flex items-center justify-center">
                        <span className={cn(
                          "font-mono tabular-nums text-sm md:text-[11px] px-2 py-0.5 rounded",
                          (r.ronda === "01" || r.ronda === "02" || r.ronda === "03") ? "bg-yellow-100 text-yellow-800 font-bold" : "text-neutral-600"
                        )}>
                          {r.ronda}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 md:px-3 md:py-2 flex flex-col md:table-cell justify-between items-center text-center border-r md:border-r-0 border-neutral-100 gap-1 content-center bg-white md:bg-transparent">
                      <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Días</span>
                      <div className="flex-1 flex items-center justify-center">
                        <span className={cn(
                          "font-mono tabular-nums text-sm md:text-[11px] px-2 py-0.5 rounded",
                          r.dias === 0 && "bg-red-100 text-red-700 font-bold",
                          r.dias > 0 && r.dias === memoizedData?.maxDias && "bg-green-100 text-green-700 font-bold",
                          r.dias > 0 && r.dias === memoizedData?.minDias && r.dias !== memoizedData?.maxDias && "bg-orange-100 text-orange-800 font-bold",
                          r.dias > 0 && r.dias !== memoizedData?.maxDias && r.dias !== memoizedData?.minDias && "text-neutral-600"
                        )}>
                          {r.dias}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 md:px-3 md:py-2 flex flex-col md:table-cell justify-between items-center text-center gap-1 content-center bg-white md:bg-transparent">
                      <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Debut</span>
                      <div className="flex-1 flex items-center justify-center">
                        {r.debut === "Sí" ? (
                          <span className="bg-blue-100 text-blue-700 border border-blue-300 shadow-sm px-2 py-0.5 md:px-1.5 md:py-0.5 rounded uppercase tracking-wider relative text-xs md:text-[10px] font-bold">
                            Sí
                          </span>
                        ) : <span className="text-neutral-400 md:hidden">-</span>}
                      </div>
                    </td>
                    
                    <td
                      className="w-full px-4 py-3 md:px-3 md:py-2 flex justify-between items-center md:table-cell bg-blue-50/30 md:bg-transparent font-mono tabular-nums text-sm md:text-[11px] font-bold text-neutral-700 text-right border-t md:border-t-0 border-neutral-100"
                      style={
                        r.puntos > 0 ? getCyclistPointsColorStyle(r.puntos) : {}
                      }
                    >
                      <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider" style={{color: "inherit", opacity: 0.7}}>Ptos</span>
                      {r.puntos > 0 ? formatNumberSpanish(r.puntos) : "-"}
                    </td>
                    <td className="w-full md:w-auto px-4 py-3 md:px-3 md:py-2 flex justify-between items-center md:table-cell rounded-b-xl md:rounded-none bg-blue-50/30 md:bg-transparent font-mono tabular-nums text-sm md:text-[11px] font-bold text-neutral-700 text-center border-t md:border-t-0 border-neutral-100">
                      <span className="text-[10px] font-semibold text-neutral-400 uppercase md:hidden tracking-wider">Vic</span>
                      {r.victorias > 0 ? <span className="text-green-700 bg-green-100 px-1.5 py-0.5 rounded font-bold">{r.victorias}</span> : "-"}
                    </td>
                  </tr>
                  );
                })}
                {paddingBottom > 0 && <tr className="block md:table-row"><td style={{height: `${paddingBottom}px`, display: "block"}} colSpan={10} /></tr>}
              </>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
