import { useState } from "react";
import { useUrlState } from "../../../../hooks/useUrlState";

export type StartlistSortColumn =
  | "jugador"
  | "dorsal"
  | "ciclista"
  | "pais"
  | "equipo"
  | "ronda"
  | "dias"
  | "debut"
  | "puntos"
  | "victorias";

export function useStartlistState() {
  const [publicStartlistRace, setPublicStartlistRace] = useUrlState<string>("race", "");
  const [startlistViewMode, setStartlistViewMode] = useUrlState<"startlist" | "predictor">(
    "view",
    "startlist"
  );

  const [startlistSortCol, setStartlistSortCol] = useUrlState<StartlistSortColumn>(
    "sort_col",
    "jugador"
  );
  const [startlistSortDir, setStartlistSortDir] = useUrlState<"asc" | "desc">(
    "sort_dir",
    "asc"
  );
  const [startlistFilterTeam, setStartlistFilterTeam] = useUrlState<
    string[] | string
  >("team", []);
  const [startlistFilterRondas, setStartlistFilterRondas] = useUrlState<
    string[] | string
  >("rondas", []);
  const [startlistFilterDiasMin, setStartlistFilterDiasMin] = useUrlState<
    number | ""
  >("dias_min", "");
  const [startlistFilterDiasMax, setStartlistFilterDiasMax] = useUrlState<
    number | ""
  >("dias_max", "");
  const [startlistFilterDebut, setStartlistFilterDebut] = useUrlState<string>(
    "debut",
    "Todos"
  );
  const [startlistFilterPuntosMin, setStartlistFilterPuntosMin] = useUrlState<
    number | ""
  >("puntos_min", "");
  const [startlistFilterPuntosMax, setStartlistFilterPuntosMax] = useUrlState<
    number | ""
  >("puntos_max", "");

  const [isStartlistTableExpanded, setIsStartlistTableExpanded] = useState(false);
  const [isStartlistTeamsTableExpanded, setIsStartlistTeamsTableExpanded] = useState(false);
  const [isPointsExpanded, setIsPointsExpanded] = useState(false);

  return {
    publicStartlistRace, setPublicStartlistRace,
    startlistSortCol, setStartlistSortCol,
    startlistSortDir, setStartlistSortDir,
    startlistFilterTeam, setStartlistFilterTeam,
    startlistFilterRondas, setStartlistFilterRondas,
    startlistFilterDiasMin, setStartlistFilterDiasMin,
    startlistFilterDiasMax, setStartlistFilterDiasMax,
    startlistFilterDebut, setStartlistFilterDebut,
    startlistFilterPuntosMin, setStartlistFilterPuntosMin,
    startlistFilterPuntosMax, setStartlistFilterPuntosMax,
    isStartlistTableExpanded, setIsStartlistTableExpanded,
    isStartlistTeamsTableExpanded, setIsStartlistTeamsTableExpanded,
    isPointsExpanded, setIsPointsExpanded
  };
}
