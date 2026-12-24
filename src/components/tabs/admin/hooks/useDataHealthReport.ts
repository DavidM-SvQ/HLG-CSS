import { useMemo } from "react";
import {
  AppState,
  AssignedPointLogEntry,
  UnassignedPointLogEntry,
} from "../../../../lib/types";
import { getVal, normalizeStr, parseDate } from "../../../../lib/data-processing";
import { isSameRace, normalizeRaceName } from "../../../../lib/cyclingDomain";

export interface UnassignedReasonGroup {
  reason: string;
  count: number;
  sampleRows: UnassignedPointLogEntry[];
}

export interface PendingStartlistItem {
  carrera: string;
  ridersCount: number;
  teamsCount: number;
  calendarDate: string;
  isPastDue: boolean;
  updatedAt?: string;
}

export interface NormalizationWarningItem {
  source: "startlist" | "resultados" | "elecciones";
  entityType: "ciclista" | "carrera";
  rawName: string;
  issue: string;
  suggestion?: string;
  occurrences: number;
}

export interface DataHealthReport {
  healthScore: number; // 0 to 100
  totalResultRows: number;
  assignedRowsCount: number;
  unassignedRowsCount: number;
  unassignedRatePct: number;
  unassignedByReason: UnassignedReasonGroup[];
  unassignedSample: UnassignedPointLogEntry[];
  totalStartlistsCount: number;
  startlistsWithoutResults: PendingStartlistItem[];
  startlistsPastDueCount: number;
  normalizationWarnings: NormalizationWarningItem[];
  cyclistVariantDuplicatesCount: number;
  unmatchedRacesCount: number;
  unmatchedCyclistsCount: number;
}

function tokenKey(name: string): string {
  return normalizeStr(name)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .sort()
    .join(" ");
}

