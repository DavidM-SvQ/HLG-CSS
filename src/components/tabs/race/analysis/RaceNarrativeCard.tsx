import React from "react";
import {
  ChevronRight,
  Layers,
  Flame,
  Zap,
  UserX,
  ShieldAlert,
  Crown,
} from "lucide-react";
import { StageWinnerSummaryItem } from "./types";

export interface RaceNarrativeCardProps {
  isFinished: boolean;
  winnerTeam: any;
  runnerUpTeam: any;
  thirdPlaceTeam: any;
  finalColumns: any[];
  stageWinnerSummary: StageWinnerSummaryItem[];
  stageCols: any[];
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
  retiredCyclists: any[];
  mostRetiredTeam: string;
  mostRetiredCount: number;
  getTeamLabel: (t: any) => string;
  getCyclistLabel: (c: any) => string;
}

export const RaceNarrativeCard: React.FC<RaceNarrativeCardProps> = ({
  isFinished,
  winnerTeam,
  runnerUpTeam,
  thirdPlaceTeam,
  finalColumns,
  stageWinnerSummary,
  stageCols,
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
  retiredCyclists,
  mostRetiredTeam,
  mostRetiredCount,
  getTeamLabel,
  getCyclistLabel,
}) => {
  return (
    <div className="lg:col-span-8 space-y-6">
      {/* Classification Summary */}
      <div className="space-y-2">
        <h4 className="text-base font-bold text-neutral-800 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-600" />
          {isFinished ? "Clasificación de Equipos & Batalla de Managers" : "Clasificación Provisional & Batalla de Managers"}
        </h4>
        <div className="text-neutral-600 text-sm leading-relaxed space-y-3">
          {isFinished ? (
            <p>
              La victoria de la carrera se la adjudica el manager de <strong className="text-neutral-950">{getTeamLabel(winnerTeam)}</strong> logrando un imponente puntaje acumulado de <strong className="text-neutral-950">{winnerTeam?.totalPoints || 0} puntos</strong>. 
              {runnerUpTeam && (
                <span>
                  {" "}Superando a <strong className="text-neutral-950">{getTeamLabel(runnerUpTeam)}</strong> (quien finaliza en segundo lugar con {runnerUpTeam.totalPoints} puntos) por una diferencia de <strong className="text-blue-600 font-bold">{winnerTeam.totalPoints - runnerUpTeam.totalPoints} puntos</strong>, marcando el ritmo estratégico de este reporte.
                </span>
              )}
              {thirdPlaceTeam && (
                <span>
                  {" "}Completando el podio se sitúa <strong className="text-neutral-950">{getTeamLabel(thirdPlaceTeam)}</strong> con {thirdPlaceTeam.totalPoints} puntos.
                </span>
              )}
            </p>
          ) : (
            <p>
              La carrera se encuentra actualmente <strong className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full text-xs font-bold border border-amber-200/50 inline-block align-middle">En Curso</strong>. 
              Lidera provisionalmente la clasificación el manager de <strong className="text-neutral-950">{getTeamLabel(winnerTeam)}</strong> con un puntaje acumulado de <strong className="text-neutral-950">{winnerTeam?.totalPoints || 0} puntos</strong>.
              {runnerUpTeam && (
                <span>
                  {" "}Seguido muy de cerca por <strong className="text-neutral-950">{getTeamLabel(runnerUpTeam)}</strong> (quien marcha en segundo lugar con {runnerUpTeam.totalPoints} puntos) con una diferencia provisional de <strong className="text-blue-600 font-bold">{winnerTeam.totalPoints - runnerUpTeam.totalPoints} puntos</strong>.
                </span>
              )}
              {thirdPlaceTeam && (
                <span>
                  {" "}En tercera posición provisional se encuentra <strong className="text-neutral-950">{getTeamLabel(thirdPlaceTeam)}</strong> con {thirdPlaceTeam.totalPoints} puntos.
                </span>
              )}
            </p>
          )}
          <p>
            El rendimiento de los líderes se sustenta en su alta efectividad y en esquivar con éxito las temidas caídas y descalificaciones. Los managers del podio demostraron una soberbia composición de filas en este evento.
          </p>
        </div>
      </div>

      {/* Stage & Concept Summary */}
      <div className="space-y-2">
        <h4 className="text-base font-bold text-neutral-800 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          Clasificación por Etapas y Conceptos Especiales
        </h4>
        <div className="text-neutral-600 text-sm leading-relaxed space-y-3">
          <p>
            Un pilar clave para el desenlace ha sido el reparto de puntos a través de las diferentes etapas y conceptos puntuados en este reporte ({finalColumns.length} columnas en total). 
            {stageWinnerSummary.length > 0 ? (
              <span> Los managers que lograron copar los máximos puntajes individuales de cada columna aceleraron notablemente sus opciones. Por ejemplo:</span>
            ) : (
              <span> No se registran picos aislados dominantes en este reparto, mostrando un comportamiento muy coral.</span>
            )}
          </p>
          {stageWinnerSummary.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
              {stageWinnerSummary.slice(0, 4).map((s, i) => (
                <div key={i} className="bg-neutral-50 border border-neutral-100 p-3 rounded-xl flex items-start gap-2.5 text-xs">
                  <ChevronRight className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold text-neutral-800 block truncate">{s.colName}</span>
                    <span className="text-neutral-500 block">Máximo: <strong className="text-neutral-700">{s.maxPoints} pts</strong></span>
                    <span className="text-neutral-400 block truncate text-xs">Logrado por: {s.winnerTeam}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Consistencia & Rachas de Mánagers */}
      <div className="space-y-2">
        <h4 className="text-base font-bold text-neutral-800 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Consistencia & Rachas de Mánagers (Etapas)
        </h4>
        <div className="text-neutral-600 text-sm leading-relaxed space-y-3">
          <p>
            La regularidad en todas las etapas marca la diferencia entre un gran estratega y la mediocridad. Al analizar las puntuaciones obtenidas en las {stageCols.length} etapas disputadas de este reporte, observamos patrones de consistencia muy definidos:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-2">
            {/* Puntuó en todas */}
            <div className="bg-emerald-50/40 border border-emerald-100 p-3 rounded-xl text-xs space-y-1">
              <div className="font-extrabold text-emerald-800 flex items-center gap-1 uppercase tracking-wider text-[9px]">
                <Layers className="w-3 h-3 text-emerald-600" />
                Puntuó en Todas
              </div>
              <div
                className="text-neutral-800 font-bold mt-1 text-xs truncate"
                title={teamsScoredAllStages.length > 0 ? teamsScoredAllStages.map((t) => getTeamLabel(t)).join(", ") : "Ninguno"}
              >
                {teamsScoredAllStages.length > 0 ? (
                  teamsScoredAllStages.map((t) => getTeamLabel(t)).join(", ")
                ) : (
                  <span className="text-neutral-500 font-medium">Ninguno</span>
                )}
              </div>
              <p className="text-neutral-500 text-[9px] leading-tight mt-0.5">Suma puntos en todas las etapas disputadas.</p>
            </div>

            {/* Mayor racha sumando */}
            <div className="bg-blue-50/40 border border-blue-100 p-3 rounded-xl text-xs space-y-1">
              <div className="font-extrabold text-blue-800 flex items-center gap-1 uppercase tracking-wider text-[9px]">
                <Flame className="w-3 h-3 text-blue-600" />
                Mayor Racha Sumando
              </div>
              <div
                className="text-neutral-800 font-bold mt-1 text-xs truncate"
                title={maxStreakVal > 0 ? `${teamsWithMaxStreak.map((t) => getTeamLabel(t)).join(", ")} (${maxStreakVal} et.)` : "N/A"}
              >
                {maxStreakVal > 0 ? (
                  <span>
                    {teamsWithMaxStreak.map((t) => getTeamLabel(t)).join(", ")}{" "}
                    <span className="text-[10px] font-normal text-blue-600">({maxStreakVal} et.)</span>
                  </span>
                ) : (
                  <span className="text-neutral-500 font-medium">N/A</span>
                )}
              </div>
              <p className="text-neutral-500 text-[9px] leading-tight mt-0.5">Racha histórica consecutiva sumando puntos.</p>
            </div>

            {/* Mayor racha actual */}
            <div className="bg-cyan-50/40 border border-cyan-100 p-3 rounded-xl text-xs space-y-1">
              <div className="font-extrabold text-cyan-800 flex items-center gap-1 uppercase tracking-wider text-[9px]">
                <Zap className="w-3 h-3 text-cyan-600" />
                Mayor Racha Actual
              </div>
              <div
                className="text-neutral-800 font-bold mt-1 text-xs truncate"
                title={maxActiveStreakVal > 0 ? `${teamsWithMaxActiveStreak.map((t) => getTeamLabel(t)).join(", ")} (${maxActiveStreakVal} et.)` : "Ninguna"}
              >
                {maxActiveStreakVal > 0 ? (
                  <span>
                    {teamsWithMaxActiveStreak.map((t) => getTeamLabel(t)).join(", ")}{" "}
                    <span className="text-[10px] font-normal text-cyan-600">({maxActiveStreakVal} et.)</span>
                  </span>
                ) : (
                  <span className="text-neutral-500 font-medium">Ninguna</span>
                )}
              </div>
              <p className="text-neutral-500 text-[9px] leading-tight mt-0.5">Racha consecutiva sumando puntos activa hasta hoy.</p>
            </div>

            {/* Sin puntuar jamás */}
            <div className="bg-red-50/40 border border-red-100 p-3 rounded-xl text-xs space-y-1">
              <div className="font-extrabold text-red-800 flex items-center gap-1 uppercase tracking-wider text-[9px]">
                <UserX className="w-3 h-3 text-red-600" />
                Sin Puntuar Jamás
              </div>
              <div
                className="text-neutral-800 font-bold mt-1 text-xs truncate"
                title={teamsNeverScored.length > 0 ? teamsNeverScored.map((t) => getTeamLabel(t)).join(", ") : "Ninguno"}
              >
                {teamsNeverScored.length > 0 ? (
                  teamsNeverScored.map((t) => getTeamLabel(t)).join(", ")
                ) : (
                  <span className="text-neutral-500 font-medium">Ninguno</span>
                )}
              </div>
              <p className="text-neutral-500 text-[9px] leading-tight mt-0.5">Mánagers que no han puntuado en ninguna de las etapas.</p>
            </div>

            {/* Mayor sequía actual */}
            <div className="bg-amber-50/40 border border-amber-100 p-3 rounded-xl text-xs space-y-1">
              <div className="font-extrabold text-amber-800 flex items-center gap-1 uppercase tracking-wider text-[9px]">
                <ShieldAlert className="w-3 h-3 text-amber-600" />
                Mayor Sequía Actual
              </div>
              <div
                className="text-neutral-800 font-bold mt-1 text-xs truncate"
                title={maxDroughtVal > 0 ? `${teamsWithMaxDrought.map((t) => getTeamLabel(t)).join(", ")} (${maxDroughtVal} et.)` : "Ninguna"}
              >
                {maxDroughtVal > 0 ? (
                  <span>
                    {teamsWithMaxDrought.map((t) => getTeamLabel(t)).join(", ")}{" "}
                    <span className="text-[10px] font-normal text-amber-600">({maxDroughtVal} et.)</span>
                  </span>
                ) : (
                  <span className="text-neutral-500 font-medium">Ninguna</span>
                )}
              </div>
              <p className="text-neutral-500 text-[9px] leading-tight mt-0.5">Etapas consecutivas sin sumar activas hoy (excluye sin puntuar).</p>
            </div>
          </div>
        </div>
      </div>

      {/* Rendimiento del Draft: Aciertos y Decepciones */}
      <div className="space-y-2">
        <h4 className="text-base font-bold text-neutral-800 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-purple-500" />
          Rendimiento del Draft: Aciertos de Oro vs. Bajo Retorno
        </h4>
        <div className="text-neutral-600 text-sm leading-relaxed space-y-3">
          <p>
            El draft define el éxito en el fantasy. Analizamos los aciertos de bajo coste (chollos) y las elecciones tempranas de rondas altas que no han devuelto el rendimiento esperado en esta carrera:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
            {/* Chollos */}
            <div className="bg-purple-50/30 border border-purple-100 p-4 rounded-2xl text-xs space-y-2">
              <div className="font-extrabold text-purple-800 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                <Crown className="w-3.5 h-3.5 text-purple-600" />
                Chollos del Draft (Rondas 6+ o Libres)
              </div>
              {lateDraftHighScores.length > 0 && lateDraftHighScores.filter((c) => c.puntos > 0).length > 0 ? (
                <div className="space-y-2">
                  {lateDraftHighScores
                    .filter((c) => c.puntos > 0)
                    .slice(0, 3)
                    .map((c: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between bg-white border border-purple-100/50 p-2 rounded-xl shadow-sm"
                      >
                        <div className="truncate pr-2">
                          <span className="font-bold text-neutral-800 block truncate" title={getCyclistLabel(c)}>
                            {getCyclistLabel(c)}
                          </span>
                        </div>
                        <span className="font-black text-purple-700 bg-purple-50 px-2 py-1 rounded text-xs shrink-0">
                          +{c.puntos} pts
                        </span>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="text-neutral-500 text-center py-4">No se registran chollos puntuando en este rango.</div>
              )}
              <p className="text-neutral-500 text-[10px] leading-tight">Ciclistas elegidos tarde que aportan gran volumen de puntos.</p>
            </div>

            {/* Fiascos */}
            <div className="bg-red-50/10 border border-red-100/50 p-4 rounded-2xl text-xs space-y-2">
              <div className="font-extrabold text-red-800 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                <UserX className="w-3.5 h-3.5 text-red-600" />
                Bajo Retorno de Inversión (Rondas 1-3)
              </div>
              {earlyDraftLowScores.length > 0 ? (
                <div className="space-y-2">
                  {earlyDraftLowScores.slice(0, 3).map((c: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-white border border-red-100/40 p-2 rounded-xl shadow-sm"
                    >
                      <div className="truncate pr-2">
                        <span className="font-bold text-neutral-800 block truncate" title={getCyclistLabel(c)}>
                          {getCyclistLabel(c)}
                        </span>
                      </div>
                      <span className="font-black text-red-600 bg-red-50 px-2 py-1 rounded text-xs shrink-0">
                        {c.puntos || 0} pts
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-neutral-500 text-center py-4">No se registran elecciones en rondas 1-3.</div>
              )}
              <p className="text-neutral-500 text-[10px] leading-tight">Ciclistas estrella seleccionados temprano que no sumaron o aportaron un puntaje bajo.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Retired Riders Impact */}
      <div className="space-y-2">
        <h4 className="text-base font-bold text-neutral-800 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-500" />
          Impacto Crítico de los Ciclistas Retirados
        </h4>
        <div className="text-neutral-600 text-sm leading-relaxed space-y-3">
          {retiredCyclists.length > 0 ? (
            <>
              <p>
                Un total de <strong className="text-red-600 font-bold">{retiredCyclists.length} corredores</strong> se vieron forzados a abandonar el pelotón debido a percances, enfermedades o fuera de control (status {Array.from(new Set(retiredCyclists.map((c: any) => c.status))).join(", ")}). 
                Estos incidentes debilitaron profundamente la estructura táctica de varias plantillas.
              </p>
              <p>
                El equipo más mermado en profundidad de plantel fue <strong className="text-neutral-900">{mostRetiredTeam}</strong>, registrando <strong className="text-red-600 font-bold">{mostRetiredCount} bajas</strong> en este reporte. 
                Este escenario de desgaste resulta devastador para la consistencia y exigirá movimientos ágiles en futuros drafts o planificaciones.
              </p>
            </>
          ) : (
            <p>
              ¡Excelente noticia para el pelotón! No se ha registrado ningún ciclista retirado (DNF/DNS/DSQ) entre los corredores elegidos por los managers en este reporte. La carrera transcurrió de forma limpia permitiendo a todas las plantillas exprimir sus recursos a pleno rendimiento de principio a fin.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
