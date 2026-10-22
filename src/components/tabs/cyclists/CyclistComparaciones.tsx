import React, { useRef, useState } from "react";
import { toast } from "sonner";
import { useUrlState } from "../../../hooks/useUrlState";
import { useTableScreenshot } from "../../../hooks/useTableScreenshot";
import type { CyclistComparacionesProps } from "./comparaciones";
import {
  CyclistComparisonHeader,
  CyclistComparisonCaptureHeader,
  CyclistKpiCards,
  CyclistRadarCard,
  CyclistMonthlyCard,
  CyclistCategoriesCard,
  CyclistRacesCard,
  useCyclistComparacionesData,
} from "./comparaciones";

export type { CyclistComparacionesProps };

export const CyclistComparaciones: React.FC<CyclistComparacionesProps> = ({
  files,
  cyclistMetadata = {},
  playerByCyclist = {},
  playerTeamMap = {},
  cyclistRoundMap = {},
  leaderboard = [],
}) => {
  // URL state for sharing comparison links
  const [compCyclistA, setCompCyclistA] = useUrlState<string>("compCyclistA", "");
  const [compCyclistB, setCompCyclistB] = useUrlState<string>("compCyclistB", "");
  const [activeViewMode, setActiveViewMode] = useUrlState<
    "all" | "kpis" | "radar" | "meses" | "categorias" | "carreras"
  >("cyclistCompView", "all");

  // Screenshot and export states
  const comparisonContainerRef = useRef<HTMLDivElement>(null);
  const { handleCopyImage, handleDownloadImage, isCopying } = useTableScreenshot(comparisonContainerRef);

  const [isExpandedRadar, setIsExpandedRadar] = useState(false);
  const [isExpandedMonths, setIsExpandedMonths] = useState(false);
  const [isExpandedCategory, setIsExpandedCategory] = useState(false);
  const [isExpandedRaces, setIsExpandedRaces] = useState(false);

  const [isLinkCopied, setIsLinkCopied] = useState(false);
  const [isTextCopied, setIsTextCopied] = useState(false);

  // Analytical data prepared via decoupled hook
  const {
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
  } = useCyclistComparacionesData({
    files,
    cyclistMetadata,
    playerByCyclist,
    playerTeamMap,
    cyclistRoundMap,
    leaderboard,
    compCyclistA,
    compCyclistB,
  });

  // Swap cyclists A <-> B
  const handleSwap = () => {
    const nextA = cyclistB;
    const nextB = cyclistA;
    setCompCyclistA(nextA);
    setCompCyclistB(nextB);
  };

  // Share direct URL link
  const handleShareLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("cyclistsSubTab", "comparaciones");
    if (cyclistA) url.searchParams.set("compCyclistA", cyclistA);
    if (cyclistB) url.searchParams.set("compCyclistB", cyclistB);
    url.searchParams.set("cyclistCompView", activeViewMode);

    navigator.clipboard.writeText(url.toString());
    setIsLinkCopied(true);
    toast.success("Enlace de comparativa copiado", {
      description: `Se ha generado el enlace directo: ${cyclistA} vs ${cyclistB}`,
    });
    setTimeout(() => setIsLinkCopied(false), 2500);
  };

  // Plain-text summary for clipboard
  const handleCopyText = () => {
    const text = getComparisonSummaryText();
    if (!text) return;
    navigator.clipboard.writeText(text);
    setIsTextCopied(true);
    toast.success("Resumen de comparativa copiado");
    setTimeout(() => setIsTextCopied(false), 2500);
  };

  const showKPIs = activeViewMode === "all" || activeViewMode === "kpis";
  const showRadar = activeViewMode === "all" || activeViewMode === "radar";
  const showMeses = activeViewMode === "all" || activeViewMode === "meses";
  const showCategorias = activeViewMode === "all" || activeViewMode === "categorias";
  const showCarreras = activeViewMode === "all" || activeViewMode === "carreras";

  return (
    <div className="space-y-6">
      {/* Top Header Card & Selector Controls */}
      <CyclistComparisonHeader
        cyclistA={cyclistA}
        cyclistB={cyclistB}
        infoA={infoA}
        infoB={infoB}
        availableCyclists={availableCyclists}
        onSelectA={(name) => setCompCyclistA(name)}
        onSelectB={(name) => setCompCyclistB(name)}
        onSwap={handleSwap}
        activeViewMode={activeViewMode}
        onChangeViewMode={(mode) => setActiveViewMode(mode)}
        onCopyImage={() => handleCopyImage()}
        isCopying={isCopying}
        onDownloadImage={() =>
          handleDownloadImage({
            fileName: `comparativa-ciclistas-${cyclistA.replace(/\s+/g, "-").toLowerCase()}-vs-${cyclistB.replace(/\s+/g, "-").toLowerCase()}.png`,
          })
        }
        onCopyText={handleCopyText}
        isTextCopied={isTextCopied}
        onShareLink={handleShareLink}
        isLinkCopied={isLinkCopied}
      />

      {infoA && infoB && (
        <div
          ref={comparisonContainerRef}
          className="space-y-6 bg-white p-4 sm:p-6 rounded-2xl border border-neutral-100 shadow-xs"
        >
          {/* Header Banner with compared cyclists for screenshots */}
          <CyclistComparisonCaptureHeader
            infoA={infoA}
            infoB={infoB}
            totalPointsDiff={totalPointsDiff}
          />

          {/* Head-to-Head Comparison Summary Cards */}
          {showKPIs && (
            <CyclistKpiCards
              infoA={infoA}
              infoB={infoB}
              totalPointsDiff={totalPointsDiff}
              duelosStats={duelosStats}
            />
          )}

          {/* Radar Chart: Multidimensional Profile */}
          {showRadar && radarMetricsData.length > 0 && (
            <CyclistRadarCard
              infoA={infoA}
              infoB={infoB}
              totalPointsDiff={totalPointsDiff}
              radarMetricsData={radarMetricsData}
              isExpanded={isExpandedRadar}
              onToggleExpand={() => setIsExpandedRadar(!isExpandedRadar)}
            />
          )}

          {/* Section: Monthly Evolution */}
          {showMeses && (
            <div className="space-y-6 pt-2">
              <CyclistMonthlyCard
                infoA={infoA}
                infoB={infoB}
                totalPointsDiff={totalPointsDiff}
                monthlyData={monthlyData}
                isExpanded={isExpandedMonths}
                onToggleExpand={() => setIsExpandedMonths(!isExpandedMonths)}
              />
            </div>
          )}

          {/* Section: Race Categories Breakdown */}
          {showCategorias && (
            <CyclistCategoriesCard
              infoA={infoA}
              infoB={infoB}
              totalPointsDiff={totalPointsDiff}
              categoryData={categoryData}
              isExpanded={isExpandedCategory}
              onToggleExpand={() => setIsExpandedCategory(!isExpandedCategory)}
            />
          )}

          {/* Section: Head to Head Races */}
          {showCarreras && (
            <CyclistRacesCard
              infoA={infoA}
              infoB={infoB}
              totalPointsDiff={totalPointsDiff}
              raceBreakdown={raceBreakdown}
              duelosStats={duelosStats}
              isExpanded={isExpandedRaces}
              onToggleExpand={() => setIsExpandedRaces(!isExpandedRaces)}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default CyclistComparaciones;
