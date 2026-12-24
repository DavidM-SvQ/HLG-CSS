import { useMemo } from "react";
import { AppState, CyclistMetadata, PlayerScore } from "../../../../lib/types";
import { getVal, isIgnoredCyclistName, normalizeRaceName } from "../../../../lib/data-processing";
import { useComputedStore } from "../../../../lib/stores/useComputedStore";
import {
  CyclistComparisonInfo,
  CyclistMonthlyData,
  CyclistCategoryData,
  CyclistRaceBreakdownItem,
  CyclistDuelosStats,
  CyclistRadarMetric,
  getMonthIndexFromDateStr,
  normalizeCategoryName,
  getCategoryOrderRank,
  monthsShortNames,
  monthsFullNames,
} from "./types";

export interface UseCyclistComparacionesDataProps {
  files: AppState;
  cyclistMetadata?: Record<string, CyclistMetadata>;
  playerByCyclist?: Record<string, string>;
  playerTeamMap?: Record<string, string>;
  cyclistRoundMap?: Record<string, string>;
  leaderboard?: PlayerScore[];
  compCyclistA: string;
  compCyclistB: string;
}

export function useCyclistComparacionesData({
  files,
  cyclistMetadata = {},
  playerByCyclist = {},
  playerTeamMap = {},
  cyclistRoundMap = {},
  compCyclistA,
  compCyclistB,
}: UseCyclistComparacionesDataProps) {
  // Pre-calculate race category map
  const raceToCatMap = useMemo(() => {
    const map: Record<string, string> = {};
    const processRow = (r: any) => {
      const c = getVal(r, "Carrera")?.toString().trim();
      const cat = getVal(r, "Categoría")?.toString().trim();
      if (c && cat) {
        const norm = normalizeCategoryName(cat);
        map[c] = norm;
        map[c.toLowerCase()] = norm;
      }
    };
    files?.carreras?.data?.forEach(processRow);
    files?.puntos?.data?.forEach(processRow);
    return map;
  }, [files?.carreras?.data, files?.puntos?.data]);

  const assignedPointsLog = useComputedStore((s) => s.assignedPointsLog);

  // Map original row index to officially assigned points
  const pointsByRowIndex = useMemo(() => {
    const map = new Map<number, number>();
    if (Array.isArray(assignedPointsLog)) {
      assignedPointsLog.forEach((item) => {
        if (item.originalIndex !== undefined && item.puntos !== undefined) {
          map.set(item.originalIndex, item.puntos);
        }
      });
    }
    return map;
  }, [assignedPointsLog]);

  // Points lookup key with both raw and normalized category aliases
  const pointsLookup = useMemo(() => {
    const map: Record<string, number> = {};
    files?.puntos?.data?.forEach((row: any) => {
      const cat = getVal(row, "Categoría")?.toString().trim();
      const tip = getVal(row, "Tipo")?.toString().trim();
      const pos = getVal(row, "Posición")?.toString().trim();
      const pt = getVal(row, "Puntos");
      if (cat && tip && pos && pt !== undefined) {
        const numPt = Number(pt);
        map[`${cat}_${tip}_${pos}`] = numPt;
        map[`${normalizeCategoryName(cat)}_${tip}_${pos}`] = numPt;
      }
    });
    return map;
  }, [files?.puntos?.data]);

  // Compute all scores per cyclist across files.resultados
  const cyclistResultsMap = useMemo(() => {
    const map: Record<
      string,
      {
        carrera: string;
        categoria: string;
        fecha: string;
        tipo: string;
        etapa: string;
        posicion: string;
        puntos: number;
      }[]
    > = {};

    files?.resultados?.data?.forEach((r: any, idx: number) => {
      const ciclista = getVal(r, "Ciclista")?.toString().trim();
      if (!ciclista || isIgnoredCyclistName(ciclista)) return;

      const carrera = getVal(r, "Carrera")?.toString().trim() || "";
      const rawCat = getVal(r, "Categoría")?.toString().trim() || raceToCatMap[carrera] || "";
      const categoria = normalizeCategoryName(rawCat);
      const fecha = getVal(r, "Fecha")?.toString().trim() || "";
      const tipo = getVal(r, "Tipo")?.toString().trim() || "";
      const etapa = getVal(r, "Etapa")?.toString().trim() || "";
      const posicion = getVal(r, "Posición")?.toString().trim() || getVal(r, "Pos")?.toString().trim() || "";

      let puntos = 0;
      if (pointsByRowIndex.has(idx)) {
        puntos = pointsByRowIndex.get(idx)!;
      } else {
        const pointsKey = `${categoria}_${tipo}_${posicion}`;
        puntos = pointsLookup[pointsKey] || pointsLookup[`${rawCat}_${tipo}_${posicion}`] || 0;
      }

      if (!map[ciclista]) map[ciclista] = [];
      map[ciclista].push({ carrera, categoria, fecha, tipo, etapa, posicion, puntos });
    });

    return map;
  }, [files?.resultados?.data, raceToCatMap, pointsLookup, pointsByRowIndex]);

  // List of all cyclists with statistics, sorted by total points descending
  const availableCyclists = useMemo<CyclistComparisonInfo[]>(() => {
    const namesSet = new Set<string>();

    Object.keys(cyclistMetadata).forEach((c) => {
      if (!isIgnoredCyclistName(c)) namesSet.add(c);
    });
    Object.keys(cyclistResultsMap).forEach((c) => {
      if (!isIgnoredCyclistName(c)) namesSet.add(c);
    });
    files?.ciclistas?.data?.forEach((r: any) => {
      const c = getVal(r, "Ciclista")?.toString().trim() || getVal(r, "Nombre")?.toString().trim();
      if (c && !isIgnoredCyclistName(c)) namesSet.add(c);
    });

    const list = Array.from(namesSet).map((name) => {
      const meta = cyclistMetadata[name];
      const results = cyclistResultsMap[name] || [];
      const computedTotalPts = results.reduce((sum, r) => sum + r.puntos, 0);
      const totalPts = meta?.puntosTotales !== undefined ? meta.puntosTotales : computedTotalPts;

      const jugador = playerByCyclist[name] || "No draft";
      const fantasyTeam = jugador !== "No draft" ? playerTeamMap[jugador] || jugador : "Sin equipo";
      const proTeam = meta?.equipoBreve || "-";
      const flag = meta?.pais || "";
      const victorias = meta?.victorias || results.filter((r) => r.posicion === "1").length;
      const carreras = meta?.carrerasDisputadas || new Set(results.map((r) => r.carrera)).size;
      const dias = meta?.diasCompeticion || results.length;
      const ronda = cyclistRoundMap[name] || "-";

      return {
        name,
        puntos: totalPts,
        victorias,
        carreras,
        dias,
        proTeam,
        fantasyTeam,
        jugador,
        flag,
        ronda,
        nacido: meta?.nacido || "",
        foto: meta?.foto || "",
      };
    });

    return list.sort((a, b) => b.puntos - a.puntos || a.name.localeCompare(b.name));
  }, [cyclistMetadata, cyclistResultsMap, files?.ciclistas?.data, playerByCyclist, playerTeamMap, cyclistRoundMap]);

  // Fallback defaults to top 2 cyclists in the league
  const cyclistA = useMemo(() => {
    if (compCyclistA && availableCyclists.some((c) => c.name === compCyclistA)) {
      return compCyclistA;
    }
    return availableCyclists[0]?.name || "";
  }, [compCyclistA, availableCyclists]);

  const cyclistB = useMemo(() => {
    if (compCyclistB && availableCyclists.some((c) => c.name === compCyclistB) && compCyclistB !== cyclistA) {
      return compCyclistB;
    }
    const defaultB = availableCyclists.find((c) => c.name !== cyclistA)?.name || availableCyclists[1]?.name || "";
    return defaultB;
  }, [compCyclistB, cyclistA, availableCyclists]);

  const infoA = useMemo(() => availableCyclists.find((c) => c.name === cyclistA), [availableCyclists, cyclistA]);
  const infoB = useMemo(() => availableCyclists.find((c) => c.name === cyclistB), [availableCyclists, cyclistB]);

  // Results for Cyclist A and B
  const resultsA = useMemo(() => cyclistResultsMap[cyclistA] || [], [cyclistResultsMap, cyclistA]);
  const resultsB = useMemo(() => cyclistResultsMap[cyclistB] || [], [cyclistResultsMap, cyclistB]);

  // Monthly points breakdown
  const monthlyData = useMemo<CyclistMonthlyData[]>(() => {
    const ptsA_Months = new Array(12).fill(0);
    const ptsB_Months = new Array(12).fill(0);

    resultsA.forEach((r) => {
      const mIdx = getMonthIndexFromDateStr(r.fecha, r.carrera);
      if (mIdx >= 0 && mIdx < 12) {
        ptsA_Months[mIdx] += r.puntos;
      }
    });

    resultsB.forEach((r) => {
      const mIdx = getMonthIndexFromDateStr(r.fecha, r.carrera);
      if (mIdx >= 0 && mIdx < 12) {
        ptsB_Months[mIdx] += r.puntos;
      }
    });

    let maxMonthWithPoints = 0;
    for (let m = 0; m < 12; m++) {
      if (ptsA_Months[m] > 0 || ptsB_Months[m] > 0) {
        maxMonthWithPoints = m;
      }
    }

    const currentMonth = new Date().getMonth();
    const endMonthIdx = Math.min(Math.max(maxMonthWithPoints, Math.min(currentMonth, 9)), 9);

    let cumA = 0;
    let cumB = 0;
    const chartData: CyclistMonthlyData[] = [];

    for (let m = 0; m <= endMonthIdx; m++) {
      cumA += ptsA_Months[m];
      cumB += ptsB_Months[m];

      chartData.push({
        monthIndex: m,
        month: monthsShortNames[m],
        monthFull: monthsFullNames[m],
        ptsA: ptsA_Months[m],
        ptsB: ptsB_Months[m],
        diffMonth: ptsA_Months[m] - ptsB_Months[m],
        cumA,
        cumB,
        diffCum: cumA - cumB,
        winner: ptsA_Months[m] > ptsB_Months[m] ? "A" : ptsB_Months[m] > ptsA_Months[m] ? "B" : "TIE",
      });
    }

    return chartData;
  }, [resultsA, resultsB]);

  // Race Category Comparison
  const categoryData = useMemo<CyclistCategoryData[]>(() => {
    const catsMap: Record<string, { cat: string; ptsA: number; ptsB: number; racesCountA: number; racesCountB: number }> = {};

    resultsA.forEach((r) => {
      const cat = r.categoria || "Otras";
      if (!catsMap[cat]) catsMap[cat] = { cat, ptsA: 0, ptsB: 0, racesCountA: 0, racesCountB: 0 };
      catsMap[cat].ptsA += r.puntos;
      catsMap[cat].racesCountA++;
    });

    resultsB.forEach((r) => {
      const cat = r.categoria || "Otras";
      if (!catsMap[cat]) catsMap[cat] = { cat, ptsA: 0, ptsB: 0, racesCountA: 0, racesCountB: 0 };
      catsMap[cat].ptsB += r.puntos;
      catsMap[cat].racesCountB++;
    });

    const list = Object.values(catsMap).filter((item) => item.ptsA > 0 || item.ptsB > 0);

    return list.sort((a, b) => {
      const rankA = getCategoryOrderRank(a.cat);
      const rankB = getCategoryOrderRank(b.cat);
      if (rankA !== rankB) return rankA - rankB;
      return (b.ptsA + b.ptsB) - (a.ptsA + a.ptsB);
    });
  }, [resultsA, resultsB]);

  // Head-to-Head Common / All Races Breakdown
  const raceBreakdown = useMemo<CyclistRaceBreakdownItem[]>(() => {
    const raceMap: Record<
      string,
      {
        carrera: string;
        categoria: string;
        fecha: string;
        ptsA: number;
        ptsB: number;
        bestPosA: string;
        bestPosB: string;
        ranA: boolean;
        ranB: boolean;
      }
    > = {};

    resultsA.forEach((r) => {
      const c = r.carrera?.trim();
      if (!c) return;
      const key = normalizeRaceName(c) || c.toLowerCase();
      if (!raceMap[key]) {
        raceMap[key] = {
          carrera: c,
          categoria: r.categoria,
          fecha: r.fecha,
          ptsA: 0,
          ptsB: 0,
          bestPosA: "-",
          bestPosB: "-",
          ranA: true,
          ranB: false,
        };
      }
      raceMap[key].ranA = true;
      raceMap[key].ptsA += r.puntos;
      if (r.fecha && !raceMap[key].fecha) raceMap[key].fecha = r.fecha;
      if (r.categoria && (!raceMap[key].categoria || raceMap[key].categoria === "Otras / Sin Categoría")) {
        raceMap[key].categoria = r.categoria;
      }
      if (r.posicion) {
        const numPos = parseInt(r.posicion, 10);
        const currNum = parseInt(raceMap[key].bestPosA, 10);
        if (!isNaN(numPos) && (isNaN(currNum) || numPos < currNum)) {
          raceMap[key].bestPosA = r.posicion;
        } else if (raceMap[key].bestPosA === "-") {
          raceMap[key].bestPosA = r.posicion;
        }
      }
    });

    resultsB.forEach((r) => {
      const c = r.carrera?.trim();
      if (!c) return;
      const key = normalizeRaceName(c) || c.toLowerCase();
      if (!raceMap[key]) {
        raceMap[key] = {
          carrera: c,
          categoria: r.categoria,
          fecha: r.fecha,
          ptsA: 0,
          ptsB: 0,
          bestPosA: "-",
          bestPosB: "-",
          ranA: false,
          ranB: true,
        };
      }
      raceMap[key].ranB = true;
      raceMap[key].ptsB += r.puntos;
      if (r.fecha && !raceMap[key].fecha) raceMap[key].fecha = r.fecha;
      if (r.categoria && (!raceMap[key].categoria || raceMap[key].categoria === "Otras / Sin Categoría")) {
        raceMap[key].categoria = r.categoria;
      }
      if (r.posicion) {
        const numPos = parseInt(r.posicion, 10);
        const currNum = parseInt(raceMap[key].bestPosB, 10);
        if (!isNaN(numPos) && (isNaN(currNum) || numPos < currNum)) {
          raceMap[key].bestPosB = r.posicion;
        } else if (raceMap[key].bestPosB === "-") {
          raceMap[key].bestPosB = r.posicion;
        }
      }
    });

    // Check files.startlist if available
    if (files?.startlist?.data) {
      const slList = Array.isArray(files.startlist.data) ? files.startlist.data : [files.startlist.data];
      slList.forEach((sl: any) => {
        const c = sl?.carrera?.trim();
        if (!c) return;
        const key = normalizeRaceName(c) || c.toLowerCase();

        let inSlA = false;
        let inSlB = false;

        if (Array.isArray(sl.resultados)) {
          sl.resultados.forEach((res: any) => {
            if (Array.isArray(res.ciclistas)) {
              res.ciclistas.forEach((cyclistObj: any) => {
                const name = typeof cyclistObj === "string" ? cyclistObj : cyclistObj?.nombre;
                if (name === cyclistA) inSlA = true;
                if (name === cyclistB) inSlB = true;
              });
            }
          });
        }
        if (sl.rawText && typeof sl.rawText === "string") {
          if (sl.rawText.includes(cyclistA)) inSlA = true;
          if (sl.rawText.includes(cyclistB)) inSlB = true;
        }

        if (inSlA || inSlB) {
          if (!raceMap[key]) {
            raceMap[key] = {
              carrera: c,
              categoria: raceToCatMap[c] || "Otras",
              fecha: "",
              ptsA: 0,
              ptsB: 0,
              bestPosA: "-",
              bestPosB: "-",
              ranA: inSlA,
              ranB: inSlB,
            };
          } else {
            if (inSlA) raceMap[key].ranA = true;
            if (inSlB) raceMap[key].ranB = true;
          }
        }
      });
    }

    const sorted = Object.values(raceMap).sort((a, b) => {
      if (a.fecha && b.fecha) return a.fecha.localeCompare(b.fecha);
      return (b.ptsA + b.ptsB) - (a.ptsA + a.ptsB);
    });

    let cumulativeDiff = 0;
    return sorted.map((item) => {
      const diff = item.ptsA - item.ptsB;
      cumulativeDiff += diff;
      const ranTogether = item.ranA && item.ranB;
      return {
        ...item,
        diff,
        cumulativeDiff,
        ranTogether,
        winner: diff > 0 ? "A" : diff < 0 ? "B" : "TIE",
      };
    });
  }, [resultsA, resultsB, files?.startlist?.data, cyclistA, cyclistB, raceToCatMap]);

  // Head-to-Head Duelos Stats
  const duelosStats = useMemo<CyclistDuelosStats>(() => {
    const racesTogether = raceBreakdown.filter((r) => r.ranTogether);
    const totalJuntos = racesTogether.length;
    const neitherScored = racesTogether.filter((r) => r.ptsA === 0 && r.ptsB === 0);
    const scoredRaces = racesTogether.filter((r) => r.ptsA > 0 || r.ptsB > 0);
    const winsA = racesTogether.filter((r) => r.ptsA > r.ptsB).length;
    const winsB = racesTogether.filter((r) => r.ptsB > r.ptsA).length;
    const tiesWithPoints = racesTogether.filter((r) => r.ptsA === r.ptsB && r.ptsA > 0).length;

    return {
      totalJuntos,
      racesTogether,
      neitherScoredCount: neitherScored.length,
      scoredCount: scoredRaces.length,
      winsA,
      winsB,
      tiesWithPoints,
      onlyRanA: raceBreakdown.filter((r) => r.ranA && !r.ranB).length,
      onlyRanB: raceBreakdown.filter((r) => !r.ranA && r.ranB).length,
    };
  }, [raceBreakdown]);

  // Multidimensional Radar Metrics
  const radarMetricsData = useMemo<CyclistRadarMetric[]>(() => {
    if (!infoA || !infoB) return [];

    const gtCats = ["Tour de France", "Giro d'Italia", "Vuelta a España"];
    const ptsGtA = resultsA.filter((r) => gtCats.includes(r.categoria)).reduce((s, r) => s + r.puntos, 0);
    const ptsGtB = resultsB.filter((r) => gtCats.includes(r.categoria)).reduce((s, r) => s + r.puntos, 0);

    const classicsCats = ["Monumentos", "Mundiales", "Europeos", "WorldTour (UWT)"];
    const ptsClassicsA = resultsA.filter((r) => classicsCats.includes(r.categoria)).reduce((s, r) => s + r.puntos, 0);
    const ptsClassicsB = resultsB.filter((r) => classicsCats.includes(r.categoria)).reduce((s, r) => s + r.puntos, 0);

    const ppcA = infoA.carreras > 0 ? Math.round((infoA.puntos / infoA.carreras) * 10) / 10 : 0;
    const ppcB = infoB.carreras > 0 ? Math.round((infoB.puntos / infoB.carreras) * 10) / 10 : 0;

    const ppdA = infoA.dias > 0 ? Math.round((infoA.puntos / infoA.dias) * 10) / 10 : 0;
    const ppdB = infoB.dias > 0 ? Math.round((infoB.puntos / infoB.dias) * 10) / 10 : 0;

    const metrics = [
      { metric: "Puntos Totales", rawA: infoA.puntos, rawB: infoB.puntos, unit: "pts" },
      { metric: "Victorias", rawA: infoA.victorias, rawB: infoB.victorias, unit: "victorias" },
      { metric: "Carreras Disputadas", rawA: infoA.carreras, rawB: infoB.carreras, unit: "carreras" },
      { metric: "Días Competición", rawA: infoA.dias, rawB: infoB.dias, unit: "días" },
      { metric: "Puntos / Carrera", rawA: ppcA, rawB: ppcB, unit: "pts/carrera" },
      { metric: "Puntos / Día", rawA: ppdA, rawB: ppdB, unit: "pts/día" },
      { metric: "Grandes Vueltas", rawA: ptsGtA, rawB: ptsGtB, unit: "pts" },
      { metric: "Clásicas / WT", rawA: ptsClassicsA, rawB: ptsClassicsB, unit: "pts" },
    ];

    return metrics.map((m) => {
      const maxVal = Math.max(m.rawA, m.rawB, 1);
      const valA = Math.round((m.rawA / maxVal) * 100);
      const valB = Math.round((m.rawB / maxVal) * 100);
      return {
        metric: m.metric,
        rawA: m.rawA,
        rawB: m.rawB,
        valA,
        valB,
        unit: m.unit,
      };
    });
  }, [infoA, infoB, resultsA, resultsB]);

  const totalPointsDiff = (infoA?.puntos || 0) - (infoB?.puntos || 0);

  // Generate plain-text comparison summary
  const getComparisonSummaryText = () => {
    if (!infoA || !infoB) return "";
    let text = `⚔️ COMPARATIVA DE CICLISTAS ⚔️\n`;
    text += `🟠 ${infoA.name} (${infoA.proTeam}): ${infoA.puntos} pts | ${infoA.victorias} vic | ${infoA.carreras} carreras\n`;
    text += `🟣 ${infoB.name} (${infoB.proTeam}): ${infoB.puntos} pts | ${infoB.victorias} vic | ${infoB.carreras} carreras\n`;
    const diff = (infoA.puntos || 0) - (infoB.puntos || 0);
    text += `Diferencia: ${diff > 0 ? `+${diff} pts (${infoA.name})` : diff < 0 ? `+${Math.abs(diff)} pts (${infoB.name})` : "Empate"}\n\n`;
    text += `Duelos directos (carreras juntos): ${duelosStats.totalJuntos}\n`;
    text += `• ${infoA.name} > ${infoB.name}: ${duelosStats.winsA} carreras\n`;
    text += `• ${infoB.name} > ${infoA.name}: ${duelosStats.winsB} carreras\n`;
    text += `• Sin puntuar ninguno: ${duelosStats.neitherScoredCount} carreras\n`;
    if (duelosStats.tiesWithPoints > 0) {
      text += `• Empate con puntos: ${duelosStats.tiesWithPoints} carreras\n`;
    }
    text += `\nEvolución Mensual:\n`;
    monthlyData.forEach((m) => {
      text += `• ${m.month}: ${infoA.name} ${m.ptsA}p vs ${infoB.name} ${m.ptsB}p => Dif: ${m.diffMonth > 0 ? `+${m.diffMonth} A` : m.diffMonth < 0 ? `+${Math.abs(m.diffMonth)} B` : "0"}\n`;
    });
    return text;
  };

  return {
    availableCyclists,
    cyclistA,
    cyclistB,
    infoA,
    infoB,
    monthlyData,
    categoryData,
    raceBreakdown,
    duelosStats,
    radarMetricsData,
    totalPointsDiff,
    getComparisonSummaryText,
  };
}
