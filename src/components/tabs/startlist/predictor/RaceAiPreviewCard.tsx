import React, { useCallback } from "react";
import { useDataStore } from "../../../../lib/stores/useDataStore";
import { useComputedStore } from "../../../../lib/stores/useComputedStore";
import { useShallow } from "zustand/react/shallow";
import { AiNarrativeSection } from "../../../ai/AiNarrativeSection";
import {
  generateAiPreview,
  type AiNarrativeTone,
} from "../../../../lib/ai/narrativeCache";
import { useRacePredictorData } from "./useRacePredictorData";

interface RaceAiPreviewCardProps {
  publicStartlistRace: string;
}

export const RaceAiPreviewCard: React.FC<RaceAiPreviewCardProps> = ({
  publicStartlistRace,
}) => {
  const { files, selectedSeason } = useDataStore(
    useShallow((s) => ({
      files: s.files,
      selectedSeason: s.selectedSeason,
    }))
  );

  const {
    leaderboard,
    cyclistMetadata,
    cyclistRoundMap,
    playerTeamMap,
    playerOrderMap,
    raceCategoryByName,
  } = useComputedStore(
    useShallow((s) => ({
      leaderboard: s.leaderboard,
      cyclistMetadata: s.cyclistMetadata,
      cyclistRoundMap: s.cyclistRoundMap,
      playerTeamMap: s.playerTeamMap,
      playerOrderMap: s.playerOrderMap,
      raceCategoryByName: s.raceCategoryByName,
    }))
  );

  const report = useRacePredictorData({
    publicStartlistRace,
    files,
    leaderboard,
    cyclistMetadata,
    cyclistRoundMap,
    playerTeamMap,
    playerOrderMap,
    raceCategoryByName,
  });

  const handleGenerate = useCallback(
    async (tone: AiNarrativeTone) => {
      const teamsData = report.teams.slice(0, 15).map((t, idx) => ({
        rankingFavorito: idx + 1,
        equipo: t.equipoLabel,
        convocados: t.startersCount,
        xPtsProyectados: Number(t.xPts.toFixed(1)),
        horquillaP25_P75: `${Math.round(t.rangeMin)}-${Math.round(t.rangeMax)}`,
        probVictoriaPct: Number(t.winProbPct.toFixed(1)),
        puntosTemporadaAcumulados: Math.round(t.seasonAccumPoints),
        liderProyectado: t.topRider
          ? `${t.topRider.ciclista} (${t.topRider.xPts.toFixed(1)} xPts)`
          : null,
        confianza: t.confidence,
      }));

      const topCyclistsData = report.cyclists.slice(0, 18).map((c, idx) => ({
        ranking: idx + 1,
        ciclista: c.ciclista,
        equipo: c.equipoLabel,
        ronda: c.ronda || "Libre",
        xPts: Number(c.xPts.toFixed(1)),
        mediaGlobal: Number(c.globalAvg.toFixed(1)),
        mediaMismaCategoria:
          c.sameCatAvg !== null ? Number(c.sameCatAvg.toFixed(1)) : null,
        carrerasPrevias: c.priorRacesCount,
        factorForma: Number(c.formFactor.toFixed(2)),
        puntosTemporada: Math.round(c.seasonAccumPoints),
        fuenteModelo: c.source,
      }));

      const debutantesData = report.cyclists
        .filter((c) => {
          const rNum = parseInt(c.ronda || "99", 10);
          return c.isDebut || (!Number.isNaN(rNum) && rNum >= 8 && c.xPts >= 12);
        })
        .slice(0, 10)
        .map((c) => ({
          ciclista: c.ciclista,
          equipo: c.equipoLabel,
          ronda: c.ronda || "Libre",
          xPts: Number(c.xPts.toFixed(1)),
          esDebutante: c.isDebut,
          factorForma: Number(c.formFactor.toFixed(2)),
        }));

      const res = await generateAiPreview({
        raceName: report.raceName,
        season: selectedSeason,
        raceCategory: report.raceCategory,
        isStageRace: report.isStageRace,
        tone,
        baremoPool: report.baremoPool,
        totalStarters: report.totalStarters,
        historicalCoveragePct: report.historicalCoveragePct,
        teamsData,
        topCyclistsData,
        debutantesData,
      });

      return {
        content: res.preview,
        model: res.model,
        tone: res.tone,
      };
    },
    [report, selectedSeason]
  );

  return (
    <AiNarrativeSection
      kind="preview"
      raceName={report.raceName}
      title={`Previa de Carrera IA · ${report.raceName}`}
      subtitle="Análisis pre-carrera combinando la startlist oficial, el Predictor xPts y el estado de forma de los convocados"
      explanationMeaning="Genera una previa periodística antes de la salida analizando a los equipos favoritos por xPts, las estrellas en mejor forma, los tapados o debutantes de rondas tardías y las claves tácticas del baremo."
      explanationFormula="Basada en el modelo Predictor xPts + historial de corredores convocados en la startlist. Se genera una sola vez por el administrador y queda en caché de Supabase para lectura inmediata de toda la liga."
      emptyPublicMessage="El administrador aún no ha publicado la previa IA de esta startlist. En cuanto la genere, aparecerá aquí automáticamente para toda la liga."
      generateButtonLabel="Generar Previa IA"
      regenerateButtonLabel="Regenerar Previa"
      onGenerate={handleGenerate}
    />
  );
};
