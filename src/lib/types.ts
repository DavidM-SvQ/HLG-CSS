export type StrictDataRow = Record<string, unknown>;
export type DataRow = Record<string, any>;
export type ParsedData<TRow extends DataRow = DataRow> = TRow[];

export interface CarreraRow extends DataRow {
  Carrera?: string;
  Prueba?: string;
  Categoría?: string;
  Categoria?: string;
  Fecha?: string;
}

export interface CiclistaRow extends DataRow {
  Ciclista?: string;
  Pais?: string;
  País?: string;
  Equipo?: string;
  URL?: string;
  Link?: string;
}

export interface EleccionRow extends DataRow {
  Ciclista?: string;
  Nombre_TG?: string;
  Jugador?: string;
  Manager?: string;
  Nombre_Equipo?: string;
  Equipo?: string;
  Edad?: string | number;
  Ronda?: string | number;
  País?: string;
  Pais?: string;
}

export interface EquipoRow extends DataRow {
  "EQUIPO COMPLETO"?: string;
  "EQUIPO BREVE"?: string;
}

export interface PuntoRow extends DataRow {
  Categoría?: string;
  Tipo?: string;
  Posición?: string | number;
  Puntos?: string | number;
}

export interface ResultadoRow extends DataRow {
  Fecha?: string;
  Carrera?: string;
  Tipo?: string;
  Etapa?: string;
  Posición?: string | number;
  Pos?: string | number;
  Nacido?: string | number;
  Ciclista?: string;
  Equipo?: string;
  País?: string;
}

export interface StartlistCyclistEntry {
  nombre: string;
  dorsal?: string;
}

export interface StartlistPlayerGroup {
  jugador: string;
  ciclistas: Array<string | StartlistCyclistEntry>;
}

export interface StartlistEntry extends DataRow {
  carrera?: string;
  resultados?: StartlistPlayerGroup[];
  rawText?: string;
  updatedAt?: string;
}

export interface ConfigItemRow extends DataRow {
  key?: string;
  value?: unknown;
}

export interface User {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    avatar_url?: string;
  };
}

export interface FileState<TRow extends DataRow = DataRow> {
  file: File | null;
  data: ParsedData<TRow> | null;
  error: string | null;
  loading?: boolean;
  updatedAt?: string;
}

export interface SeasonOption {
  id: string;
  label: string;
  visible: boolean;
}

export interface HallOfFamePodiumEntry {
  position: 1 | 2 | 3;
  manager: string;
  teamName: string;
  points: number;
  wins?: number;
}

export interface HallOfFameAward {
  id: string;
  title: string;
  winner: string;
  subtitle?: string;
  icon: string;
  category?: "major" | "special" | "fun";
}

export interface HallOfFameSeason {
  id: string;
  season: string;
  title: string;
  summary?: string;
  totalRaces?: number;
  podium: HallOfFamePodiumEntry[];
  mvpCyclist?: {
    name: string;
    points: number;
    manager?: string;
  };
  bestDraftPick?: {
    name: string;
    round: string;
    points: number;
    manager?: string;
  };
  awards: HallOfFameAward[];
  archivedAt?: string;
}

export interface HallOfFameData {
  seasons: HallOfFameSeason[];
  updatedAt?: string;
}

export interface AppState {
  carreras: FileState<CarreraRow>;
  ciclistas: FileState<CiclistaRow>;
  elecciones: FileState<EleccionRow>;
  equipos: FileState<EquipoRow>;
  puntos: FileState<PuntoRow>;
  resultados: FileState<ResultadoRow>;
  startlist: FileState<StartlistEntry>;
  configuracion: FileState<ConfigItemRow>;
}

export interface PlayerScoreDetail {
  ciclista: string;
  ronda?: string;
  carrera: string;
  tipoResultado?: string;
  etapa?: string;
  posicion?: string | number;
  puntosObtenidos: number;
  fecha?: string;
}

export interface PlayerScore {
  pos?: number;
  jugador: string;
  nombreEquipo: string;
  orden?: string;
  puntos: number;
  detalles: PlayerScoreDetail[];
}

export interface UnassignedPointLogEntry {
  ciclista: string;
  carrera: string;
  tipoResultado: string;
  posicion: string;
  reason: string;
  timestamp?: number;
  originalIndex?: number;
}

export interface AssignedPointLogEntry {
  ciclista: string;
  carrera: string;
  tipoResultado: string;
  posicion: string;
  puntos: number;
  etapa?: string;
  fecha?: string;
  timestamp?: number;
  originalIndex?: number;
  nombreEquipo?: string | null;
  orden?: string | null;
  ronda?: string | null;
}

export interface DebugRowSummary {
  info?: string;
  originalIndex?: number;
  rawKeys?: string;
  carrera?: unknown;
  ciclista?: unknown;
}

export interface CyclistMetadata {
  edad: string;
  nacido: string;
  pais: string;
  paisLetras: string;
  equipoBreve: string;
  ronda: string;
  eleccion: number;
  carrerasDisputadas: number;
  diasCompeticion: number;
  victorias: number;
  puntosTotales?: number;
  puntosPorCarrera?: Record<string, number>;
  fcId?: string;
  foto?: string;
}

export interface TopTeamStat {
  jugador: string;
  nombreEquipo: string;
  orden?: string;
  puntos: number;
  originalPos: number;
  wins: number;
  partialWins: number;
  ppc: number;
  ppd: number;
  numCarreras: number;
  totalDays: number;
}

export interface TopDraftStat {
  ciclista: string;
  puntos: number;
  jugador: string;
  nombreEquipo: string;
  orden: string;
  ronda: string;
  posRonda?: number;
  pais: string;
  victorias: number;
  carreras: Set<string>;
  dias: number;
  numCarreras: number;
  ppc: number;
  ppd: number;
  originalIndex: number;
}

export interface StartlistTeamRow {
  ciclista_nombre: string;
  equipo_uci: string;
  team: string;
}