export function useDataHealthReport(
  files: AppState,
  assignedPointsLog: AssignedPointLogEntry[] = [],
  unassignedPointsLog: UnassignedPointLogEntry[] = [],
  uniqueRaces: string[] = []
): DataHealthReport {
  return useMemo(() => {
    const carrerasRows = Array.isArray(files?.carreras?.data) ? files.carreras.data : [];
    const ciclistasRows = Array.isArray(files?.ciclistas?.data) ? files.ciclistas.data : [];
    const eleccionesRows = Array.isArray(files?.elecciones?.data) ? files.elecciones.data : [];
    const resultadosRows = Array.isArray(files?.resultados?.data) ? files.resultados.data : [];
    const startlistsRows = Array.isArray(files?.startlist?.data) ? files.startlist.data : [];

    // 1. % de filas sin asignar
    const totalResultRows = resultadosRows.length;
    const assignedRowsCount = assignedPointsLog?.length || 0;
    const unassignedRowsCount = unassignedPointsLog?.length || 0;
    const evaluatedRows = assignedRowsCount + unassignedRowsCount;
    const unassignedRatePct =
      evaluatedRows > 0 ? (unassignedRowsCount / evaluatedRows) * 100 : 0;

    const reasonMap = new Map<string, UnassignedPointLogEntry[]>();
    (unassignedPointsLog || []).forEach((item) => {
      const key = item.reason || "Motivo sin especificar";
      const list = reasonMap.get(key) || [];
      list.push(item);
      reasonMap.set(key, list);
    });

    const unassignedByReason: UnassignedReasonGroup[] = Array.from(reasonMap.entries())
      .map(([reason, list]) => ({
        reason,
        count: list.length,
        sampleRows: list.slice(0, 5),
      }))
      .sort((a, b) => b.count - a.count);

    // 2. Carreras en startlist sin clasificación final
    const completedRaceNames = new Set<string>(uniqueRaces || []);
    const completedRaceNorms = new Set<string>();
    (uniqueRaces || []).forEach((r) => completedRaceNorms.add(normalizeRaceName(r)));
    resultadosRows.forEach((row) => {
      const r = String(getVal(row, "Carrera") || "").trim();
      if (r) {
        completedRaceNames.add(r);
        completedRaceNorms.add(normalizeRaceName(r));
      }
    });

    const calendarRaceList: Array<{ name: string; norm: string; dateStr: string; dateTs: number }> = [];
    carrerasRows.forEach((row) => {
      const name = String(getVal(row, "Carrera") || getVal(row, "Prueba") || "").trim();
      if (!name) return;
      const dateStr = String(getVal(row, "Fecha") || "").trim();
      calendarRaceList.push({
        name,
        norm: normalizeRaceName(name),
        dateStr,
        dateTs: parseDate(dateStr),
      });
    });

    const findCalendarRace = (raceName: string) => {
      const norm = normalizeRaceName(raceName);
      return (
        calendarRaceList.find((c) => c.norm === norm) ||
        calendarRaceList.find((c) => isSameRace(c.name, raceName)) ||
        null
      );
    };

    const hasRaceResults = (raceName: string) => {
      const norm = normalizeRaceName(raceName);
      if (completedRaceNorms.has(norm)) return true;
      for (const completed of completedRaceNames) {
        if (isSameRace(completed, raceName)) return true;
      }
      return false;
    };

    const nowStart = new Date();
    nowStart.setHours(0, 0, 0, 0);
    const todayTs = nowStart.getTime();

    const startlistsWithoutResults: PendingStartlistItem[] = [];
    let startlistsPastDueCount = 0;

    startlistsRows.forEach((entry) => {
      const raceName = String(entry?.carrera || "").trim();
      if (!raceName) return;
      if (hasRaceResults(raceName)) return;

      const grupos = Array.isArray(entry?.resultados) ? entry.resultados : [];
      const uniqueRiders = new Set<string>();
      grupos.forEach((g) => {
        (g.ciclistas || []).forEach((c) => {
          const n = typeof c === "string" ? c : c?.nombre;
          if (n && n.trim()) uniqueRiders.add(normalizeStr(n));
        });
      });

      const cal = findCalendarRace(raceName);
      const isPastDue = Boolean(cal && cal.dateTs > 0 && cal.dateTs < todayTs);
      if (isPastDue) startlistsPastDueCount++;

      startlistsWithoutResults.push({
        carrera: raceName,
        ridersCount: uniqueRiders.size,
        teamsCount: grupos.length,
        calendarDate: cal?.dateStr || "",
        isPastDue,
        updatedAt: entry?.updatedAt,
      });
    });

    startlistsWithoutResults.sort((a, b) => {
      if (a.isPastDue !== b.isPastDue) return a.isPastDue ? -1 : 1;
      return a.carrera.localeCompare(b.carrera);
    });

    // 3. Avisos de nombres no normalizados (Ciclistas & Carreras)
    const masterCyclistsExact = new Set<string>();
    const masterCyclistsByNorm = new Map<string, string>();
    const masterCyclistsByTokens = new Map<string, string>();

    const registerMasterCyclist = (rawName: string) => {
      const clean = rawName.trim();
      if (!clean) return;
      masterCyclistsExact.add(clean);
      const n = normalizeStr(clean);
      if (n && !masterCyclistsByNorm.has(n)) masterCyclistsByNorm.set(n, clean);
      const tk = tokenKey(clean);
      if (tk && !masterCyclistsByTokens.has(tk)) masterCyclistsByTokens.set(tk, clean);
    };

    ciclistasRows.forEach((row) => {
      const name = String(getVal(row, "Ciclista") || "").trim();
      if (name) registerMasterCyclist(name);
    });
    eleccionesRows.forEach((row) => {
      const name = String(getVal(row, "Ciclista") || "").trim();
      if (name) registerMasterCyclist(name);
    });

    const warningsMap = new Map<string, NormalizationWarningItem>();
    const pushWarning = (item: NormalizationWarningItem) => {
      const key = `${item.source}__${item.entityType}__${item.rawName.toLowerCase()}__${item.issue}`;
      const existing = warningsMap.get(key);
      if (existing) {
        existing.occurrences += item.occurrences;
      } else {
        warningsMap.set(key, { ...item });
      }
    };

    // 3A. Detect inconsistent spelling variants across resultados for the same normalized cyclist
    const resultSpellingsByNorm = new Map<string, Map<string, number>>();
    const unmatchedResultRaces = new Map<string, number>();

    resultadosRows.forEach((row) => {
      const cName = String(getVal(row, "Ciclista") || "").trim();
      const rName = String(getVal(row, "Carrera") || "").trim();

      if (cName) {
        const cNorm = normalizeStr(cName);
        let variants = resultSpellingsByNorm.get(cNorm);
        if (!variants) {
          variants = new Map();
          resultSpellingsByNorm.set(cNorm, variants);
        }
        variants.set(cName, (variants.get(cName) || 0) + 1);

        // Check if cyclist exists in master only via flipped word order or different casing/accents
        if (!masterCyclistsExact.has(cName) && masterCyclistsExact.size > 0) {
          const normMatch = masterCyclistsByNorm.get(cNorm);
          if (normMatch && normMatch !== cName) {
            pushWarning({
              source: "resultados",
              entityType: "ciclista",
              rawName: cName,
              issue: "Diferencia de acentos o mayúsculas respecto al maestro",
              suggestion: normMatch,
              occurrences: 1,
            });
          } else if (!normMatch) {
            const tkMatch = masterCyclistsByTokens.get(tokenKey(cName));
            if (tkMatch && tkMatch !== cName) {
              pushWarning({
                source: "resultados",
                entityType: "ciclista",
                rawName: cName,
                issue: "Orden de nombre/apellidos invertido respecto al maestro",
                suggestion: tkMatch,
                occurrences: 1,
              });
            }
          }
        }
      }

      if (rName && calendarRaceList.length > 0 && !findCalendarRace(rName)) {
        unmatchedResultRaces.set(rName, (unmatchedResultRaces.get(rName) || 0) + 1);
      }
    });

    let cyclistVariantDuplicatesCount = 0;
    resultSpellingsByNorm.forEach((variants) => {
      if (variants.size > 1) {
        cyclistVariantDuplicatesCount++;
        const sorted = Array.from(variants.entries()).sort((a, b) => b[1] - a[1]);
        const canonical = sorted[0][0];
        sorted.slice(1).forEach(([variant, count]) => {
          pushWarning({
            source: "resultados",
            entityType: "ciclista",
            rawName: variant,
            issue: "Mismo ciclista escrito con varias grafías en Resultados",
            suggestion: canonical,
            occurrences: count,
          });
        });
      }
    });

    unmatchedResultRaces.forEach((count, rName) => {
      pushWarning({
        source: "resultados",
        entityType: "carrera",
        rawName: rName,
        issue: "Carrera en Resultados no encontrada en la hoja Carreras",
        occurrences: count,
      });
    });

    // 3B. Check startlists for unmatched race names and unmatched cyclist names
    startlistsRows.forEach((entry) => {
      const rName = String(entry?.carrera || "").trim();
      if (rName && calendarRaceList.length > 0 && !findCalendarRace(rName)) {
        pushWarning({
          source: "startlist",
          entityType: "carrera",
          rawName: rName,
          issue: "Carrera en Startlist no coincide con la hoja Carreras",
          occurrences: 1,
        });
      }

      const grupos = Array.isArray(entry?.resultados) ? entry.resultados : [];
      grupos.forEach((g) => {
        (g.ciclistas || []).forEach((item) => {
          const rawName = (typeof item === "string" ? item : item?.nombre || "").trim();
          if (!rawName || masterCyclistsExact.size === 0) return;
          if (masterCyclistsExact.has(rawName)) return;

          const cNorm = normalizeStr(rawName);
          const normMatch = masterCyclistsByNorm.get(cNorm);
          if (normMatch && normMatch !== rawName) {
            pushWarning({
              source: "startlist",
              entityType: "ciclista",
              rawName,
              issue: "Diferencia de acentos/mayúsculas en Startlist",
              suggestion: normMatch,
              occurrences: 1,
            });
          } else if (!normMatch) {
            const tkMatch = masterCyclistsByTokens.get(tokenKey(rawName));
            pushWarning({
              source: "startlist",
              entityType: "ciclista",
              rawName,
              issue: tkMatch
                ? "Orden de nombre/apellidos invertido en Startlist"
                : "Ciclista en Startlist no encontrado en Ciclistas/Elecciones",
              suggestion: tkMatch,
              occurrences: 1,
            });
          }
        });
      });
    });

    const normalizationWarnings = Array.from(warningsMap.values()).sort(
      (a, b) => b.occurrences - a.occurrences || a.rawName.localeCompare(b.rawName)
    );

    const unmatchedRacesCount = normalizationWarnings.filter(
      (w) => w.entityType === "carrera"
    ).length;
    const unmatchedCyclistsCount = normalizationWarnings.filter(
      (w) => w.entityType === "ciclista"
    ).length;

    // Overall Data Health Score (0-100):
    // Starts at 100, deducts points for unassigned rate, past-due startlists without results, and normalization warnings
    const unassignedPenalty = Math.min(45, unassignedRatePct * 2.5);
    const pastDuePenalty = Math.min(25, startlistsPastDueCount * 6);
    const normPenalty = Math.min(30, unmatchedRacesCount * 5 + Math.min(15, unmatchedCyclistsCount * 1.5));
    const healthScore = Math.max(
      0,
      Math.round(100 - unassignedPenalty - pastDuePenalty - normPenalty)
    );

    return {
      healthScore,
      totalResultRows,
      assignedRowsCount,
      unassignedRowsCount,
      unassignedRatePct,
      unassignedByReason,
      unassignedSample: (unassignedPointsLog || []).slice(0, 40),
      totalStartlistsCount: startlistsRows.length,
      startlistsWithoutResults,
      startlistsPastDueCount,
      normalizationWarnings,
      cyclistVariantDuplicatesCount,
      unmatchedRacesCount,
      unmatchedCyclistsCount,
    };
  }, [files, assignedPointsLog, unassignedPointsLog, uniqueRaces]);
}
