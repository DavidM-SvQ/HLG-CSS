import React, { useRef, useState, useCallback } from "react";
import { Image, Copy, Download, Loader2, Layers, Calendar } from "lucide-react";
import { toast } from "sonner";
import { domToDataUrl } from "modern-screenshot";
import { copyImageToClipboard } from "../../../../lib/clipboard";
import { StageWinnerSummaryItem, SortedRetiredTeamItem } from "./types";
import { InfographicPodiumCard } from "./infographic/InfographicPodiumCard";
import { InfographicStarsCard } from "./infographic/InfographicStarsCard";
import { InfographicStreaksAndDraftRow } from "./infographic/InfographicStreaksAndDraftRow";
import { InfographicStageWinnersSection } from "./infographic/InfographicStageWinnersSection";
import { useTheme } from "../../../../lib/theme/ThemeContext";

export interface RaceInfographicViewProps {
  selectedRace: string;
  isFinished: boolean;
  totalPointsAwarded: number;
  totalTeams: number;
  avgPointsPerTeam: number;
  winnerTeam: any;
  runnerUpTeam: any;
  thirdPlaceTeam: any;
  rankedTeams: any[];
  topCyclists: any[];
  retiredCyclists: any[];
  sortedRetiredTeams: SortedRetiredTeamItem[];
  teamsScoredAllStages: any[];
  teamsWithMaxStreak: any[];
  maxStreakVal: number;
  teamsWithMaxActiveStreak: any[];
  maxActiveStreakVal: number;
  teamsNeverScored: any[];
  teamsWithMaxDrought: any[];
  maxDroughtVal: number;
  lateDraftHighScores: any[];
  earlyDraftLowScores: any[];
  stageWinnerSummary: StageWinnerSummaryItem[];
  leaderboard?: any[];
  getTeamLabel: (t: any) => string;
}

