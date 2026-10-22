import { PlayerScore } from '../../../lib/types';
import React, { useRef, useState } from "react";
import { copyTextToClipboard } from "../../../lib/clipboard";
import { cn } from "../../../lib/utils";
import { isSameRace } from "../../../lib/data-processing";
import { useTableScreenshot } from "../../../hooks/useTableScreenshot";
import { RaceCyclistsTable } from "./stats/RaceCyclistsTable";
import { RaceStageBreakdown } from "./stats/RaceStageBreakdown";
import { RaceRetiredCyclists } from "./stats/RaceRetiredCyclists";
import { RacePointsPerRound } from "./stats/RacePointsPerRound";
import { RaceDetailedBreakdown } from "./stats/RaceDetailedBreakdown";
import { MetricKpiCard } from "../../ui/MetricKpiCard";
import { Bike, Award, Zap, UserX } from "lucide-react";

interface RaceStatsProps {
  raceCyclists: any[];
  minCyclistRacePoints: number;
  maxCyclistRacePoints: number;
  maxCyclistPointsByCol: any;
  finalColumns: any[];
  teamStagePoints: any[];
  maxPointsByCol: any;
  retiredCyclists: any[];
  raceTeams: any[];
  selectedRace: string;
  leaderboard: PlayerScore[];
}

