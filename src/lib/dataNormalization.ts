import { getVal, parseSafeDateStr, isIgnoredCyclistName } from "./data-processing";
import type {
  CarreraRow,
  CiclistaRow,
  EleccionRow,
  EquipoRow,
  PuntoRow,
  ResultadoRow,
} from "./types";

export interface NormalizedEquipo {
  full: string;
  fullLower: string;
  breve: string;
}

export interface NormalizedCarrera {
  carrera: string;
  categoria: string;
  fecha: string;
  fechaIso: string;
}

export interface NormalizedCiclista {
  ciclista: string;
  pais: string;
  equipo: string;
  equipoLower: string;
  url: string;
  fcId: string;
  foto: string;
}

export interface NormalizedEleccion {
  ciclista: string;
  jugador: string;
  nombreEquipo: string;
  edad: number | null;
  edadRaw: string;
  ronda: string;
  rondaNum: number;
  pais: string;
  pickIndex: number;
}

export interface NormalizedPunto {
  categoria: string;
  tipo: string;
  posicion: string;
  puntos: number;
}

export interface NormalizedResultado {
  fecha: string;
  fechaIso: string;
  carrera: string;
  tipo: string;
  etapa: string;
  posicion: string;
  posicionNum: number | null;
  nacido: string;
  nacidoNum: number | null;
  ciclista: string;
  equipo: string;
  pais: string;
}

export interface NormalizedSeasonDataset {
  equipos: NormalizedEquipo[];
  carreras: NormalizedCarrera[];
  ciclistas: NormalizedCiclista[];
  elecciones: NormalizedEleccion[];
  puntos: NormalizedPunto[];
  resultados: NormalizedResultado[];
}

/**
 * Strips invisible Unicode control characters, non-breaking spaces, and collapses whitespace.
 */
