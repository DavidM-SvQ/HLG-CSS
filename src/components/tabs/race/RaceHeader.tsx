import { AppState } from '../../../lib/types';
import React from "react";
import { PublishedRacesTracker } from "./PublishedRacesTracker";
import { SearchableRaceSelect } from "../../ui/SearchableRaceSelect";
import { getRaceTag, RaceTagInfo } from "../../../lib/utils/themeUtils";
import { getVal, isSameRace } from "../../../lib/data-processing";
import { MetricKpiCard } from "../../ui/MetricKpiCard";
import { Calendar, Flag, Trophy, Users } from "lucide-react";

interface RaceHeaderProps {
  isAdminReport: boolean;
  files: AppState;
  uniqueRaces: string[];
  selectedRace: string;
  setSelectedRace: (val: string) => void;
  tagInfo?: RaceTagInfo | null;
  raceDataObj?: any;
}

export const RaceHeader = ({
  isAdminReport,
  files,
  uniqueRaces,
  selectedRace,
  setSelectedRace,
  tagInfo,
  raceDataObj,
}: RaceHeaderProps) => {
  const fallbackTag = React.useMemo(() => {
    if (!selectedRace) return null;
    const match = files?.carreras?.data?.find((r: any) => isSameRace(getVal(r, "Carrera"), selectedRace));
    const cat = match ? getVal(match, "Categoría") : undefined;
    return getRaceTag(selectedRace, cat);
  }, [selectedRace, files?.carreras?.data]);

  const currentTag = tagInfo || fallbackTag;

  const raceDetails = React.useMemo(() => {
    if (!selectedRace) return null;
    const match = files?.carreras?.data?.find((r: any) => isSameRace(getVal(r, "Carrera"), selectedRace));
    const fecha = match ? getVal(match, "Fecha") : "";
    const categoria = match ? (getVal(match, "Categoría") || "Carrera") : "Carrera";
    const teamsCount = raceDataObj?.rankedTeams?.filter(
      (t: any) => t.nombreEquipo !== "No draft" && t.nombreEquipo !== "No draft [99]"
    )?.length || raceDataObj?.rankedTeams?.length || 0;
    const topTeam = raceDataObj?.rankedTeams?.find(
      (t: any) => t.nombreEquipo !== "No draft" && t.nombreEquipo !== "No draft [99]"
    ) || raceDataObj?.rankedTeams?.[0];
    const topScore = topTeam?.totalPoints ?? 0;
    const topTeamName = topTeam?.nombreEquipo ?? "";

    return {
      fecha,
      categoria,
      teamsCount,
      topScore,
      topTeamName,
    };
  }, [selectedRace, files?.carreras?.data, raceDataObj]);

  return (
    <>
      {isAdminReport && (
        <PublishedRacesTracker files={files} uniqueRaces={uniqueRaces} />
      )}

      <div className="max-w-md mb-6">
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-neutral-700">
            Selecciona una carrera
          </label>
          {currentTag && (
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs shadow-2xs ${currentTag.badgeClasses}`}>
              {currentTag.icon && <span>{currentTag.icon}</span>}
              <span>{currentTag.label}</span>
            </span>
          )}
        </div>

        <SearchableRaceSelect
          races={uniqueRaces}
          selectedRace={selectedRace}
          onSelectRace={setSelectedRace}
          files={files}
          placeholder="-- Seleccionar o buscar carrera --"
          showTagInTrigger={false}
        />
      </div>

      {selectedRace && raceDetails && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-8">
          <MetricKpiCard
            layout="row"
            variant="blue"
            icon={Flag}
            title="Categoría Oficial"
            value={raceDetails.categoria}
            badge={typeof currentTag?.label === "string" ? currentTag.label : undefined}
          />
          <MetricKpiCard
            layout="row"
            variant="neutral"
            icon={Calendar}
            title="Fecha Disputada"
            value={raceDetails.fecha || "Temporada 2026"}
            subtitle="Calendario oficial"
          />
          <MetricKpiCard
            layout="row"
            variant="emerald"
            icon={Users}
            title="Equipos Participantes"
            value={raceDetails.teamsCount}
            unit="equipos"
            subtitle="Con ciclistas sumando puntos"
          />
          <MetricKpiCard
            layout="row"
            variant="amber"
            icon={Trophy}
            title="Puntuación Máxima"
            value={raceDetails.topScore}
            unit="pts"
            badge="Top 1"
            subtitle={raceDetails.topTeamName ? `Líder: ${raceDetails.topTeamName}` : undefined}
          />
        </div>
      )}
    </>
  );
};
