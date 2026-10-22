import React from "react";
import { Award, UserX, ShieldAlert, Zap } from "lucide-react";
import { MetricKpiCard } from "../../../ui/MetricKpiCard";

export interface RaceAnalysisMetricsGridProps {
  totalPointsAwarded: number;
  avgPointsPerTeam: number;
  isFinished: boolean;
  winnerTeam: any;
  mostRetiredTeam: string;
  mostRetiredCount: number;
  retiredCyclistsCount: number;
  getTeamLabel: (t: any) => string;
}

export const RaceAnalysisMetricsGrid: React.FC<RaceAnalysisMetricsGridProps> = ({
  totalPointsAwarded,
  avgPointsPerTeam,
  isFinished,
  winnerTeam,
  mostRetiredTeam,
  mostRetiredCount,
  retiredCyclistsCount,
  getTeamLabel,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Puntos Totales */}
      <MetricKpiCard
        variant="neutral"
        icon={Zap}
        title="Puntos Totales Repartidos"
        value={totalPointsAwarded.toLocaleString()}
        unit="pts"
        subtitle={`Promedio de ${avgPointsPerTeam} pts por equipo`}
      />

      {/* Ganador / Líder */}
      <MetricKpiCard
        variant="blue"
        icon={Award}
        title={isFinished ? "Equipo Ganador" : "Líder Provisional"}
        badge={isFinished ? "Victoria" : "En Curso"}
        value={
          <span className="text-base sm:text-lg font-extrabold truncate block">
            {getTeamLabel(winnerTeam)}
          </span>
        }
        subtitle={`${winnerTeam?.totalPoints || 0} puntos acumulados`}
      />

      {/* Más abandonos */}
      <MetricKpiCard
        variant="rose"
        icon={UserX}
        title="Golpeado por Abandonos"
        value={
          <span className="text-base sm:text-lg font-extrabold truncate block">
            {mostRetiredTeam}
          </span>
        }
        subtitle={`${mostRetiredCount || 0} abandonos en plantilla`}
      />

      {/* Ciclistas retirados */}
      <MetricKpiCard
        variant="amber"
        icon={ShieldAlert}
        title="Ciclistas Retirados"
        value={retiredCyclistsCount}
        unit="ciclistas"
        subtitle="Rendimiento de carrera mermado"
      />
    </div>
  );
};