export function cleanString(val: unknown): string {
  if (val === undefined || val === null) return "";
  return String(val)
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parses Spanish/international numeric strings (e.g. "12,5", "1.200", 45) safely.
 */
export function parseNumericValue(val: unknown): number | null {
  if (typeof val === "number") {
    return Number.isFinite(val) ? val : null;
  }
  const raw = cleanString(val);
  if (!raw) return null;

  // Handle Spanish thousands/decimal formatting (e.g. "1.250,5" or "12,5")
  let normalized = raw;
  if (normalized.includes(",") && normalized.includes(".")) {
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else if (normalized.includes(",")) {
    normalized = normalized.replace(",", ".");
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Extracts FirstCycling rider numeric ID and headshot URL from a profile URL.
 */
export function extractFirstCyclingId(url: string): { fcId: string; foto: string } {
  const clean = cleanString(url);
  if (!clean || !clean.includes("firstcycling.com")) {
    return { fcId: "", foto: "" };
  }
  const match = clean.match(/rider\.php\?r=(\d+)/);
  if (!match) return { fcId: "", foto: "" };
  const fcId = match[1];
  return {
    fcId,
    foto: `https://firstcycling.com/img/riders/${fcId}.jpg`,
  };
}

export function normalizeEquipoRow(row: EquipoRow): NormalizedEquipo | null {
  const full = cleanString(getVal(row, "EQUIPO COMPLETO"));
  const breve = cleanString(getVal(row, "EQUIPO BREVE"));
  if (!full || !breve) return null;
  return {
    full,
    fullLower: full.toLowerCase(),
    breve,
  };
}

export function normalizeCarreraRow(row: CarreraRow): NormalizedCarrera | null {
  const carrera = cleanString(getVal(row, "Carrera") || getVal(row, "Prueba"));
  if (!carrera) return null;
  const categoria = cleanString(getVal(row, "Categoría") || getVal(row, "Categoria"));
  const fecha = cleanString(getVal(row, "Fecha"));
  return {
    carrera,
    categoria,
    fecha,
    fechaIso: fecha ? parseSafeDateStr(fecha) : "",
  };
}

export function normalizeCiclistaRow(row: CiclistaRow): NormalizedCiclista | null {
  const ciclista = cleanString(getVal(row, "Ciclista"));
  if (!ciclista || isIgnoredCyclistName(ciclista)) return null;
  const pais = cleanString(getVal(row, "Pais") || getVal(row, "País"));
  const equipo = cleanString(getVal(row, "Equipo"));
  const url = cleanString(getVal(row, "URL") || getVal(row, "Link"));
  const { fcId, foto } = extractFirstCyclingId(url);

  return {
    ciclista,
    pais,
    equipo,
    equipoLower: equipo.toLowerCase(),
    url,
    fcId,
    foto,
  };
}

export function normalizeEleccionRow(
  row: EleccionRow,
  index: number,
  numPlayers = 0
): NormalizedEleccion | null {
  const ciclista = cleanString(getVal(row, "Ciclista"));
  const jugador = cleanString(
    getVal(row, "Nombre_TG") || getVal(row, "Jugador") || getVal(row, "Manager")
  );
  if (!ciclista || isIgnoredCyclistName(ciclista) || !jugador) return null;

  const nombreEquipo = cleanString(getVal(row, "Nombre_Equipo") || getVal(row, "Equipo"));
  const edadRaw = cleanString(getVal(row, "Edad"));
  const edad = parseNumericValue(edadRaw);
  const pais = cleanString(getVal(row, "País") || getVal(row, "Pais"));

  let ronda = cleanString(getVal(row, "Ronda"));
  if (!ronda && numPlayers > 0) {
    ronda = String(Math.floor(index / numPlayers) + 1).padStart(2, "0");
  } else if (ronda && /^\d+$/.test(ronda)) {
    ronda = ronda.padStart(2, "0");
  }
  const rondaNum = parseInt(ronda.replace(/[^0-9]/g, ""), 10) || 0;

  return {
    ciclista,
    jugador,
    nombreEquipo: nombreEquipo || jugador,
    edad: edad !== null ? Math.trunc(edad) : null,
    edadRaw,
    ronda,
    rondaNum,
    pais,
    pickIndex: index + 1,
  };
}

export function normalizePuntoRow(row: PuntoRow): NormalizedPunto | null {
  const categoria = cleanString(getVal(row, "Categoría") || getVal(row, "Categoria"));
  const tipo = cleanString(getVal(row, "Tipo"));
  const posicion = cleanString(getVal(row, "Posición") || getVal(row, "Pos"));
  const puntos = parseNumericValue(getVal(row, "Puntos"));
  if (!categoria || !tipo || !posicion || puntos === null) return null;

  return {
    categoria,
    tipo,
    posicion,
    puntos,
  };
}

export function normalizeResultadoRow(row: ResultadoRow): NormalizedResultado | null {
  const ciclista = cleanString(getVal(row, "Ciclista"));
  const carrera = cleanString(getVal(row, "Carrera"));
  if (!ciclista || isIgnoredCyclistName(ciclista) || !carrera) return null;

  const fecha = cleanString(getVal(row, "Fecha"));
  const tipo = cleanString(getVal(row, "Tipo"));
  const etapa = cleanString(getVal(row, "Etapa"));
  const posicion = cleanString(getVal(row, "Posición") || getVal(row, "Pos"));
  const posicionNum = /^\d+$/.test(posicion) ? parseInt(posicion, 10) : null;
  const nacido = cleanString(getVal(row, "Nacido"));
  const nacidoNum = /^\d{4}$/.test(nacido) ? parseInt(nacido, 10) : null;
  const equipo = cleanString(getVal(row, "Equipo"));
  const pais = cleanString(getVal(row, "País") || getVal(row, "Pais"));

  return {
    fecha,
    fechaIso: fecha ? parseSafeDateStr(fecha) : "",
    carrera,
    tipo,
    etapa,
    posicion,
    posicionNum,
    nacido,
    nacidoNum,
    ciclista,
    equipo,
    pais,
  };
}

/**
 * Normalizes a complete season's raw CSV/JSON tables into strongly typed canonical records.
 */
export function normalizeSeasonDataset(raw: {
  equipos?: EquipoRow[] | null;
  carreras?: CarreraRow[] | null;
  ciclistas?: CiclistaRow[] | null;
  elecciones?: EleccionRow[] | null;
  puntos?: PuntoRow[] | null;
  resultados?: ResultadoRow[] | null;
}): NormalizedSeasonDataset {
  const rawElecciones = Array.isArray(raw.elecciones) ? raw.elecciones : [];
  const uniquePlayers = new Set<string>();
  for (const row of rawElecciones) {
    const jugador = cleanString(
      getVal(row, "Nombre_TG") || getVal(row, "Jugador") || getVal(row, "Manager")
    );
    if (jugador) uniquePlayers.add(jugador);
  }
  const numPlayers = uniquePlayers.size;

  const equipos: NormalizedEquipo[] = [];
  for (const row of raw.equipos ?? []) {
    const norm = normalizeEquipoRow(row);
    if (norm) equipos.push(norm);
  }

  const carreras: NormalizedCarrera[] = [];
  for (const row of raw.carreras ?? []) {
    const norm = normalizeCarreraRow(row);
    if (norm) carreras.push(norm);
  }

  const ciclistas: NormalizedCiclista[] = [];
  for (const row of raw.ciclistas ?? []) {
    const norm = normalizeCiclistaRow(row);
    if (norm) ciclistas.push(norm);
  }

  const elecciones: NormalizedEleccion[] = [];
  rawElecciones.forEach((row, idx) => {
    const norm = normalizeEleccionRow(row, idx, numPlayers);
    if (norm) elecciones.push(norm);
  });

  const puntos: NormalizedPunto[] = [];
  for (const row of raw.puntos ?? []) {
    const norm = normalizePuntoRow(row);
    if (norm) puntos.push(norm);
  }

  const resultados: NormalizedResultado[] = [];
  for (const row of raw.resultados ?? []) {
    const norm = normalizeResultadoRow(row);
    if (norm) resultados.push(norm);
  }

  return {
    equipos,
    carreras,
    ciclistas,
    elecciones,
    puntos,
    resultados,
  };
}
