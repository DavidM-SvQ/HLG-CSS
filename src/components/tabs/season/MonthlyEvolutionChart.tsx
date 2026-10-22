import React from "react";
import { DailyPointsComparisonTable } from "./DailyPointsComparisonTable";
import {
  useMonthlyEvolutionChartData,
  EvolutionControlsHeader,
  EvolutionTeamFilterBar,
  EvolutionChartCanvas,
  EvolutionExpandedModal,
} from "./evolution";

export function MonthlyEvolutionChart() {
  const {
    files,
    activeTeams,
    teamColors,
    evolutionData,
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
  } = useMonthlyEvolutionChartData();

  return (
    <>
      <div ref={evolutionChartRef} className="mt-12 group relative">
        <EvolutionControlsHeader
          mainView={mainView}
          setMainView={setMainView}
          evolutionMode={evolutionMode}
          setEvolutionMode={setEvolutionMode}
          evolutionTimeFilter={evolutionTimeFilter}
          setEvolutionTimeFilter={setEvolutionTimeFilter}
          availableDateRange={availableDateRange}
          evolutionChartRef={evolutionChartRef}
          onExpand={() => setIsEvolutionChartExpanded(true)}
        />

        {mainView === "tabla_diaria" ? (
          <DailyPointsComparisonTable
            activeTeams={activeTeams}
            files={files}
            teamColors={teamColors}
            selectedEvolutionTeams={selectedEvolutionTeams}
          />
        ) : (
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
            {/* Team Selector Filter Bar */}
            <EvolutionTeamFilterBar
              activeTeams={activeTeams}
              teamColors={teamColors}
              selectedEvolutionTeams={selectedEvolutionTeams}
              setSelectedEvolutionTeams={setSelectedEvolutionTeams}
            />

            {/* Main Area Chart Canvas */}
            <EvolutionChartCanvas
              evolutionData={evolutionData}
              evolutionMode={evolutionMode}
              activeTeams={activeTeams}
              teamColors={teamColors}
              selectedEvolutionTeams={selectedEvolutionTeams}
              hoveredTeam={hoveredTeam}
              setHoveredTeam={setHoveredTeam}
              isExpandedModal={false}
            />
          </div>
        )}
      </div>

      {/* Fullscreen Expanded Modal */}
      <EvolutionExpandedModal
        isOpen={isEvolutionChartExpanded}
        onClose={() => setIsEvolutionChartExpanded(false)}
        evolutionData={evolutionData}
        evolutionMode={evolutionMode}
        activeTeams={activeTeams}
        teamColors={teamColors}
        selectedEvolutionTeams={selectedEvolutionTeams}
        hoveredTeam={hoveredTeam}
        setHoveredTeam={setHoveredTeam}
      />
    </>
  );
}
