import React, { useContext, useState, useRef, useMemo, useEffect } from "react";
import { SeasonViewContext } from "../SeasonViewContext";
import { useDataStore } from "../../../../lib/stores/useDataStore";
import { useUrlState } from "../../../../hooks/useUrlState";
import { EvolutionMode, EvolutionMainView, AvailableDateRange } from "./types";

export const MONTHS = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

export function useMonthlyEvolutionChartData() {
  const context = useContext(SeasonViewContext)!;
  const files = useDataStore((s) => s.files);
  const { filteredLeaderboard = [], LINE_COLORS = [] } = context || {};

  const [hoveredTeam, setHoveredTeam] = useState<string | null>(null);
  const [isEvolutionChartExpanded, setIsEvolutionChartExpanded] = useState(false);
  const evolutionChartRef = useRef<HTMLDivElement>(null);

  const [mainView, setMainView] = useUrlState<EvolutionMainView>("evolutionView", "grafico");
  const [evolutionMode, setEvolutionMode] = useUrlState<EvolutionMode>("evolutionMode", "posiciones");
  const [evolutionTimeFilter, setEvolutionTimeFilter] = useUrlState<string>("evolutionTimeFilter", "all");
  const [selectedEvolutionTeams, setSelectedEvolutionTeams] = useUrlState<string[]>("evolutionTeamsFilter", []);

  const activeTeams = useMemo(() => {
    return filteredLeaderboard?.filter((t) => !t.nombreEquipo.toLowerCase().includes("no draft")) || [];
  }, [filteredLeaderboard]);

  const { currentMonthIdx, currentWIdx, availableDateRange } = useMemo(() => {
    let dataMaxMonthIdx = -1;
    let dataMaxWIdx = -1;
    let minDate = "";
    let maxDate = "";

    activeTeams.forEach((team) => {
      team.detalles?.forEach((d: any) => {
        if (!d.fecha) return;
        if (!minDate || d.fecha < minDate) minDate = d.fecha;
        if (!maxDate || d.fecha > maxDate) maxDate = d.fecha;

        const parts = d.fecha.split("-");
        if (parts.length >= 3) {
          const monthIndex = parseInt(parts[1], 10) - 1;
          const day = parseInt(parts[2], 10);
          if (!isNaN(monthIndex) && !isNaN(day)) {
            if (monthIndex > dataMaxMonthIdx) dataMaxMonthIdx = monthIndex;
            let weekIndex = 1;
            if (day > 7 && day <= 14) weekIndex = 2;
            else if (day > 14 && day <= 21) weekIndex = 3;
            else if (day > 21) weekIndex = 4;
            const wIdx = monthIndex * 4 + (weekIndex - 1);
            if (wIdx > dataMaxWIdx) dataMaxWIdx = wIdx;
          }
        }
      });
    });

    return {
      currentMonthIdx: dataMaxMonthIdx >= 0 ? dataMaxMonthIdx : new Date().getMonth(),
      currentWIdx: dataMaxWIdx >= 0 ? dataMaxWIdx : new Date().getMonth() * 4 + 3,
      availableDateRange: minDate && maxDate ? ({ minDate, maxDate } as AvailableDateRange) : undefined,
    };
  }, [activeTeams]);

  const teamColors = useMemo(() => {
    const colors: Record<string, string> = {};
    activeTeams.forEach((team, idx) => {
      const teamKey = `${team.nombreEquipo} [#${team.orden}]`;
      if (idx === 0) colors[teamKey] = "#fbbf24"; // Gold
      else if (idx === 1) colors[teamKey] = "#94a3b8"; // Silver
      else if (idx === 2) colors[teamKey] = "#fb923c"; // Bronze
      else colors[teamKey] = LINE_COLORS[(idx - 3) % (LINE_COLORS.length || 1)] || "#3b82f6";
    });
    return colors;
  }, [activeTeams, LINE_COLORS]);

  const evolutionData = useMemo(() => {
    let filterKind: "all" | "custom_date" | "month_range" | "week_range" | "single_week" | "single_month" = "all";
    let customStart = "";
    let customEnd = "";
    let mRangeStart = 0;
    let mRangeEnd = 11;
    let wRangeStart = 0;
    let wRangeEnd = 47;
    let singleWeekIdx = 0;
    let singleMonthIdx = 0;

    if (!evolutionTimeFilter || evolutionTimeFilter === "all") {
      filterKind = "all";
    } else if (evolutionTimeFilter.startsWith("custom_")) {
      filterKind = "custom_date";
      const parts = evolutionTimeFilter.split("_");
      if (parts.length === 3) {
        customStart = parts[1];
        customEnd = parts[2];
      }
    } else if (evolutionTimeFilter.startsWith("mrange_")) {
      filterKind = "month_range";
      const parts = evolutionTimeFilter.split("_");
      mRangeStart = parseInt(parts[1], 10) || 0;
      mRangeEnd = parseInt(parts[2], 10) || 0;
    } else if (evolutionTimeFilter.startsWith("wrange_")) {
      filterKind = "week_range";
      const parts = evolutionTimeFilter.split("_");
      wRangeStart = parseInt(parts[1], 10) || 0;
      wRangeEnd = parseInt(parts[2], 10) || 0;
    } else if (evolutionTimeFilter.startsWith("w_")) {
      filterKind = "single_week";
      const parts = evolutionTimeFilter.split("_");
      singleWeekIdx = parseInt(parts[1], 10) || 0;
    } else if (evolutionTimeFilter.includes("-")) {
      filterKind = "month_range";
      const [start, end] = evolutionTimeFilter.split("-").map(Number);
      mRangeStart = !isNaN(start) ? start : 0;
      mRangeEnd = !isNaN(end) ? end : 2;
    } else {
      const parsedMonth = parseInt(evolutionTimeFilter, 10);
      if (!isNaN(parsedMonth)) {
        filterKind = "single_month";
        singleMonthIdx = parsedMonth;
      }
    }

    const matchesDateString = (dateStr: string) => {
      if (filterKind !== "custom_date") return true;
      if (!customStart && !customEnd) return true;
      if (customStart && dateStr < customStart) return false;
      if (customEnd && dateStr > customEnd) return false;
      return true;
    };

    if (evolutionMode === "posiciones") {
      const weeks: string[] = [];
      for (let i = 0; i < 12; i++) {
        for (let w = 1; w <= 4; w++) {
          weeks.push(`${MONTHS[i]} S${w}`);
        }
      }

      const pointsByWeek = weeks.map((w) => ({ month: w, scores: {} as Record<string, number> }));

      activeTeams.forEach((team) => {
        const teamKey = `${team.nombreEquipo} [#${team.orden}]`;
        const weekPoints = new Array(48).fill(0);

        team.detalles?.forEach((d: any) => {
          if (!d.fecha) return;
          if (!matchesDateString(d.fecha)) return;
          const parts = d.fecha.split("-");
          if (parts.length < 3) return;
          const monthIndex = parseInt(parts[1], 10) - 1;
          const day = parseInt(parts[2], 10);
          if (isNaN(monthIndex) || isNaN(day) || monthIndex < 0 || monthIndex > 11) return;

          let weekIndex = 1;
          if (day > 7 && day <= 14) weekIndex = 2;
          else if (day > 14 && day <= 21) weekIndex = 3;
          else if (day > 21) weekIndex = 4;

          const wIdx = monthIndex * 4 + (weekIndex - 1);
          weekPoints[wIdx] += typeof d.puntosObtenidos === "number" ? d.puntosObtenidos : 0;
        });

        let accumulated = 0;
        for (let wIdx = 0; wIdx < 48; wIdx++) {
          accumulated += weekPoints[wIdx];
          pointsByWeek[wIdx].scores[teamKey] = accumulated;
        }
      });

      const chartData: any[] = [];
      let started = false;

      pointsByWeek.forEach((weekData, wIdx) => {
        if (wIdx > currentWIdx && filterKind === "all") return;

        const hasPoints = Object.values(weekData.scores).some((val) => val > 0);
        if (!hasPoints && !started && filterKind === "all") return;
        started = true;

        const teamsScoreArray = Object.entries(weekData.scores).map(([team, score]) => ({ team, score }));
        teamsScoreArray.sort((a, b) => b.score - a.score || a.team.localeCompare(b.team));

        const mIdx = Math.floor(wIdx / 4);
        const rankData: any = { month: weekData.month, mIdx, wIdx };

        teamsScoreArray.forEach((ts, idx) => {
          rankData[ts.team] = idx + 1;
        });

        chartData.push(rankData);
      });

      return chartData.filter((w) => {
        if (filterKind === "custom_date") {
          const mIdx = w.mIdx;
          const startMIdx = customStart ? parseInt(customStart.split("-")[1], 10) - 1 : 0;
          const endMIdx = customEnd ? parseInt(customEnd.split("-")[1], 10) - 1 : 11;
          if (mIdx < startMIdx || mIdx > endMIdx) return false;
        } else if (filterKind === "month_range") {
          if (w.mIdx < mRangeStart || w.mIdx > mRangeEnd) return false;
        } else if (filterKind === "single_month") {
          if (w.mIdx !== singleMonthIdx) return false;
        } else if (filterKind === "week_range") {
          if (w.wIdx < wRangeStart || w.wIdx > wRangeEnd) return false;
        } else if (filterKind === "single_week") {
          if (w.wIdx !== singleWeekIdx) return false;
        }
        return true;
      });
    }

    if (evolutionMode === "semanal" || evolutionMode === "acumulado_semanal") {
      const weeks: string[] = [];
      for (let i = 0; i < 12; i++) {
        for (let w = 1; w <= 4; w++) {
          weeks.push(`${MONTHS[i]} S${w}`);
        }
      }
      const dataByWeek: any[] = weeks.map((w, idx) => ({ month: w, wIdx: idx }));
      activeTeams.forEach((team) => {
        const teamKey = `${team.nombreEquipo} [#${team.orden}]`;
        const weekPoints = new Array(48).fill(0);

        team.detalles?.forEach((d: any) => {
          if (!d.fecha) return;
          if (!matchesDateString(d.fecha)) return;
          const parts = d.fecha.split("-");
          if (parts.length < 3) return;
          const monthIndex = parseInt(parts[1], 10) - 1;
          const day = parseInt(parts[2], 10);
          if (isNaN(monthIndex) || isNaN(day) || monthIndex < 0 || monthIndex > 11) return;

          let weekIndex = 1;
          if (day > 7 && day <= 14) weekIndex = 2;
          else if (day > 14 && day <= 21) weekIndex = 3;
          else if (day > 21) weekIndex = 4;

          const wIdx = monthIndex * 4 + (weekIndex - 1);
          weekPoints[wIdx] += typeof d.puntosObtenidos === "number" ? d.puntosObtenidos : 0;
        });

        let accumulated = 0;
        for (let wIdx = 0; wIdx < 48; wIdx++) {
          if (evolutionMode === "acumulado_semanal") {
            accumulated += weekPoints[wIdx];
            dataByWeek[wIdx][teamKey] = accumulated;
          } else {
            dataByWeek[wIdx][teamKey] = weekPoints[wIdx];
          }
        }
      });

      const firstWeekWithData = dataByWeek.findIndex((w) =>
        Object.keys(w).some((key) => key !== "month" && key !== "wIdx" && w[key] > 0)
      );

      return dataByWeek.filter((w, wIdx) => {
        if (filterKind === "all" && wIdx > currentWIdx) return false;
        if (filterKind === "all" && firstWeekWithData === -1) return false;

        if (filterKind === "custom_date") {
          const mIdx = Math.floor(wIdx / 4);
          const startMIdx = customStart ? parseInt(customStart.split("-")[1], 10) - 1 : 0;
          const endMIdx = customEnd ? parseInt(customEnd.split("-")[1], 10) - 1 : 11;
          if (mIdx < startMIdx || mIdx > endMIdx) return false;
          return true;
        } else if (filterKind === "month_range") {
          const mIdx = Math.floor(wIdx / 4);
          if (mIdx < mRangeStart || mIdx > mRangeEnd) return false;
          return true;
        } else if (filterKind === "single_month") {
          const mIdx = Math.floor(wIdx / 4);
          if (mIdx !== singleMonthIdx) return false;
          return true;
        } else if (filterKind === "week_range") {
          if (wIdx < wRangeStart || wIdx > wRangeEnd) return false;
          return true;
        } else if (filterKind === "single_week") {
          if (wIdx !== singleWeekIdx) return false;
          return true;
        }

        return wIdx >= firstWeekWithData;
      });
    }

    // Modalidad mensual o acumulado mensual
    const dataByMonth: any[] = MONTHS.map((m, idx) => ({
      month: m,
      mIdx: idx,
    }));

    activeTeams.forEach((team) => {
      const teamKey = `${team.nombreEquipo} [#${team.orden}]`;
      const monthPoints = new Array(12).fill(0);

      team.detalles?.forEach((d: any) => {
        if (!d.fecha) return;
        if (!matchesDateString(d.fecha)) return;
        const parts = d.fecha.split("-");
        if (parts.length < 3) return;
        const monthIndex = parseInt(parts[1], 10) - 1;
        if (monthIndex >= 0 && monthIndex < 12) {
          monthPoints[monthIndex] += typeof d.puntosObtenidos === "number" ? d.puntosObtenidos : 0;
        }
      });

      let accumulated = 0;
      for (let mIdx = 0; mIdx < 12; mIdx++) {
        if (evolutionMode === "acumulado") {
          accumulated += monthPoints[mIdx];
          dataByMonth[mIdx][teamKey] = accumulated;
        } else {
          dataByMonth[mIdx][teamKey] = monthPoints[mIdx];
        }
      }
    });

    return dataByMonth.filter((m, idx) => {
      if (filterKind === "custom_date") {
        const startMIdx = customStart ? parseInt(customStart.split("-")[1], 10) - 1 : 0;
        const endMIdx = customEnd ? parseInt(customEnd.split("-")[1], 10) - 1 : 11;
        return idx >= startMIdx && idx <= endMIdx;
      }

      if (filterKind === "month_range") {
        if (idx < mRangeStart || idx > mRangeEnd) return false;
      } else if (filterKind === "single_month") {
        if (idx !== singleMonthIdx) return false;
      } else if (filterKind === "week_range") {
        const startM = Math.floor(wRangeStart / 4);
        const endM = Math.floor(wRangeEnd / 4);
        if (idx < startM || idx > endM) return false;
      } else if (filterKind === "single_week") {
        const targetM = Math.floor(singleWeekIdx / 4);
        if (idx !== targetM) return false;
      }

      const hasData = Object.keys(m).some((key) => key !== "month" && key !== "mIdx" && m[key] > 0);
      return hasData && idx <= currentMonthIdx;
    });
  }, [activeTeams, evolutionMode, evolutionTimeFilter, currentWIdx, currentMonthIdx]);

  return {
    files,
    activeTeams,
    teamColors,
    evolutionData,
    currentMonthIdx,
    currentWIdx,
    availableDateRange,
    hoveredTeam,
    setHoveredTeam,
    isEvolutionChartExpanded,
    setIsEvolutionChartExpanded,
    evolutionChartRef,
    mainView,
    setMainView,
    evolutionMode,
    setEvolutionMode,
    evolutionTimeFilter,
    setEvolutionTimeFilter,
    selectedEvolutionTeams,
    setSelectedEvolutionTeams,
  };
}