export const RaceInfographicView: React.FC<RaceInfographicViewProps> = React.memo(function RaceInfographicView({
  selectedRace,
  isFinished,
  totalPointsAwarded,
  totalTeams,
  avgPointsPerTeam,
  winnerTeam,
  runnerUpTeam,
  thirdPlaceTeam,
  rankedTeams,
  topCyclists,
  retiredCyclists,
  sortedRetiredTeams,
  teamsScoredAllStages,
  teamsWithMaxStreak,
  maxStreakVal,
  teamsWithMaxActiveStreak,
  maxActiveStreakVal,
  teamsNeverScored,
  teamsWithMaxDrought,
  maxDroughtVal,
  lateDraftHighScores,
  earlyDraftLowScores,
  stageWinnerSummary,
  leaderboard,
  getTeamLabel,
}) {
  const { isDark } = useTheme();
  const infographicRef = useRef<HTMLDivElement>(null);
  const [isCopyingInfographic, setIsCopyingInfographic] = useState(false);
  const [isDownloadingInfographic, setIsDownloadingInfographic] = useState(false);

  const captureInfographicDataUrl = useCallback(async () => {
    const el = infographicRef.current;
    if (!el) return null;
    await new Promise((resolve) => setTimeout(resolve, 350));
    const width = el.offsetWidth || 1000;
    const height = el.offsetHeight || 800;
    return domToDataUrl(el, {
      scale: 2.5,
      backgroundColor: isDark ? "#121418" : "#ffffff",
      style: { overflow: "visible" },
      width,
      height,
    });
  }, [isDark]);

  const handleCopyInfographic = useCallback(async () => {
    if (!infographicRef.current || isCopyingInfographic) return;
    setIsCopyingInfographic(true);
    toast.info("Generando imagen de la infografía...");

    try {
      const dataUrl = await captureInfographicDataUrl();
      if (!dataUrl) return;
      const blob = await (await fetch(dataUrl)).blob();
      const safeName = `infografia-${selectedRace.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      await copyImageToClipboard(Promise.resolve(blob), safeName);
    } catch (err) {
      console.error(err);
      toast.error("Error al copiar la infografía al portapapeles");
    } finally {
      setIsCopyingInfographic(false);
    }
  }, [isCopyingInfographic, captureInfographicDataUrl, selectedRace]);

  const handleDownloadInfographic = useCallback(async () => {
    if (!infographicRef.current || isDownloadingInfographic) return;
    setIsDownloadingInfographic(true);
    toast.info("Preparando descarga de infografía...");

    try {
      const dataUrl = await captureInfographicDataUrl();
      if (!dataUrl) return;
      const link = document.createElement("a");
      link.download = `infografia-${selectedRace.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Infografía descargada correctamente como PNG");
    } catch (err) {
      console.error(err);
      toast.error("Error al descargar la infografía");
    } finally {
      setIsDownloadingInfographic(false);
    }
  }, [isDownloadingInfographic, captureInfographicDataUrl, selectedRace]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 border border-slate-200/80 p-4 rounded-2xl">
        <div className="text-left">
          <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <Image className="w-4 h-4 text-purple-600" />
            Infografía de Rendimiento Visual
          </h4>
          <p className="text-xs text-slate-500 mt-0.5 max-w-xl">
            Póster de estadísticas de alta resolución optimizado para compartir en redes sociales y grupos de la liga.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleCopyInfographic}
            disabled={isCopyingInfographic}
            className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white font-bold rounded-xl text-xs transition shadow-sm cursor-pointer"
          >
            {isCopyingInfographic ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {isCopyingInfographic ? "Generando..." : "Copiar Imagen"}
          </button>
          <button
            onClick={handleDownloadInfographic}
            disabled={isDownloadingInfographic}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-amber-400 dark:hover:bg-amber-300 disabled:bg-slate-400 dark:disabled:bg-amber-400/50 text-white dark:text-slate-950 font-bold rounded-xl text-xs transition shadow-sm cursor-pointer"
          >
            {isDownloadingInfographic ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            {isDownloadingInfographic ? "Descargando..." : "Descargar PNG"}
          </button>
        </div>
      </div>

      {/* Infographic Container */}
      <div className="w-full rounded-3xl border border-slate-200 dark:border-[#2f3644] shadow-md overflow-hidden">
        <div
          id="race-infographic-export"
          ref={infographicRef}
          className="w-full bg-white dark:bg-[#121418] text-slate-900 dark:text-slate-100 p-6 sm:p-8 font-sans relative flex flex-col gap-6 select-none"
          style={{ minHeight: "650px" }}
        >
          {/* Background Decorative Accents */}
          <div className="cycling-jersey-stripe absolute top-0 left-0 right-0 h-1" />
          <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-blue-500/8 dark:bg-blue-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full bg-amber-500/8 dark:bg-purple-500/10 blur-3xl pointer-events-none" />

          {/* Header section */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-[#2f3644] pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-blue-600 dark:text-amber-400 text-[10px] font-bold uppercase tracking-widest">
                <Layers className="w-3.5 h-3.5" />
                Fantasy Ciclismo HLG • Reporte Visual
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight uppercase leading-none">
                {selectedRace}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Análisis estadístico oficial y rendimiento de managers
              </p>
            </div>

            <div className="text-right flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-600 dark:text-slate-300 font-mono bg-slate-100 dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] px-2.5 py-1 rounded-full">
                <Calendar className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                {new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}
              </div>
              {isFinished ? (
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35 px-2.5 py-0.5 rounded-full">
                  Carrera Finalizada
                </span>
              ) : (
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/35 px-2.5 py-0.5 rounded-full animate-pulse">
                  Carrera en Curso
                </span>
              )}
            </div>
          </div>

          {/* Core Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-slate-50 dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] p-3 rounded-2xl text-center">
              <div className="text-slate-500 dark:text-slate-400 text-[9px] font-bold uppercase tracking-wider">Puntos Totales</div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">{totalPointsAwarded}</div>
            </div>
            <div className="bg-slate-50 dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] p-3 rounded-2xl text-center">
              <div className="text-slate-500 dark:text-slate-400 text-[9px] font-bold uppercase tracking-wider">Managers</div>
              <div className="text-xl font-black text-blue-600 dark:text-sky-400 mt-0.5 tabular-nums">{totalTeams}</div>
            </div>
            <div className="bg-slate-50 dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] p-3 rounded-2xl text-center">
              <div className="text-slate-500 dark:text-slate-400 text-[9px] font-bold uppercase tracking-wider">Media Puntos</div>
              <div className="text-xl font-black text-purple-600 dark:text-purple-400 mt-0.5 tabular-nums">{avgPointsPerTeam}</div>
            </div>
            <div className="bg-slate-50 dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] p-3 rounded-2xl text-center">
              <div className="text-slate-500 dark:text-slate-400 text-[9px] font-bold uppercase tracking-wider">Abandonos Totales</div>
              <div className="text-xl font-black text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums">{retiredCyclists.length}</div>
            </div>
          </div>

          {/* Main Split Columns (Podium vs. Stars & Retires) */}
          <div className="grid grid-cols-12 gap-5 items-stretch">
            <InfographicPodiumCard
              isFinished={isFinished}
              winnerTeam={winnerTeam}
              runnerUpTeam={runnerUpTeam}
              thirdPlaceTeam={thirdPlaceTeam}
              rankedTeams={rankedTeams}
              getTeamLabel={getTeamLabel}
            />
            <InfographicStarsCard
              topCyclists={topCyclists}
              retiredCyclists={retiredCyclists}
              sortedRetiredTeams={sortedRetiredTeams}
              leaderboard={leaderboard}
            />
          </div>

          <InfographicStreaksAndDraftRow
            teamsScoredAllStages={teamsScoredAllStages}
            teamsWithMaxStreak={teamsWithMaxStreak}
            maxStreakVal={maxStreakVal}
            teamsWithMaxActiveStreak={teamsWithMaxActiveStreak}
            maxActiveStreakVal={maxActiveStreakVal}
            teamsNeverScored={teamsNeverScored}
            teamsWithMaxDrought={teamsWithMaxDrought}
            maxDroughtVal={maxDroughtVal}
            lateDraftHighScores={lateDraftHighScores}
            earlyDraftLowScores={earlyDraftLowScores}
            leaderboard={leaderboard}
            getTeamLabel={getTeamLabel}
          />

          <InfographicStageWinnersSection
            stageWinnerSummary={stageWinnerSummary}
            getTeamLabel={getTeamLabel}
          />

          {/* Footer Watermark */}
          <div className="flex items-center justify-between border-t border-slate-200 dark:border-[#2f3644] pt-4 text-[9px] text-slate-500 dark:text-slate-400 font-medium">
            <div>Generado dinámicamente con Fantasy Ciclismo HLG</div>
            <div className="font-mono text-slate-400 dark:text-slate-500">
              ID: {selectedRace.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-report
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
