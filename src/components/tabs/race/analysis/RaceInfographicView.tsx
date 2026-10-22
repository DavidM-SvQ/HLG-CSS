import React, { useRef, useState } from "react";
import {
  Image,
  Copy,
  Download,
  Loader2,
  Layers,
  Calendar,
  Award,
  Crown,
  Flame,
  UserX,
  TrendingUp,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { domToDataUrl } from "modern-screenshot";
import { copyImageToClipboard } from "../../../../lib/clipboard";
import { StageWinnerSummaryItem, SortedRetiredTeamItem } from "./types";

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

export const RaceInfographicView: React.FC<RaceInfographicViewProps> = ({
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
}) => {
  const infographicRef = useRef<HTMLDivElement>(null);
  const [isCopyingInfographic, setIsCopyingInfographic] = useState(false);
  const [isDownloadingInfographic, setIsDownloadingInfographic] = useState(false);

  const handleCopyInfographic = async () => {
    if (!infographicRef.current || isCopyingInfographic) return;
    setIsCopyingInfographic(true);
    toast.info("Generando imagen de la infografía...");

    await new Promise((resolve) => setTimeout(resolve, 350));

    try {
      const el = infographicRef.current;
      const width = el.offsetWidth || 1000;
      const height = el.offsetHeight || 800;

      const dataUrl = await domToDataUrl(el, {
        scale: 2.5,
        backgroundColor: "#020617",
        style: { overflow: "visible" },
        width,
        height,
      });

      const blob = await (await fetch(dataUrl)).blob();
      const safeName = `infografia-${selectedRace.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      await copyImageToClipboard(Promise.resolve(blob), safeName);
    } catch (err) {
      console.error(err);
      toast.error("Error al copiar la infografía al portapapeles");
    } finally {
      setIsCopyingInfographic(false);
    }
  };

  const handleDownloadInfographic = async () => {
    if (!infographicRef.current || isDownloadingInfographic) return;
    setIsDownloadingInfographic(true);
    toast.info("Preparando descarga de infografía...");

    await new Promise((resolve) => setTimeout(resolve, 350));

    try {
      const el = infographicRef.current;
      const width = el.offsetWidth || 1000;
      const height = el.offsetHeight || 800;

      const dataUrl = await domToDataUrl(el, {
        scale: 2.5,
        backgroundColor: "#020617",
        style: { overflow: "visible" },
        width,
        height,
      });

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
  };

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
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-700 text-white font-bold rounded-xl text-xs transition shadow-sm cursor-pointer"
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
      <div className="w-full rounded-3xl border border-slate-200 shadow-md">
        <div
          id="race-infographic-export"
          ref={infographicRef}
          className="w-full bg-slate-950 text-slate-100 p-8 font-sans relative flex flex-col gap-6 select-none"
          style={{ minHeight: "650px" }}
        >
          {/* Background Decorative Accents */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />
          <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />

          {/* Header section */}
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-blue-400 text-[10px] font-bold uppercase tracking-widest">
                <Layers className="w-3.5 h-3.5" />
                Fantasy Cycling • Reporte Visual
              </div>
              <h1 className="text-3xl font-black text-white tracking-tight uppercase leading-none">
                {selectedRace}
              </h1>
              <p className="text-xs text-slate-400 font-medium">
                Análisis estadístico oficial y rendimiento de managers
              </p>
            </div>

            <div className="text-right flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full">
                <Calendar className="w-3 h-3 text-slate-400" />
                {new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}
              </div>
              {isFinished ? (
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-950 text-emerald-400 border border-emerald-800/50 px-2.5 py-0.5 rounded-full">
                  Carrera Finalizada
                </span>
              ) : (
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-950 text-amber-400 border border-amber-800/50 px-2.5 py-0.5 rounded-full animate-pulse">
                  Carrera en Curso
                </span>
              )}
            </div>
          </div>

          {/* Core Stats Row */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-slate-900/60 border border-slate-800/60 p-3 rounded-2xl text-center">
              <div className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">Puntos Totales</div>
              <div className="text-xl font-black text-white mt-0.5">{totalPointsAwarded}</div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800/60 p-3 rounded-2xl text-center">
              <div className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">Managers</div>
              <div className="text-xl font-black text-blue-400 mt-0.5">{totalTeams}</div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800/60 p-3 rounded-2xl text-center">
              <div className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">Media Puntos</div>
              <div className="text-xl font-black text-purple-400 mt-0.5">{avgPointsPerTeam}</div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800/60 p-3 rounded-2xl text-center">
              <div className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">Abandonos Totales</div>
              <div className="text-xl font-black text-red-500 mt-0.5">{retiredCyclists.length}</div>
            </div>
          </div>

          {/* Main Split Columns (Podium vs. Stars & Retires) */}
          <div className="grid grid-cols-12 gap-5 items-stretch">
            {/* Left side: Manager Battle & Podium (Col-span 7) */}
            <div className="col-span-7 bg-slate-900/40 border border-slate-800/50 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  {isFinished ? "Podio Oficial de Managers" : "Clasificación Provisional de la Carrera"}
                </h3>

                {/* CSS Visual Podium */}
                <div className="flex items-end justify-center gap-2 pt-4 pb-2">
                  {/* 2nd Place (Silver) */}
                  {runnerUpTeam ? (
                    <div className="flex flex-col items-center w-1/3">
                      <span
                        className="text-[10px] font-extrabold text-slate-300 mb-1 truncate w-full text-center"
                        title={getTeamLabel(runnerUpTeam)}
                      >
                        {getTeamLabel(runnerUpTeam)}
                      </span>
                      <span className="text-xs font-black text-slate-400 mb-2">
                        {runnerUpTeam.totalPoints || 0} pts
                      </span>
                      <div className="w-full h-24 bg-gradient-to-t from-slate-900 to-slate-800/80 border-t-2 border-slate-400 rounded-t-xl flex items-center justify-center shadow-lg">
                        <span className="text-lg font-black text-slate-400">2</span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-1/3" />
                  )}

                  {/* 1st Place (Gold) */}
                  {winnerTeam ? (
                    <div className="flex flex-col items-center w-1/3 z-10 scale-105">
                      <Crown className="w-5 h-5 text-amber-400 mb-1 filter drop-shadow-[0_0_8px_rgba(245,158,11,0.5)] animate-bounce" />
                      <span
                        className="text-xs font-black text-amber-400 truncate w-full text-center"
                        title={getTeamLabel(winnerTeam)}
                      >
                        {getTeamLabel(winnerTeam)}
                      </span>
                      <span className="text-sm font-black text-white mb-2">
                        {winnerTeam.totalPoints || 0} pts
                      </span>
                      <div className="w-full h-32 bg-gradient-to-t from-amber-950/40 via-slate-900 to-slate-800/95 border-t-4 border-amber-500 rounded-t-xl flex items-center justify-center shadow-2xl relative">
                        <span className="text-2xl font-black text-amber-500">1</span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-1/3" />
                  )}

                  {/* 3rd Place (Bronze) */}
                  {thirdPlaceTeam ? (
                    <div className="flex flex-col items-center w-1/3">
                      <span
                        className="text-[10px] font-extrabold text-amber-700 mb-1 truncate w-full text-center"
                        title={getTeamLabel(thirdPlaceTeam)}
                      >
                        {getTeamLabel(thirdPlaceTeam)}
                      </span>
                      <span className="text-xs font-black text-amber-600 mb-2">
                        {thirdPlaceTeam.totalPoints || 0} pts
                      </span>
                      <div className="w-full h-20 bg-gradient-to-t from-slate-900 to-slate-800/80 border-t-2 border-amber-700 rounded-t-xl flex items-center justify-center shadow-lg">
                        <span className="text-base font-black text-amber-700">3</span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-1/3" />
                  )}
                </div>
              </div>

              {/* Visual list for other managers */}
              {rankedTeams.length > 3 && (
                <div className="border-t border-slate-800/80 pt-4 mt-3">
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Resto de Clasificación:
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {rankedTeams.slice(3, 7).map((team: any, i: number) => (
                      <div
                        key={i}
                        className="flex items-center justify-between bg-slate-900/30 px-2.5 py-1.5 rounded-lg border border-slate-800/40"
                      >
                        <span className="text-slate-300 font-medium truncate max-w-[130px]">
                          {i + 4}º {getTeamLabel(team)}
                        </span>
                        <span className="font-bold text-slate-400">{team.totalPoints || 0} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right side: Star Cyclists (Col-span 5) */}
            <div className="col-span-5 flex flex-col gap-4">
              <div className="bg-slate-900/40 border border-slate-800/50 rounded-2xl p-4 flex-1">
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3.5 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-500" />
                  Estrellas de la Carrera
                </h3>

                {topCyclists.length > 0 ? (
                  <div className="space-y-3.5">
                    {topCyclists.slice(0, 5).map((c: any, i: number) => {
                      const maxPts = topCyclists[0]?.puntos || 1;
                      const percentage = Math.max(12, Math.round(((c.puntos || 0) / maxPts) * 100));

                      const name = c.ciclista || c.nombre || "N/A";
                      const rondaStr = c.ronda || "Libre";
                      const victoriasCount = c.victorias || 0;

                      const teamName = c.equipo || c.jugador || c.manager || "Libre";
                      const p = leaderboard?.find(
                        (pl: any) => pl.nombreEquipo === teamName || pl.jugador === teamName
                      );
                      const orderStr = p?.orden || c.orden;
                      const teamFormatted = orderStr ? `${teamName} [#${orderStr}]` : teamName;

                      return (
                        <div key={i} className="space-y-1">
                          <div className="flex items-start justify-between text-xs gap-3 w-full">
                            <div className="flex items-start gap-2 min-w-0 flex-1">
                              <span className="w-5 h-5 flex-shrink-0 flex items-center justify-center bg-slate-800 text-[10px] font-bold text-slate-400 rounded-full mt-0.5">
                                {i + 1}
                              </span>
                              <div className="flex-1 min-w-0">
                                <div className="font-bold text-slate-200 truncate" title={name}>
                                  {name} &lt;{rondaStr}&gt; - Victorias: {victoriasCount}
                                </div>
                                <div className="text-[11px] text-slate-300 font-semibold mt-0.5">
                                  {teamFormatted}
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-extrabold text-blue-400 whitespace-nowrap">
                                {c.puntos || 0} pts
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-1">
                            <div
                              className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 rounded-full"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-6 text-xs text-slate-500">
                    No hay datos de ciclistas disponibles.
                  </div>
                )}
              </div>

              {/* Mini-Bajas Block */}
              <div className="bg-slate-900/40 border border-slate-800/50 rounded-2xl p-4">
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
                  <UserX className="w-4 h-4 text-red-500" />
                  Abandonos
                </h3>
                {retiredCyclists.length > 0 ? (
                  <div className="space-y-1.5 max-h-[110px] overflow-hidden">
                    {sortedRetiredTeams.slice(0, 3).map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs bg-red-950/10 border border-red-900/20 px-2.5 py-1 rounded-lg"
                      >
                        <span className="text-slate-300 font-medium truncate max-w-[160px]">{item.team}</span>
                        <span className="font-bold text-red-400 bg-red-950 px-1.5 py-0.5 rounded text-[10px] border border-red-900/40">
                          {item.count}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-slate-500 text-xs py-2 text-center font-medium">
                    ¡Fila intacta! Ningún manager ha registrado bajas.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Advanced stats row */}
          <div className="grid grid-cols-12 gap-4">
            {/* Consistencia & Rachas */}
            <div className="col-span-12 md:col-span-7 bg-slate-900/40 border border-slate-800/50 rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  Consistencia y Rachas de Mánagers
                </h3>
                <div className="space-y-2.5">
                  <div className="flex justify-between items-start text-xs border-b border-slate-800/50 pb-1.5">
                    <span className="text-slate-400">Puntuó en todas:</span>
                    <span
                      className="font-extrabold text-right text-emerald-400 max-w-[280px] truncate"
                      title={teamsScoredAllStages.length > 0 ? teamsScoredAllStages.map((t) => getTeamLabel(t)).join(", ") : "Ninguno"}
                    >
                      {teamsScoredAllStages.length > 0
                        ? teamsScoredAllStages.map((t) => getTeamLabel(t)).join(", ")
                        : "Ninguno"}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs border-b border-slate-800/50 pb-1.5">
                    <span className="text-slate-400">Mayor racha sumando:</span>
                    <span
                      className="font-extrabold text-blue-400 text-right truncate max-w-[280px]"
                      title={maxStreakVal > 0 ? `${teamsWithMaxStreak.map((t) => getTeamLabel(t)).join(", ")} (${maxStreakVal} etapas de racha)` : "N/A"}
                    >
                      {maxStreakVal > 0
                        ? `${teamsWithMaxStreak.map((t) => getTeamLabel(t)).join(", ")} (${maxStreakVal} etapas de racha)`
                        : "N/A"}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs border-b border-slate-800/50 pb-1.5">
                    <span className="text-slate-400">Mayor racha actual:</span>
                    <span
                      className="font-extrabold text-cyan-400 text-right truncate max-w-[280px]"
                      title={maxActiveStreakVal > 0 ? `${teamsWithMaxActiveStreak.map((t) => getTeamLabel(t)).join(", ")} (${maxActiveStreakVal} etapas seguidas)` : "Ninguna"}
                    >
                      {maxActiveStreakVal > 0
                        ? `${teamsWithMaxActiveStreak.map((t) => getTeamLabel(t)).join(", ")} (${maxActiveStreakVal} etapas seguidas)`
                        : "Ninguna"}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs border-b border-slate-800/50 pb-1.5">
                    <span className="text-slate-400">Sin puntuar jamás:</span>
                    <span
                      className="font-extrabold text-red-400 text-right max-w-[280px] truncate"
                      title={teamsNeverScored.length > 0 ? teamsNeverScored.map((t) => getTeamLabel(t)).join(", ") : "Ninguno"}
                    >
                      {teamsNeverScored.length > 0
                        ? teamsNeverScored.map((t) => getTeamLabel(t)).join(", ")
                        : "Ninguno"}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Mayor sequía actual:</span>
                    <span
                      className="font-extrabold text-amber-500 text-right truncate max-w-[280px]"
                      title={maxDroughtVal > 0 ? `${teamsWithMaxDrought.map((t) => getTeamLabel(t)).join(", ")} (${maxDroughtVal} etapas de sequía)` : "Ninguna"}
                    >
                      {maxDroughtVal > 0
                        ? `${teamsWithMaxDrought.map((t) => getTeamLabel(t)).join(", ")} (${maxDroughtVal} etapas de sequía)`
                        : "Ninguna"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Rentabilidad del Draft */}
            <div className="col-span-12 md:col-span-5 bg-slate-900/40 border border-slate-800/50 rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-purple-400" />
                  Rentabilidad de Fichajes (Draft)
                </h3>
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="text-[9px] font-bold text-purple-400 uppercase tracking-widest">
                      Chollo del Draft (R. Tardía / Libre):
                    </div>
                    {lateDraftHighScores.length > 0 && lateDraftHighScores.filter((c) => c.puntos > 0).length > 0 ? (() => {
                      const c = lateDraftHighScores.filter((cd) => cd.puntos > 0)[0];
                      const name = c.nombre || c.ciclista || "N/A";
                      const rondaStr = c.ronda || "Libre";
                      const teamName = c.equipo || c.jugador || c.manager || "Libre";
                      const p = leaderboard?.find(
                        (pl: any) => pl.nombreEquipo === teamName || pl.jugador === teamName
                      );
                      const orderStr = p?.orden || c.orden;
                      const teamFormatted = orderStr ? `${teamName} [#${orderStr}]` : teamName;
                      return (
                        <div className="flex items-center justify-between text-xs bg-purple-950/20 border border-purple-900/30 px-2.5 py-1.5 rounded-xl">
                          <div className="min-w-0 flex-1 pr-2">
                            <div className="font-bold text-slate-200 truncate">
                              {name} &lt;{rondaStr}&gt;
                            </div>
                            <div className="text-[11px] text-slate-300 font-semibold mt-0.5 truncate">
                              {teamFormatted}
                            </div>
                          </div>
                          <span className="font-black text-purple-400 shrink-0">+{c.puntos} pts</span>
                        </div>
                      );
                    })() : (
                      <div className="text-[10px] text-slate-500 italic">No hay registros</div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="text-[9px] font-bold text-red-400 uppercase tracking-widest">
                      Bajo Retorno de Inversión (Rondas 1-3):
                    </div>
                    {earlyDraftLowScores.length > 0 ? (() => {
                      const c = earlyDraftLowScores[0];
                      const name = c.nombre || c.ciclista || "N/A";
                      const rondaStr = c.ronda || "Libre";
                      const teamName = c.equipo || c.jugador || c.manager || "Libre";
                      const p = leaderboard?.find(
                        (pl: any) => pl.nombreEquipo === teamName || pl.jugador === teamName
                      );
                      const orderStr = p?.orden || c.orden;
                      const teamFormatted = orderStr ? `${teamName} [#${orderStr}]` : teamName;
                      return (
                        <div className="flex items-center justify-between text-xs bg-red-950/20 border border-red-900/30 px-2.5 py-1.5 rounded-xl">
                          <div className="min-w-0 flex-1 pr-2">
                            <div className="font-bold text-slate-200 truncate">
                              {name} &lt;{rondaStr}&gt;
                            </div>
                            <div className="text-[11px] text-slate-300 font-semibold mt-0.5 truncate">
                              {teamFormatted}
                            </div>
                          </div>
                          <span className="font-black text-red-400 shrink-0">{c.puntos || 0} pts</span>
                        </div>
                      );
                    })() : (
                      <div className="text-[10px] text-slate-500 italic">No hay registros</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Ganadores de etapas e hitos */}
          {stageWinnerSummary.length > 0 && (() => {
            const stageWinsByTeamMap: Record<
              string,
              { teamObj: any; label: string; count: number; wins: string[] }
            > = {};
            stageWinnerSummary.forEach((s) => {
              if (s.winnerTeamObj) {
                const label = getTeamLabel(s.winnerTeamObj);
                if (!stageWinsByTeamMap[label]) {
                  stageWinsByTeamMap[label] = { teamObj: s.winnerTeamObj, label, count: 0, wins: [] };
                }
                stageWinsByTeamMap[label].count += 1;
                stageWinsByTeamMap[label].wins.push(s.colName);
              }
            });

            const sortedStageWins = Object.values(stageWinsByTeamMap).sort((a, b) => b.count - a.count);

            return (
              <div className="bg-slate-900/20 border border-slate-800/40 rounded-2xl p-4">
                <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-500" />
                  Ganadores de etapas e hitos
                </h3>

                <div className="space-y-1.5 mb-6">
                  {sortedStageWins.map((item, idx) => {
                    const maxWins = sortedStageWins[0]?.count || 1;
                    const pct = Math.max(10, Math.round((item.count / maxWins) * 100));
                    return (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-[9px] font-bold text-slate-300 w-24 truncate" title={item.label}>
                          {item.label}
                        </span>
                        <div className="flex-1 h-3.5 bg-slate-950 rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-yellow-600 to-yellow-400 rounded-sm flex items-center px-1"
                            style={{ width: `${pct}%` }}
                          >
                            <span className="text-[8px] font-black text-slate-900 leading-none">
                              {item.count}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 border-b border-slate-800/50 pb-1.5 mt-6">
                  Desglose por Etapa
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
                  {stageWinnerSummary.map((s, i) => (
                    <div
                      key={i}
                      className="flex flex-col justify-between bg-slate-950/40 border border-slate-800/50 rounded-lg p-2 relative overflow-hidden group hover:border-slate-700/50 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-black text-slate-200 pr-1 whitespace-normal break-words">
                          {s.colName}
                        </span>
                        <span className="text-[9px] font-bold text-yellow-500 shrink-0 bg-yellow-500/10 px-1 rounded">
                          {s.maxPoints} pts
                        </span>
                      </div>
                      <div className="text-[9px] text-slate-300 font-semibold flex items-center gap-1 mb-1.5 whitespace-normal break-words">
                        <Crown className="w-2.5 h-2.5 text-yellow-500/70 shrink-0" />
                        <span className="whitespace-normal break-words">{s.winnerTeam}</span>
                      </div>
                      {s.topCyclistName ? (
                        <div className="text-[8px] text-slate-400 flex flex-col gap-0.5 border-t border-slate-800/60 pt-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-slate-300 whitespace-normal break-words" title={s.topCyclistName}>
                              {s.topCyclistName}
                            </span>
                            <span className="font-mono text-[8px] text-slate-500 shrink-0">
                              {s.topCyclistPoints} pts
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[8px] text-slate-600 italic border-t border-slate-800/60 pt-1.5">
                          Sin datos
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Footer Watermark */}
          <div className="flex items-center justify-between border-t border-slate-800/60 pt-4 text-[9px] text-slate-500 font-medium">
            <div>Generado dinámicamente con AI Studio Fantasy Cycling</div>
            <div className="font-mono text-slate-600">ID: {selectedRace.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-report</div>
          </div>
        </div>
      </div>
    </div>
  );
};
