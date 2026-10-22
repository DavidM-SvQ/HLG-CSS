export type EvolutionMode =
  | "posiciones"
  | "acumulado"
  | "mensual"
  | "acumulado_semanal"
  | "semanal";

export type EvolutionMainView = "grafico" | "tabla_diaria";

export interface AvailableDateRange {
  minDate: string;
  maxDate: string;
}
