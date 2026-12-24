import React, { useCallback } from "react";
import { useDataStore } from "../../../../lib/stores/useDataStore";
import { AiNarrativeSection } from "../../../ai/AiNarrativeSection";
import {
  generateAiChronicle,
  type AiNarrativeTone,
} from "../../../../lib/ai/narrativeCache";
import type { StageWinnerSummaryItem, SortedRetiredTeamItem } from "./types";

export interface RaceAiChroniclePanelProps {
  selectedRace: string;
  isFinished: boolean;
  rankedTeams: any[];
  stageWinnerSummary: StageWinnerSummaryItem[];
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
  topCyclists: any[];
  getTeamLabel: (t: any) => string;
  getCyclistLabel: (c: any) => string;
}

export const RaceAiChroniclePanel: React.FC<RaceAiChroniclePanelProps> = ({
  selectedRace,
  isFinished,
  rankedTeams,
  stageWinnerSummary,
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
  topCyclists,
  getTeamLabel,
  getCyclistLabel,
}) => {
  const selectedSeason = useDataStore((s) => s.selectedSeason);

  const handleGenerate = useCallback(
    async (tone: AiNarrativeTone) => {
      const teamsData = (rankedTeams || []).slice(0, 25).map((t: any, idx: number) => ({
        posicion: idx + 1,
        equipo: getTeamLabel(t),
        puntosTotales: Number(t.totalPoints || 0),
        corredoresPuntuando: Number(t.scoringRidersCount || 0),
      }));

      const stagesData = (stageWinnerSummary || []).slice(0, 30).map((s) => ({
        etapaOConcepto: s.colName,
        equipoGanador: s.winnerTeam,
        puntosEquipo: s.maxPoints,
        ciclistaDestacado: s.topCyclistName || null,
        puntosCiclista: s.topCyclistPoints || 0,
      }));

      const streaksAndStatsData = {
        carreraFinalizada: isFinished,
        equiposPuntuandoTodasLasEtapas: (teamsScoredAllStages || []).map((t: any) =>
          getTeamLabel(t)
        ),
        mayorRachaEtapasPuntuando: {
          etapas: maxStreakVal,
          equipos: (teamsWithMaxStreak || []).map((t: any) => getTeamLabel(t)),
        },
        mayorRachaActiva: {
          etapas: maxActiveStreakVal,
          equipos: (teamsWithMaxActiveStreak || []).map((t: any) => getTeamLabel(t)),
        },
        equiposSinPuntuar: (teamsNeverScored || []).map((t: any) => getTeamLabel(t)),
        mayorSequiaEtapas: {
          etapas: maxDroughtVal,
          equipos: (teamsWithMaxDrought || []).map((t: any) => getTeamLabel(t)),
        },
        topCiclistasCarrera: (topCyclists || []).slice(0, 8).map((c: any) => ({
          ciclista: getCyclistLabel(c),
          puntos: Number(c.puntos || 0),
        })),
      };

      const draftPicksData = {
        chollosRondasTardias: (lateDraftHighScores || []).slice(0, 8).map((c: any) => ({
          ciclista: getCyclistLabel(c),
          puntos: Number(c.puntos || 0),
          ronda: c.ronda || "Libre",
        })),
        decepcionesRondasAltas: (earlyDraftLowScores || []).slice(0, 8).map((c: any) => ({
          ciclista: getCyclistLabel(c),
          puntos: Number(c.puntos || 0),
          ronda: c.ronda || "?",
        })),
      };

      const retiredData = {
        totalRetirados: (retiredCyclists || []).length,
        equiposMasAfectados: (sortedRetiredTeams || []).slice(0, 10),
        listaRetirados: (retiredCyclists || []).slice(0, 20).map((c: any) => ({
          ciclista: getCyclistLabel(c),
          motivo: c.posicion || c.estado || "DNF",
        })),
      };

      const res = await generateAiChronicle({
        raceName: selectedRace,
        season: selectedSeason,
        tone,
        teamsData,
        stagesData,
        retiredData,
        streaksAndStatsData,
        draftPicksData,
      });

      return {
        content: res.narrative,
        model: res.model,
        tone: res.tone,
      };
    },
    [
      selectedRace,
      selectedSeason,
      isFinished,
      rankedTeams,
      stageWinnerSummary,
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
      topCyclists,
      getTeamLabel,
      getCyclistLabel,
    ]
  );

  return (
    <AiNarrativeSection
      kind="chronicle"
      raceName={selectedRace}
      title={`Cronista IA · ${selectedRace}`}
      subtitle={
        isFinished
          ? "Crónica oficial generada con los resultados finales, rachas, draft y abandonos"
          : "Crónica provisional de carrera en curso (el administrador puede regenerarla al terminar)"
      }
      explanationMeaning="El Cronista IA redacta una crónica deportiva completa a partir de los datos oficiales de esta carrera: clasificación de equipos, etapas clave, rachas y sequías, chollos/decepciones del draft y bajas por abandono."
      explanationFormula="Caché compartida en Supabase: el administrador genera la crónica una sola vez desde el servidor y queda guardada para que todos los mánagers la lean al instante sin repetir llamadas ni consumir cuota."
      emptyPublicMessage="El administrador aún no ha publicado la crónica IA de esta carrera. En cuanto la genere, aparecerá aquí automáticamente para toda la liga."
      generateButtonLabel="Generar Crónica IA"
      regenerateButtonLabel="Regenerar Crónica"
      onGenerate={handleGenerate}
    />
  );
};