export const RaceStats = ({
  raceCyclists,
  minCyclistRacePoints,
  maxCyclistRacePoints,
  maxCyclistPointsByCol,
  finalColumns,
  teamStagePoints,
  maxPointsByCol,
  retiredCyclists,
  raceTeams,
  selectedRace,
  leaderboard,
}: RaceStatsProps) => {
  const [isCyclistsExpanded, setIsCyclistsExpanded] = useState(false);
  const [isStageExpanded, setIsStageExpanded] = useState(false);
  const [isRetiredExpanded, setIsRetiredExpanded] = useState(false);
  const [isPointsPerRoundExpanded, setIsPointsPerRoundExpanded] = useState(false);
  const [isDetailedBreakdownExpanded, setIsDetailedBreakdownExpanded] = useState(false);

  const [isDetailedBreakdownCopying, setIsDetailedBreakdownCopying] = useState<string | null>(null);
  const [isDetailedBreakdownTextCopying, setIsDetailedBreakdownTextCopying] = useState(false);

  const cyclistsTableRef = useRef<HTMLDivElement>(null);
  const raceBreakdownTableRef = useRef<HTMLDivElement>(null);
  const retiredTableRef = useRef<HTMLDivElement>(null);
  const pointsPerRoundTableRef = useRef<HTMLDivElement>(null);
  const detailedBreakdownRef = useRef<HTMLDivElement>(null);

  const { handleCopyImage: copyCyclists, handleDownloadImage: downloadCyclists, isCopying: isCyclistsCopying } = useTableScreenshot(cyclistsTableRef);
  const { handleCopyImage: copyRaceBreakdown, handleDownloadImage: downloadRaceBreakdown, isCopying: isRaceBreakdownCopying } = useTableScreenshot(raceBreakdownTableRef);
  const { handleCopyImage: copyRetired, handleDownloadImage: downloadRetired, isCopying: isRetiredCopying } = useTableScreenshot(retiredTableRef);
  const { handleCopyImage: copyPointsPerRound, handleDownloadImage: downloadPointsPerRound, isCopying: isPointsPerRoundCopying } = useTableScreenshot(pointsPerRoundTableRef);
  const { handleCopyImage: copyDetailedBreakdown, handleDownloadImage: downloadDetailedBreakdown } = useTableScreenshot(detailedBreakdownRef);

  const handleCopyCyclists = () => copyCyclists({ fileName: "export.png", scale: 3, style: { backgroundColor: "#ffffff" } });
  const handleDownloadCyclists = () => downloadCyclists({ fileName: "clasificacion-ciclistas.png", scale: 3, style: { backgroundColor: "#ffffff" } });

  const handleCopyRaceBreakdownImage = () => copyRaceBreakdown({ fileName: "export.png", scale: 3, style: { backgroundColor: "#ffffff", overflow: "visible" } });
  const handleDownloadRaceBreakdownImage = () => downloadRaceBreakdown({ fileName: `clasificacion-etapas-${selectedRace.replace(/\s+/g, "-").toLowerCase()}.png`, scale: 3, style: { backgroundColor: "#ffffff", overflow: "visible" } });

  const handleCopyPointsPerRoundImage = () => copyPointsPerRound({ fileName: "export.png", scale: 3, style: { backgroundColor: "#ffffff", overflow: "visible" } });
  const handleDownloadPointsPerRoundImage = () => downloadPointsPerRound({ fileName: `puntos-ronda-equipo-${selectedRace.replace(/\s+/g, "-").toLowerCase()}.png`, scale: 3, style: { backgroundColor: "#ffffff", overflow: "visible" } });

  const getRetiredOptions = (fileName: string) => ({
    fileName,
    scale: 1.5,
    style: { backgroundColor: "#ffffff", overflow: "visible", margin: "0" },
    onBeforeCapture: (el: HTMLElement) => {
      el.className = el.className.replace("max-h-[75vh]", "").replace("overflow-y-auto", "").replace("overflow-x-auto", "");
    },
    onAfterCapture: (el: HTMLElement) => {
    }
  });

  const handleCopyRetiredImage = () => copyRetired({ ...getRetiredOptions("abandonos.png") });
  const handleDownloadRetiredImage = () => downloadRetired({ ...getRetiredOptions(`abandonos-${selectedRace.replace(/\s+/g, "-").toLowerCase()}.png`) });

  const handleCopyDetailedBreakdownImage = async (subset?: string) => {
    setIsDetailedBreakdownCopying(subset || "full");
    try {
      await copyDetailedBreakdown({
        fileName: "export.png",
        scale: 3,
        style: { textRendering: "optimizeLegibility" },
        onBeforeCapture: (container) => {
          const cards = container.querySelectorAll("[data-team-card]");
          if (subset && subset !== "full") {
            const activeBlock = String(subset).replace(/^p/, "");
            cards.forEach((card) => {
              const block = card.getAttribute("data-block") || "1";
              if (block !== activeBlock) card.classList.add("hidden");
            });
          }
        },
        onAfterCapture: (container) => {
          const cards = container.querySelectorAll("[data-team-card]");
          cards.forEach((card) => {
            card.classList.remove("hidden");
          });
        }
      });
    } finally {
      setIsDetailedBreakdownCopying(null);
    }
  };

  const handleDownloadDetailedBreakdownImage = async (subset?: string) => {
    try {
      await downloadDetailedBreakdown({
        fileName: `desglose-equipos-${selectedRace.replace(/\s+/g, "-").toLowerCase()}${subset && subset !== "full" ? `-pte${subset}` : ""}.png`,
        scale: 3,
        style: { textRendering: "optimizeLegibility" },
        onBeforeCapture: (container) => {
          const cards = container.querySelectorAll("[data-team-card]");
          if (subset && subset !== "full") {
            const activeBlock = String(subset).replace(/^p/, "");
            cards.forEach((card) => {
              const block = card.getAttribute("data-block") || "1";
              if (block !== activeBlock) card.classList.add("hidden");
            });
          }
        },
        onAfterCapture: (container) => {
          const cards = container.querySelectorAll("[data-team-card]");
          cards.forEach((card) => {
            card.classList.remove("hidden");
          });
        }
      });
    } finally {
    }
  };

  const handleCopyDetailedBreakdownText = async () => {
    if (!selectedRace || !leaderboard) return;
    setIsDetailedBreakdownTextCopying(true);

    const teams = leaderboard
      ?.map((player) => {
        const details = player.detalles.filter(
          (d: any) => isSameRace(d.carrera, selectedRace),
        );
        const totalPoints = details.reduce(
          (sum: any, d: any) => sum + d.puntosObtenidos,
          0,
        );
        return {
          nombreEquipo: player.nombreEquipo,
          orden: player.orden,
          totalPoints,
          details,
        };
      })
      .filter(
        (t) =>
          t.nombreEquipo !== "No draft" && t.nombreEquipo !== "No draft [99]",
      )
      .sort((a, b) => b.totalPoints - a.totalPoints);

    let text = `🏆 DESGLOSE POR EQUIPO - ${selectedRace}\n\n`;

    teams.forEach((team) => {
      if (team.totalPoints === 0) return;
      text += `--- ${team.nombreEquipo} [#${team.orden}] (${team.totalPoints} pts) ---\n`;

      const cyclistMap = new Map<string, { total: number; concepts: any[] }>();
      team?.details?.forEach((d: any) => {
        if (!cyclistMap.has(d.ciclista)) {
          cyclistMap.set(d.ciclista, { total: 0, concepts: [] });
        }
        const c = cyclistMap.get(d.ciclista)!;
        c.total += d.puntosObtenidos;
        if (d.puntosObtenidos > 0) {
          c.concepts.push(d);
        }
      });

      const sortedCyclists = Array.from(cyclistMap.entries())
        .filter(([_, data]) => data.total > 0)
        .sort((a, b) => b[1].total - a[1].total);

      sortedCyclists.forEach(([ciclista, data]) => {
        text += `📍 ${ciclista}: +${data.total} pts\n`;
        data.concepts.forEach((c) => {
          let label = c.tipoResultado || "";
          const tipoLower = label.toLowerCase();
          if (tipoLower === 'etapa' && c.etapa) {
            label = `Etapa ${c.etapa.toString().replace(/etapa/i, '').trim()}`;
          } else if (c.etapa && tipoLower !== 'etapa' && c.etapa.toLowerCase() !== 'cg' && c.etapa.toLowerCase() !== 'gc') {
            const cleanedEtapa = c.etapa.toString().replace(/etapa/i, '').trim();
            if (tipoLower.includes('etapa')) {
              if (tipoLower.includes('crono') && tipoLower.includes('equipo')) {
                label = `Etapa ${cleanedEtapa} (Crono equipos)`;
              } else {
                label = `Etapa ${cleanedEtapa} (${c.tipoResultado})`;
              }
            } else {
              label = `${c.tipoResultado} (Etapa ${cleanedEtapa})`;
            }
          }
          text += `   • ${label} ${c.posicion ? `(Pos ${c.posicion.toString().replace(/^p/i, "")})` : ""}: +${c.puntosObtenidos}\n`;
        });
        text += `\n`;
      });
      text += `\n`;
    });

    await copyTextToClipboard(text, 'export.txt');
    setTimeout(() => setIsDetailedBreakdownTextCopying(false), 2000);
  };

  const statsOverview = React.useMemo(() => {
    const totalCyclistsCount = raceCyclists?.length || 0;
    const sortedByPoints = [...(raceCyclists || [])].sort((a, b) => (b.puntos || 0) - (a.puntos || 0));
    const mvpCyclist = sortedByPoints[0];
    const mvpName = mvpCyclist?.ciclista || "Sin puntuador";
    const mvpPoints = mvpCyclist?.puntos || maxCyclistRacePoints || 0;
    const mvpTeam = mvpCyclist?.equipo || "";
    const totalPointsAwarded = (raceCyclists || []).reduce((acc: number, c: any) => acc + (c.puntos || 0), 0);
    const retiredCount = retiredCyclists?.length || 0;

    return {
      totalCyclistsCount,
      mvpName,
      mvpPoints,
      mvpTeam,
      totalPointsAwarded,
      retiredCount,
    };
  }, [raceCyclists, maxCyclistRacePoints, retiredCyclists]);

  return (
    <>
      {/* Race Stats Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <MetricKpiCard
          variant="blue"
          icon={Bike}
          title="Ciclistas con Puntos"
          value={statsOverview.totalCyclistsCount}
          unit="ciclistas"
          subtitle="En clasificaciones oficiales de carrera"
        />
        <MetricKpiCard
          variant="amber"
          icon={Award}
          title="Ciclista MVP"
          badge={statsOverview.mvpPoints > 0 ? `${statsOverview.mvpPoints} pts` : undefined}
          value={<span className="truncate block font-bold text-base sm:text-lg">{statsOverview.mvpName}</span>}
          subtitle={statsOverview.mvpTeam || "Mayor anotador individual"}
        />
        <MetricKpiCard
          variant="emerald"
          icon={Zap}
          title="Puntos Repartidos"
          value={statsOverview.totalPointsAwarded.toLocaleString()}
          unit="pts"
          subtitle="Etapas y clasificación general"
        />
        <MetricKpiCard
          variant={statsOverview.retiredCount > 0 ? "rose" : "neutral"}
          icon={UserX}
          title="Abandonos Registrados"
          value={statsOverview.retiredCount}
          unit="ciclistas"
          badge={statsOverview.retiredCount === 0 ? "Sin bajas" : `${statsOverview.retiredCount} DNF/DNS`}
          subtitle={statsOverview.retiredCount === 0 ? "Todos los participantes finalizaron" : "Corredores retirados o fuera de control"}
        />
      </div>

      <RaceCyclistsTable
        raceCyclists={raceCyclists}
        minCyclistRacePoints={minCyclistRacePoints}
        maxCyclistRacePoints={maxCyclistRacePoints}
        finalColumns={finalColumns}
        maxPointsByCol={maxCyclistPointsByCol}
        isExpanded={isCyclistsExpanded}
        setIsExpanded={setIsCyclistsExpanded}
        onCopyImage={handleCopyCyclists}
        isCopying={isCyclistsCopying}
        onDownloadImage={handleDownloadCyclists}
        tableRef={cyclistsTableRef}
      />

      <RaceStageBreakdown
        finalColumns={finalColumns}
        teamStagePoints={teamStagePoints}
        maxPointsByCol={maxPointsByCol}
        isExpanded={isStageExpanded}
        setIsExpanded={setIsStageExpanded}
        onCopyImage={handleCopyRaceBreakdownImage}
        isCopying={isRaceBreakdownCopying}
        onDownloadImage={handleDownloadRaceBreakdownImage}
        tableRef={raceBreakdownTableRef}
      />

      <RaceRetiredCyclists
        retiredCyclists={retiredCyclists}
        isExpanded={isRetiredExpanded}
        setIsExpanded={setIsRetiredExpanded}
        onCopyImage={handleCopyRetiredImage}
        isCopying={isRetiredCopying}
        onDownloadImage={handleDownloadRetiredImage}
        tableRef={retiredTableRef}
      />

      <RacePointsPerRound
        raceTeams={raceTeams}
        isExpanded={isPointsPerRoundExpanded}
        setIsExpanded={setIsPointsPerRoundExpanded}
        onCopyImage={handleCopyPointsPerRoundImage}
        isCopying={isPointsPerRoundCopying}
        onDownloadImage={handleDownloadPointsPerRoundImage}
        tableRef={pointsPerRoundTableRef}
      />

      <RaceDetailedBreakdown
        raceTeams={raceTeams}
        isExpanded={isDetailedBreakdownExpanded}
        setIsExpanded={setIsDetailedBreakdownExpanded}
        onCopyText={handleCopyDetailedBreakdownText}
        isTextCopying={isDetailedBreakdownTextCopying}
        onCopyImage={handleCopyDetailedBreakdownImage}
        isImageCopying={isDetailedBreakdownCopying}
        onDownloadImage={handleDownloadDetailedBreakdownImage}
        tableRef={detailedBreakdownRef}
      />
    </>
  );
};
