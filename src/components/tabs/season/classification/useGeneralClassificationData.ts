import { useContext, useState, useRef, useMemo } from "react";
import { SeasonViewContext } from "../SeasonViewContext";
import { useTableScreenshot } from "../../../../hooks/useTableScreenshot";
import { formatTeamWithOrder } from "../../../../lib/formatters";
import {
  ClassificationViewMode,
  ClassificationTableDensity,
  EnrichedTeam,
  ChartTeamItem,
} from "./types";

export function useGeneralClassificationData() {
  const context = useContext(SeasonViewContext)!;
  const { filteredLeaderboard = [], teamWinsCount = {}, uniqueRaces = [], files } = context || {};

  const completedRaces = uniqueRaces?.length || 0;
  const totalRaces = files?.carreras?.data?.length || 0;

  const [viewMode, setViewMode] = useState<ClassificationViewMode>("leaderboard");
  const [searchTerm, setSearchTerm] = useState("");
  const [isChartExpanded, setIsChartExpanded] = useState(false);
  const [tableDensity, setTableDensity] = useState<ClassificationTableDensity>("compact");

  const chartRef = useRef<HTMLDivElement>(null);
  const modalContentRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const modalTableContainerRef = useRef<HTMLDivElement>(null);

  // Table Screenshot hooks for main view and modal view
  const {
    handleCopyImage: copyMainTableImage,
    handleDownloadImage: downloadMainTableImage,
    isCopying: isMainTableCopying,
    isDownloading: isMainTableDownloading,
  } = useTableScreenshot(tableContainerRef);

  const {
    handleCopyImage: copyModalTableImage,
    handleDownloadImage: downloadModalTableImage,
    isCopying: isModalTableCopying,
    isDownloading: isModalTableDownloading,
  } = useTableScreenshot(modalTableContainerRef);

  // Dedicated handlers to export ONLY the table
  const handleCopyTableOnly = async (isModal = false) => {
    const copyFn = isModal ? copyModalTableImage : copyMainTableImage;
    const ref = isModal ? modalTableContainerRef : tableContainerRef;
    const targetWidth = Math.max(760, ref.current?.scrollWidth || 0);
    await copyFn({
      fileName: "tabla-clasificacion-general.png",
      scale: 3,
      width: targetWidth,
      filter: (node: any) => !(node.classList && node.classList.contains("copy-button-ignore")),
      backgroundColor: "#ffffff",
      style: { overflow: "visible" },
    });
  };

  const handleDownloadTableOnly = async (isModal = false) => {
    const downloadFn = isModal ? downloadModalTableImage : downloadMainTableImage;
    const ref = isModal ? modalTableContainerRef : tableContainerRef;
    const targetWidth = Math.max(760, ref.current?.scrollWidth || 0);
    await downloadFn({
      fileName: "tabla-clasificacion-general.png",
      scale: 3,
      width: targetWidth,
      filter: (node: any) => !(node.classList && node.classList.contains("copy-button-ignore")),
      backgroundColor: "#ffffff",
      style: { overflow: "visible" },
    });
  };

  // Compute enriched list sorted by points descending
  const enrichedLeaderboard: EnrichedTeam[] = useMemo(() => {
    const list = [...filteredLeaderboard].sort((a, b) => (b.puntos || 0) - (a.puntos || 0));
    const leaderPoints = list.length > 0 ? (list[0].puntos || 0) : 0;

    return list.map((p, idx) => {
      const draftOrder = p.orden ? parseInt(String(p.orden), 10) : 0;
      const currentPos = idx + 1;
      const diff = draftOrder - currentPos;
      const points = p.puntos || 0;
      const gapWithLeader = leaderPoints - points;
      const percentageOfLeader = leaderPoints > 0 ? Math.round((points / leaderPoints) * 100) : 0;
      const victorias = teamWinsCount[p.nombreEquipo] || 0;

      return {
        ...p,
        currentPos,
        draftOrder,
        diff,
        puntos: points,
        gapWithLeader,
        percentageOfLeader,
        victorias,
        displayName: formatTeamWithOrder(p.nombreEquipo, p.orden),
      };
    });
  }, [filteredLeaderboard, teamWinsCount]);

  // Filter by search term
  const displayedTeams = useMemo(() => {
    if (!searchTerm.trim()) return enrichedLeaderboard;
    const term = searchTerm.toLowerCase().trim();
    return enrichedLeaderboard.filter((t) =>
      t.nombreEquipo.toLowerCase().includes(term) ||
      (t.orden && t.orden.toString().includes(term))
    );
  }, [enrichedLeaderboard, searchTerm]);

  const leaderPoints = enrichedLeaderboard.length > 0 ? enrichedLeaderboard[0].puntos : 0;
  const top1 = enrichedLeaderboard[0];
  const top2 = enrichedLeaderboard[1];
  const top3 = enrichedLeaderboard[2];

  // Recharts data format for the chart view
  const chartData: ChartTeamItem[] = useMemo(() => {
    return displayedTeams.map((item) => ({
      ...item,
      chartLabel: `${item.currentPos}º ${item.nombreEquipo}`,
    }));
  }, [displayedTeams]);

  return {
    filteredLeaderboard,
    completedRaces,
    totalRaces,
    viewMode,
    setViewMode,
    searchTerm,
    setSearchTerm,
    isChartExpanded,
    setIsChartExpanded,
    tableDensity,
    setTableDensity,
    chartRef,
    modalContentRef,
    tableContainerRef,
    modalTableContainerRef,
    isMainTableCopying,
    isMainTableDownloading,
    isModalTableCopying,
    isModalTableDownloading,
    handleCopyTableOnly,
    handleDownloadTableOnly,
    enrichedLeaderboard,
    displayedTeams,
    chartData,
    leaderPoints,
    top1,
    top2,
    top3,
  };
}
