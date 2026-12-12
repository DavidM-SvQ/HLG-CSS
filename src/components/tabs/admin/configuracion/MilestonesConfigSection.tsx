import React, { useMemo, useState } from "react";
import { Award, Info, Trophy, Crown, Globe, Users, X, CheckSquare, Square } from "lucide-react";
import { Button } from "../../../ui/button";
import { MILESTONE_DEFINITIONS, MilestoneDef } from "../milestonesConfigData";

interface MilestonesConfigSectionProps {
  masterMilestonesEnabled: boolean;
  individualMilestones: Record<string, boolean>;
  onToggleAllMilestones: (enable: boolean) => void;
  onToggleIndividualMilestone: (id: string, enabled: boolean) => void;
}

function renderMilestoneIcon(iconName: string) {
  switch (iconName) {
    case "Crown":
      return <Crown className="w-4 h-4 text-amber-500" />;
    case "Globe":
      return <Globe className="w-4 h-4 text-blue-500" />;
    case "Trophy":
      return <Trophy className="w-4 h-4 text-yellow-500" />;
    case "Users":
      return <Users className="w-4 h-4 text-emerald-500" />;
    default:
      return <Award className="w-4 h-4 text-indigo-500" />;
  }
}

export const MilestonesConfigSection = React.memo(function MilestonesConfigSection({
  masterMilestonesEnabled,
  individualMilestones,
  onToggleAllMilestones,
  onToggleIndividualMilestone,
}: MilestonesConfigSectionProps) {
  const [milestoneFilterTab, setMilestoneFilterTab] = useState<"todos" | "equipos" | "ciclistas">("todos");
  const [activeInfoMilestone, setActiveInfoMilestone] = useState<MilestoneDef | null>(null);

  const filteredMilestones = useMemo(
    () =>
      MILESTONE_DEFINITIONS.filter((m) =>
        milestoneFilterTab === "todos" ? true : m.category === milestoneFilterTab
      ),
    [milestoneFilterTab]
  );

  const teamCount = useMemo(() => MILESTONE_DEFINITIONS.filter((m) => m.category === "equipos").length, []);
  const cyclistCount = useMemo(() => MILESTONE_DEFINITIONS.filter((m) => m.category === "ciclistas").length, []);

  return (
    <>
      <div className="p-5 bg-neutral-50 rounded-xl border border-neutral-200 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
          <div className="flex gap-4">
            <div className="p-2.5 bg-amber-100 text-amber-600 rounded-xl h-fit shadow-xs">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-neutral-900">Hitos y Logros</h3>
              <p className="text-sm text-neutral-500 mt-0.5 max-w-xl">
                Activa o desactiva de forma global o individual cada uno de los hitos calculados en la temporada.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-neutral-200 shadow-2xs">
            <div className="text-right hidden sm:block">
              <span className="text-xs font-bold text-neutral-700 block">
                {masterMilestonesEnabled ? "Hitos Activados" : "Hitos Desactivados"}
              </span>
              <span className="text-[11px] text-neutral-500">Master Switch</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={masterMilestonesEnabled}
                onChange={(e) => onToggleAllMilestones(e.target.checked)}
              />
              <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-amber-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
          <div className="flex bg-neutral-200/80 p-1 rounded-xl w-full sm:w-auto">
            <button
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                milestoneFilterTab === "todos"
                  ? "bg-white text-neutral-900 shadow-xs"
                  : "text-neutral-600 hover:text-neutral-900"
              }`}
              onClick={() => setMilestoneFilterTab("todos")}
            >
              Todos ({MILESTONE_DEFINITIONS.length})
            </button>
            <button
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                milestoneFilterTab === "equipos"
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-neutral-600 hover:text-neutral-900"
              }`}
              onClick={() => setMilestoneFilterTab("equipos")}
            >
              🛡️ Equipos ({teamCount})
            </button>
            <button
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                milestoneFilterTab === "ciclistas"
                  ? "bg-white text-purple-700 shadow-xs"
                  : "text-neutral-600 hover:text-neutral-900"
              }`}
              onClick={() => setMilestoneFilterTab("ciclistas")}
            >
              🚴 Ciclistas ({cyclistCount})
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onToggleAllMilestones(true)}
              className="text-xs flex-1 sm:flex-none border-neutral-300 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300"
            >
              <CheckSquare className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
              Activar todos
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onToggleAllMilestones(false)}
              className="text-xs flex-1 sm:flex-none border-neutral-300 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
            >
              <Square className="w-3.5 h-3.5 mr-1.5 text-neutral-400" />
              Desactivar todos
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {filteredMilestones.map((milestone) => {
            const isChecked = masterMilestonesEnabled && (individualMilestones[milestone.id] ?? true);
            return (
              <div
                key={milestone.id}
                className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                  isChecked
                    ? "bg-white border-neutral-200 shadow-2xs hover:border-amber-300"
                    : "bg-neutral-100/70 border-neutral-200 opacity-60 hover:opacity-100"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`p-2 rounded-lg shrink-0 mt-0.5 ${milestone.category === "equipos" ? "bg-blue-50" : "bg-purple-50"}`}>
                    {renderMilestoneIcon(milestone.iconName)}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs font-bold text-neutral-900 truncate">{milestone.title}</h4>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-xs shrink-0 ${
                          milestone.category === "equipos"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-purple-100 text-purple-700"
                        }`}
                      >
                        {milestone.category === "equipos" ? "Equipo" : "Ciclista"}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-0.5 line-clamp-1">{milestone.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveInfoMilestone(milestone)}
                    title="Ver detalles e información del hito"
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-amber-600 hover:bg-amber-50 transition-colors focus:outline-none"
                  >
                    <Info className="w-4 h-4" />
                  </button>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={isChecked}
                      disabled={!masterMilestonesEnabled}
                      onChange={(e) => onToggleIndividualMilestone(milestone.id, e.target.checked)}
                    />
                    <div className="w-9 h-5 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500 peer-disabled:opacity-50"></div>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {activeInfoMilestone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-neutral-200 space-y-4 relative">
            <button
              type="button"
              onClick={() => setActiveInfoMilestone(null)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 p-1.5 rounded-lg hover:bg-neutral-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 bg-amber-100 text-amber-700 rounded-xl shrink-0">
                <Info className="w-6 h-6" />
              </div>
              <div className="pr-6">
                <span
                  className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                    activeInfoMilestone.category === "equipos"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-purple-100 text-purple-800"
                  }`}
                >
                  {activeInfoMilestone.category === "equipos" ? "Hito de Equipo" : "Hito de Ciclista"}
                </span>
                <h3 className="text-base font-bold text-neutral-900 mt-1 leading-snug">{activeInfoMilestone.title}</h3>
              </div>
            </div>

            <div className="space-y-3.5 text-xs text-neutral-700 pt-1">
              <div>
                <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Descripción</h4>
                <p className="text-neutral-600 leading-relaxed bg-neutral-50 p-3 rounded-lg border border-neutral-200/80">
                  {activeInfoMilestone.description}
                </p>
              </div>

              <div>
                <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Criterio de activación</h4>
                <p className="font-medium text-neutral-800 bg-amber-50/50 p-3 rounded-lg border border-amber-200/60 leading-relaxed">
                  {activeInfoMilestone.triggerDetails}
                </p>
              </div>

              <div>
                <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Ejemplo práctico</h4>
                <p className="text-amber-900 bg-amber-100/60 p-2.5 rounded-lg border border-amber-200 font-mono text-[11px]">
                  {activeInfoMilestone.example}
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button onClick={() => setActiveInfoMilestone(null)} variant="outline" size="sm" className="w-full sm:w-auto">
                Cerrar
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
