import React, { useRef, useState, useEffect } from "react";
import { cn } from "../../../lib/utils";
import { motion } from "motion/react";
import { PixelMedal } from "../../ui/PixelArtIcons";
import { useDataStore } from "../../../lib/stores/useDataStore";
import { SortableHeader } from "../../ui/SortableHeader";
import { useIsMyTeam, MY_TEAM_ROW_CLASS } from "../../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../../ui/MyTeamBadge";

export function TopTeamRow({ 
  team, idx, getPuntosColor, formatNumberSpanish, sortedTeams,
  maxWins, minWins,
  maxPartialWins, minPartialWins,
  maxCarreras, minCarreras,
  maxPpc, minPpc,
  maxDays, minDays,
  maxPpd, minPpd,
  hideDifColumn,
  hidePointsDiff,
  showDraftPos,
  isMyTeam
}: any) {
  const diff = team.diff;
  
  const prevTeam = idx > 0 ? sortedTeams[idx - 1] : null;
  const pointsDiff = prevTeam ? prevTeam.puntos - team.puntos : 0;
  const isClose = pointsDiff > 0 && pointsDiff < 50;

  const getStatColor = (val: number, max: number, min: number, isReverse: boolean = false) => {
    if (max === min) return "text-neutral-500";
    if (val === max) return isReverse ? "text-red-800 font-bold md:bg-red-100" : "text-green-800 font-bold md:bg-green-100";
    if (val === min && val > 0) return isReverse ? "text-green-800 font-bold md:bg-green-100" : "text-red-800 font-bold md:bg-red-100";
    if (val === min && val === 0) return "text-red-800 font-bold md:bg-red-100"; // Red if zero
    return "text-neutral-500";
  };

  return (
    <>
      <td className={cn("px-4 py-3 text-center whitespace-nowrap", !isMyTeam && "bg-neutral-50/50")}>
        <div className="flex items-center justify-center">
          {idx === 0 || idx === 1 || idx === 2 ? (
            <PixelMedal
              place={(idx + 1) as 1 | 2 | 3}
              className="w-6 h-6"
              title={`${idx + 1}º clasificado`}
            />
          ) : (
            <span className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shadow-2xs border border-neutral-200 dark:border-[#343b4a] bg-white dark:bg-[#242934] text-neutral-500 dark:text-slate-300 tabular-nums">
              {idx + 1}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-2 font-bold text-neutral-900 group-hover/row:text-blue-700 transition-colors text-sm">
        <div className="flex items-center gap-2">
          {isMyTeam && <MyTeamBadge compact />}
          <span>
            {team.nombreEquipo} {showDraftPos && <span className="text-xs text-neutral-400 font-normal ml-1">[<span className="font-mono tabular-nums opacity-60">#{team.originalPos === 999 ? '-' : team.originalPos}</span>]</span>}
          </span>
        </div>
      </td>
      {!hideDifColumn && (
      <td className="px-4 py-3 text-center whitespace-nowrap">
        <span className={cn(
          "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
          diff > 0 ? "bg-green-100 text-green-700" : 
          diff < 0 ? "bg-red-100 text-red-700" : 
          "bg-neutral-100 text-neutral-500"
        )}>
          {diff > 0 ? `+${diff}` : diff === 0 ? "0" : diff}
        </span>
      </td>
      )}
      <td className="px-4 py-3 text-center whitespace-nowrap">
        <span className={cn("font-mono tabular-nums text-sm", getStatColor(team.wins, maxWins, minWins))}>
          {team.wins}
        </span>
      </td>
      <td className="px-4 py-3 text-center whitespace-nowrap">
        <span className={cn("font-mono tabular-nums text-sm", getStatColor(team.partialWins, maxPartialWins, minPartialWins))}>
          {team.partialWins}
        </span>
      </td>
      <td className="px-4 py-3 text-center whitespace-nowrap">
        <span className={cn("font-mono tabular-nums text-sm", getStatColor(team.numCarreras, maxCarreras, minCarreras))}>
          {team.numCarreras}
        </span>
      </td>
      <td className="px-4 py-3 text-center whitespace-nowrap">
        <span className={cn("font-mono tabular-nums text-sm", getStatColor(team.ppc, maxPpc, minPpc))}>
          {team.ppc.toFixed(1)}
        </span>
      </td>
      <td className="px-4 py-3 text-center whitespace-nowrap">
        <span className={cn("font-mono tabular-nums text-sm", getStatColor(team.totalDays, maxDays, minDays))}>
          {team.totalDays}
        </span>
      </td>
      <td className="px-4 py-3 text-center whitespace-nowrap">
        <span className={cn("font-mono tabular-nums text-sm", getStatColor(team.ppd, maxPpd, minPpd))}>
          {team.ppd.toFixed(1)}
        </span>
      </td>
      <td className={cn("px-4 py-2 text-right", !isMyTeam && "bg-blue-50/20")}>
        <div className="flex flex-col items-end">
          <span 
            className="font-black font-mono tabular-nums text-sm tracking-tight"
            style={{ color: getPuntosColor(team.puntos) }}
          >
            {formatNumberSpanish(team.puntos)}
          </span>
          {!hidePointsDiff && isClose && (
            <span className="text-[10px] text-red-500 font-bold leading-none mt-0.5">
              -{formatNumberSpanish(pointsDiff)} pts
            </span>
          )}
        </div>
      </td>
    </>
  );
}

export function TopTeamsTableContent({ 
  topTeamsSortColumn,
  topTeamsSortDirection,
  handleTeamsSort,
  sortedTeams,
  getPuntosColor,
  formatNumberSpanish,
  maxWins, minWins,
  maxPartialWins, minPartialWins,
  maxCarreras, minCarreras,
  maxPpc, minPpc,
  maxDays, minDays,
  maxPpd, minPpd,
  dense = false,
  scrollRef,
  hideDifColumn = false,
  hidePointsDiff = false,
  showDraftPos = false,
  isExpanded = false
}: any) {
  const [isMobile, setIsMobile] = useState(false);
  const isMyTeamFn = useIsMyTeam();
  const files = useDataStore((s) => s.files);
  const configuracionData = files.configuracion?.data || [];

  const getValue = (key: string, defaultValue: any) => {
    const item = configuracionData.find((item: any) => item.key === key);
    if (item === undefined) return defaultValue;
    if (item.value === "true") return true;
    if (item.value === "false") return false;
    return item.value;
  };
  
  const animationsEnabled = getValue("animations_enabled", true);
  
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const pxClass = dense ? "px-6 py-3" : "px-6 py-4";
  const internalRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={scrollRef || internalRef} className={cn("table-responsive-wrapper min-h-[300px] overflow-auto w-full scrollbar-thin px-2 md:px-0", isExpanded ? "max-h-none" : dense ? "max-h-[80vh]" : "max-h-[600px]")}>
    <table className="w-full min-w-[900px] text-sm text-left border-collapse">
      <thead className="sticky top-0 z-10 bg-neutral-50 shadow-sm border-b-2 border-neutral-200 text-[10px] font-bold text-neutral-500 uppercase tracking-wider">
        <tr>
          <SortableHeader
            label="Pos"
            sortKey="originalPos"
            activeSortKey={topTeamsSortColumn}
            sortDirection={topTeamsSortDirection}
            onSort={handleTeamsSort}
            align="center"
            meaning="Posición actual del equipo en la clasificación filtrada (y orden original de draft al pulsar)."
            formula="Ordenado por puntos acumulados en el periodo y categorías seleccionadas."
            className={`${pxClass} ${dense ? 'w-24' : 'rounded-tl-xl w-20'}`}
          />
          <SortableHeader
            label="Equipo"
            sortKey="nombreEquipo"
            activeSortKey={topTeamsSortColumn}
            sortDirection={topTeamsSortDirection}
            onSort={handleTeamsSort}
            meaning="Nombre del equipo fantasy participante en la liga."
            formula="Identificador del mánager según la hoja de Equipos."
            className={pxClass}
          />
          {!hideDifColumn && (
            <SortableHeader
              label="Dif"
              sortKey="diff"
              activeSortKey={topTeamsSortColumn}
              sortDirection={topTeamsSortDirection}
              onSort={handleTeamsSort}
              align="center"
              meaning="Puestos ganados (+) o perdidos (−) respecto al orden de elección del draft."
              formula="Puesto en el orden del draft − Posición actual en la clasificación."
              className={`${pxClass} ${dense ? 'w-24' : 'w-20'} whitespace-nowrap`}
            />
          )}
          <SortableHeader
            label="Vic"
            sortKey="wins"
            activeSortKey={topTeamsSortColumn}
            sortDirection={topTeamsSortDirection}
            onSort={handleTeamsSort}
            align="center"
            meaning="Carreras oficiales ganadas por el equipo."
            formula="Número de pruebas en las que este equipo sumó más puntos que el resto de rivales."
            className={`${pxClass} ${dense ? 'w-32' : 'w-24'} whitespace-nowrap`}
          />
          <SortableHeader
            label="Parc"
            sortKey="partialWins"
            activeSortKey={topTeamsSortColumn}
            sortDirection={topTeamsSortDirection}
            onSort={handleTeamsSort}
            align="center"
            meaning="Victorias parciales conseguidas por ciclistas del equipo."
            formula="Recuento de primeros puestos en etapas, prólogos y clasificaciones secundarias."
            className={`${pxClass} ${dense ? 'w-32' : 'w-24'} whitespace-nowrap`}
          />
          <SortableHeader
            label="Carr"
            sortKey="numCarreras"
            activeSortKey={topTeamsSortColumn}
            sortDirection={topTeamsSortDirection}
            onSort={handleTeamsSort}
            align="center"
            meaning="Número de carreras distintas en las que el equipo ha logrado puntuar."
            formula="Conteo único de pruebas con al menos 1 punto sumado dentro del filtro activo."
            className={`${pxClass} ${dense ? 'w-32' : 'w-24'} whitespace-nowrap`}
          />
          <SortableHeader
            label="P/C"
            sortKey="ppc"
            activeSortKey={topTeamsSortColumn}
            sortDirection={topTeamsSortDirection}
            onSort={handleTeamsSort}
            align="center"
            meaning="Puntos medios por carrera puntuada (eficiencia por prueba)."
            formula="Puntos totales ÷ Número de carreras en las que ha puntuado (Carr)."
            className={`${pxClass} ${dense ? 'w-32' : 'w-24'} whitespace-nowrap`}
          />
          <SortableHeader
            label="Días"
            sortKey="totalDays"
            activeSortKey={topTeamsSortColumn}
            sortDirection={topTeamsSortDirection}
            onSort={handleTeamsSort}
            align="center"
            meaning="Días de competición acumulados por toda la plantilla del equipo."
            formula="Suma de los días de competición de todos los ciclistas drafteados en la plantilla."
            className={`${pxClass} ${dense ? 'w-32' : 'w-24'} whitespace-nowrap`}
          />
          <SortableHeader
            label="P/D"
            sortKey="ppd"
            activeSortKey={topTeamsSortColumn}
            sortDirection={topTeamsSortDirection}
            onSort={handleTeamsSort}
            align="center"
            meaning="Puntos por día de competición (rendimiento por desgaste)."
            formula="Puntos totales ÷ Días de competición acumulados por la plantilla (Días)."
            className={`${pxClass} ${dense ? 'w-32' : 'w-24'} whitespace-nowrap`}
          />
          <SortableHeader
            label="Puntos"
            sortKey="puntos"
            activeSortKey={topTeamsSortColumn}
            sortDirection={topTeamsSortDirection}
            onSort={handleTeamsSort}
            align="right"
            meaning="Puntuación fantasy total acumulada por el equipo en el periodo seleccionado."
            formula="Suma de todos los puntos obtenidos por los ciclistas de la plantilla según el baremo oficial."
            className={`${pxClass} text-neutral-800 ${dense ? 'w-32' : 'rounded-tr-xl w-32'} whitespace-nowrap`}
          />
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-50/50 hover:[&>tr]:bg-neutral-50/50 pb-4">
        {sortedTeams.map((team: any, idx: number) => {
          const RowComponent = animationsEnabled ? motion.tr : "tr";
          const rowProps = animationsEnabled ? {
            layout: true,
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            transition: { duration: 0.2 }
          } : {};

          const isMyTeam = isMyTeamFn(team.nombreEquipo, team.jugador);
          return (
          <RowComponent 
            {...rowProps as any}
            key={team.nombreEquipo}
            className={cn(
              "hover:bg-blue-50/30 transition-colors group/row",
              isMyTeam && MY_TEAM_ROW_CLASS
            )}
          >
            <TopTeamRow
              team={team}
              idx={idx}
              getPuntosColor={getPuntosColor}
              formatNumberSpanish={formatNumberSpanish}
              sortedTeams={sortedTeams}
              maxWins={maxWins}
              minWins={minWins}
              maxPartialWins={maxPartialWins}
              minPartialWins={minPartialWins}
              maxCarreras={maxCarreras}
              minCarreras={minCarreras}
              maxPpc={maxPpc}
              minPpc={minPpc}
              maxDays={maxDays}
              minDays={minDays}
              maxPpd={maxPpd}
              minPpd={minPpd}
              hideDifColumn={hideDifColumn}
              hidePointsDiff={hidePointsDiff}
              showDraftPos={showDraftPos}
              isMyTeam={isMyTeam}
            />
          </RowComponent>
          );
        })}
      </tbody>
    </table>
    </div>
  );
}
