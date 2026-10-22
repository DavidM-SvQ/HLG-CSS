/**
 * Centralized formatting helpers for teams, cyclists, numbers, and positions.
 */

/**
 * Extracts and formats a 2-digit draft order string (e.g. "3" -> "03", "#03" -> "03").
 * If not found in `orden`, attempts to parse from `[#03]` embedded in team name.
 */
export function parseTeamOrder(nombreEquipo?: string, orden?: string | number | null): string {
  if (orden !== undefined && orden !== null && String(orden).trim() !== "") {
    const cleanOrd = String(orden).replace(/^#/, "").trim();
    if (cleanOrd) {
      return cleanOrd.length === 1 ? `0${cleanOrd}` : cleanOrd;
    }
  }

  if (nombreEquipo) {
    const match = nombreEquipo.match(/\[#(\d+)\]/);
    if (match && match[1]) {
      return match[1].length === 1 ? `0${match[1]}` : match[1];
    }
  }

  return "";
}

/**
 * Removes any trailing or embedded `[#\d+]` badge from the team name.
 */
export function cleanTeamName(nombreEquipo?: string): string {
  if (!nombreEquipo) return "";
  return nombreEquipo.replace(/\s*\[#\d+\]\s*/g, " ").trim();
}

export interface FormattedTeamResult {
  cleanName: string;
  order: string;
  fullName: string;
}

/**
 * Returns structured team formatting details: clean name, 2-digit order, and full single-line string.
 * e.g. "Celita Lider Trek [#03]"
 */
export function getTeamOrderFormatted(nombreEquipo?: string, orden?: string | number | null): FormattedTeamResult {
  const clean = cleanTeamName(nombreEquipo);
  const order = parseTeamOrder(nombreEquipo, orden);
  const fullName = order ? `${clean} [#${order}]` : clean;
  return { cleanName: clean, order, fullName };
}

/**
 * Returns the standardized single-line team display name: "Nombre Equipo [#Orden]".
 * Example: "Celita Lider Trek [#03]"
 */
export function formatTeamWithOrder(nombreEquipo?: string, orden?: string | number | null): string {
  return getTeamOrderFormatted(nombreEquipo, orden).fullName;
}

/**
 * Formats points with thousands separators and optional "pts" suffix.
 */
export function formatPoints(points?: number | null, withSuffix: boolean = false): string {
  const num = typeof points === "number" && !isNaN(points) ? points : 0;
  const formatted = num.toLocaleString("es-ES");
  return withSuffix ? `${formatted} pts` : formatted;
}

/**
 * Formats delta changes (+5, -3, 0).
 */
export function formatDelta(delta?: number | null): string {
  if (delta === undefined || delta === null || delta === 0) return "0";
  return delta > 0 ? `+${delta}` : `${delta}`;
}

/**
 * Formats positions with ordinal indicator (1º, 2º).
 */
export function formatOrdinalPosition(pos?: number | string | null): string {
  if (pos === undefined || pos === null || pos === "") return "-";
  const num = typeof pos === "number" ? pos : parseInt(String(pos), 10);
  return isNaN(num) ? String(pos) : `${num}º`;
}
