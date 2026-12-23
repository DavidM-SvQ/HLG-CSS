import React, { useEffect, useMemo, useState } from "react";
import { Save, Loader2, Plus, Trash2, Camera, ChevronDown, ChevronUp, Sparkles, Info } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { Button } from "../../ui/button";
import { useDataStore } from "../../../lib/stores/useDataStore";
import { useComputedStore } from "../../../lib/stores/useComputedStore";
import {
  useHallOfFame,
  buildSeasonSnapshot,
  isNonDraftTeam,
  suggestPresetAwardWinner,
  getAwardDescription,
  type AwardSuggestion,
  type PresetAwardKey,
} from "../../../lib/hooks/useHallOfFame";
import {
  PIXEL_AWARD_ICON_OPTIONS,
  PixelAwardIcon,
  PixelCrown,
  PixelTrophy,
} from "../../ui/PixelArtIcons";
import type { HallOfFameAward, HallOfFameSeason } from "../../../lib/types";

interface QuickAwardPreset {
  key: PresetAwardKey;
  title: string;
  icon: string;
  category: "major" | "special" | "fun";
}

const QUICK_AWARD_PRESETS: QuickAwardPreset[] = [
  { key: "tour", title: "Tour de Francia", icon: "jersey-yellow", category: "major" },
  { key: "giro", title: "Giro de Italia", icon: "jersey-pink", category: "major" },
  { key: "vuelta", title: "Vuelta a España", icon: "jersey-red", category: "major" },
  { key: "monuments", title: "Rey de los Monumentos", icon: "mountain", category: "major" },
  { key: "worlds", title: "Campeón del Mundo", icon: "jersey-rainbow", category: "major" },
  { key: "points", title: "Regularidad / Puntos en GV", icon: "jersey-green", category: "special" },
  { key: "mountain", title: "Rey de la montaña en GV", icon: "jersey-polka", category: "special" },
  { key: "young", title: "Mejor Joven", icon: "jersey-white", category: "special" },
  { key: "streak", title: "Mejor Racha", icon: "lightning", category: "special" },
  { key: "panenkita", title: "Premio Panenkita", icon: "star", category: "special" },
  { key: "lantern", title: "Farolillo Rojo", icon: "lantern", category: "fun" },
];

export function AdminHallOfFameView() {
  const { data, loading, saving, saveHallOfFame } = useHallOfFame();
  const { selectedSeason, carrerasData } = useDataStore(
    useShallow((s) => ({
      selectedSeason: s.selectedSeason,
      carrerasData: s.files.carreras?.data,
    }))
  );
  const {
    leaderboard,
    raceWinners,
    globalTeamWinsCount,
    cyclistMetadata,
    cyclistRoundMap,
    uniqueRaces,
  } = useComputedStore(
    useShallow((s) => ({
      leaderboard: s.leaderboard,
      raceWinners: s.raceWinners,
      globalTeamWinsCount: s.globalTeamWinsCount,
      cyclistMetadata: s.cyclistMetadata,
      cyclistRoundMap: s.cyclistRoundMap,
      uniqueRaces: s.uniqueRaces,
    }))
  );

  // Precompute suggestions for all quick presets based on the currently loaded season's Excel data
  const presetSuggestions = useMemo<Record<PresetAwardKey, AwardSuggestion | null>>(() => {
    const result = {} as Record<PresetAwardKey, AwardSuggestion | null>;
    QUICK_AWARD_PRESETS.forEach((preset) => {
      result[preset.key] = suggestPresetAwardWinner(preset.key, {
        season: selectedSeason,
        leaderboard,
        raceWinners,
        cyclistMetadata,
        cyclistRoundMap,
        carrerasData,
      });
    });
    return result;
  }, [selectedSeason, leaderboard, raceWinners, cyclistMetadata, cyclistRoundMap, carrerasData]);

  const [seasons, setSeasons] = useState<HallOfFameSeason[]>([]);
  const [expandedSeasonId, setExpandedSeasonId] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    if (!loading) {
      setSeasons(data.seasons || []);
      if (data.seasons.length > 0 && !expandedSeasonId) {
        setExpandedSeasonId(data.seasons[0].id);
      }
      setHasUnsavedChanges(false);
    }
  }, [data, loading]);

  const updateSeasons = (updater: (prev: HallOfFameSeason[]) => HallOfFameSeason[]) => {
    setSeasons((prev) => updater(prev));
    setHasUnsavedChanges(true);
  };

  const handleCaptureCurrentSeason = () => {
    if (leaderboard.length === 0) {
      toast.error(`No hay clasificación cargada para la temporada ${selectedSeason}.`);
      return;
    }

    const snapshot = buildSeasonSnapshot({
      season: selectedSeason,
      leaderboard,
      globalTeamWinsCount,
      cyclistRoundMap,
      totalRaces: uniqueRaces.length,
    });

    if (snapshot.podium.length === 0) {
      toast.error(`No hay equipos del draft con clasificación para la temporada ${selectedSeason}.`);
      return;
    }

    updateSeasons((prev) => {
      const existingIdx = prev.findIndex((s) => s.season === selectedSeason);
      if (existingIdx !== -1) {
        const updated = [...prev];
        // Preserve previously added custom awards while replacing auto-generated ones cleanly
        const autoIds = new Set(snapshot.awards.map((a) => a.id));
        const customExistingAwards = (updated[existingIdx].awards || []).filter(
          (a) => !autoIds.has(a.id) && !isNonDraftTeam(a.winner)
        );
        const mergedAwards = [...snapshot.awards, ...customExistingAwards];
        updated[existingIdx] = {
          ...snapshot,
          id: updated[existingIdx].id,
          awards: mergedAwards,
        };
        setExpandedSeasonId(updated[existingIdx].id);
        return updated;
      }
      setExpandedSeasonId(snapshot.id);
      return [snapshot, ...prev];
    });

    toast.success(
      `Captura de la temporada ${selectedSeason} generada. Revisa los premios y pulsa "Guardar Salón de la Fama".`
    );
  };

  const handleAddManualSeason = () => {
    const newYear = String(new Date().getFullYear() - seasons.length);
    const created: HallOfFameSeason = {
      id: `season-manual-${Date.now()}`,
      season: newYear,
      title: `Temporada ${newYear}`,
      summary: "",
      totalRaces: 0,
      podium: [
        { position: 1, manager: "", teamName: "", points: 0, wins: 0 },
        { position: 2, manager: "", teamName: "", points: 0, wins: 0 },
        { position: 3, manager: "", teamName: "", points: 0, wins: 0 },
      ],
      awards: [],
    };
    updateSeasons((prev) => [created, ...prev]);
    setExpandedSeasonId(created.id);
  };

  const handleDeleteSeason = (id: string) => {
    updateSeasons((prev) => prev.filter((s) => s.id !== id));
    if (expandedSeasonId === id) setExpandedSeasonId(null);
  };

  const handleFieldChange = <K extends keyof HallOfFameSeason>(
    seasonId: string,
    field: K,
    value: HallOfFameSeason[K]
  ) => {
    updateSeasons((prev) =>
      prev.map((s) => (s.id === seasonId ? { ...s, [field]: value } : s))
    );
  };

  const handlePodiumChange = (
    seasonId: string,
    position: 1 | 2 | 3,
    field: "manager" | "teamName" | "points" | "wins",
    value: string | number
  ) => {
    updateSeasons((prev) =>
      prev.map((s) => {
        if (s.id !== seasonId) return s;
        const exists = s.podium.some((p) => p.position === position);
        const nextPodium = exists
          ? s.podium.map((p) => (p.position === position ? { ...p, [field]: value } : p))
          : [
              ...s.podium,
              {
                position,
                manager: "",
                teamName: "",
                points: 0,
                wins: 0,
                [field]: value,
              },
            ];
        return { ...s, podium: nextPodium.sort((a, b) => a.position - b.position) };
      })
    );
  };

  const handleAddAward = (
    seasonId: string,
    preset?: QuickAwardPreset,
    seasonYear?: string
  ) => {
    const canSuggest =
      Boolean(preset) &&
      (!seasonYear || seasonYear.trim() === String(selectedSeason || "").trim());
    const suggestion = preset && canSuggest ? presetSuggestions[preset.key] : null;

    const newAward: HallOfFameAward = {
      id: `award-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: preset?.title || "Nuevo Trofeo",
      winner: suggestion?.winner || "",
      subtitle: suggestion?.subtitle || "",
      icon: preset?.icon || "trophy-gold",
      category: preset?.category || "special",
    };
    updateSeasons((prev) =>
      prev.map((s) => (s.id === seasonId ? { ...s, awards: [...s.awards, newAward] } : s))
    );

    if (preset && canSuggest) {
      if (suggestion) {
        toast.success(
          `Sugerido para ${preset.title}: ${suggestion.winner} (${suggestion.subtitle})`
        );
      } else {
        toast.info(
          `Aún no hay datos de "${preset.title}" en la temporada ${selectedSeason}. Puedes rellenarlo manualmente.`
        );
      }
    }
  };

  const handleUpdateAward = (
    seasonId: string,
    awardId: string,
    field: keyof HallOfFameAward,
    value: string
  ) => {
    updateSeasons((prev) =>
      prev.map((s) =>
        s.id === seasonId
          ? {
              ...s,
              awards: s.awards.map((a) => (a.id === awardId ? { ...a, [field]: value } : a)),
            }
          : s
      )
    );
  };

  const handleDeleteAward = (seasonId: string, awardId: string) => {
    updateSeasons((prev) =>
      prev.map((s) =>
        s.id === seasonId ? { ...s, awards: s.awards.filter((a) => a.id !== awardId) } : s
      )
    );
  };

  const handleSave = async () => {
    const ok = await saveHallOfFame(seasons);
    if (ok) {
      setHasUnsavedChanges(false);
      toast.success("Salón de la Fama guardado y publicado correctamente.");
    } else {
      toast.error("No se pudo guardar el Salón de la Fama.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-6 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-400/12 border border-amber-200 dark:border-amber-400/30 shrink-0">
              <PixelCrown className="w-7 h-7" title="Gestor Salón de la Fama" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                Gestor del Salón de la Fama
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 max-w-2xl">
                Archiva el podio oficial de cada temporada con un clic y otorga trofeos, maillots y premios especiales con iconos pixel art.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={handleCaptureCurrentSeason}
              className="gap-2 font-semibold text-xs cursor-pointer"
            >
              <Camera className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              Capturar temporada {selectedSeason}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleAddManualSeason}
              className="gap-2 font-semibold text-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Añadir temporada manual
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="gap-2 font-bold text-xs cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {hasUnsavedChanges ? "Guardar cambios *" : "Guardar Salón de la Fama"}
            </Button>
          </div>
        </div>

        {/* Season Transition Checklist */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200/80 dark:border-[#2f3644] p-4 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
          <div className="font-bold text-slate-900 dark:text-slate-100">
            Guía rápida para el cambio de temporada (sin perder el histórico):
          </div>
          <ol className="list-decimal list-inside space-y-1">
            <li>
              Con la temporada saliente seleccionada arriba, pulsa <strong>Capturar temporada {selectedSeason}</strong> aquí para fijar podio, MVP y trofeos en el Salón de la Fama.
            </li>
            <li>
              Ve a <strong>Configuración → Gestión de Temporadas</strong>, añade el nuevo año (p. ej. 2027), marca la saliente como <em>Histórico</em> y selecciona la nueva como <strong>Temporada Activa</strong>.
            </li>
            <li>
              Cambia el selector superior a la nueva temporada y sube los nuevos datos en <strong>Datos v2 (Sheets)</strong>: cada temporada se guarda de forma independiente y todos podrán consultar el histórico completo desde el desplegable superior.
            </li>
          </ol>
        </div>
      </div>

      {/* Season Editors */}
      {seasons.length === 0 ? (
        <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-10 text-center">
          <div className="flex justify-center mb-3">
            <PixelTrophy variant="gold" className="w-10 h-10" />
          </div>
          <h3 className="font-bold text-slate-900 dark:text-slate-100">
            Aún no hay temporadas en el Salón de la Fama
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Pulsa <strong>Capturar temporada {selectedSeason}</strong> para importar automáticamente el podio, MVP y Robo del Draft actuales, o añade temporadas pasadas manualmente.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {seasons.map((seasonEntry) => {
            const isExpanded = expandedSeasonId === seasonEntry.id;
            const p1 = seasonEntry.podium.find((p) => p.position === 1);
            const p2 = seasonEntry.podium.find((p) => p.position === 2);
            const p3 = seasonEntry.podium.find((p) => p.position === 3);

            return (
              <div
                key={seasonEntry.id}
                className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl shadow-2xs"
              >
                <div
                  onClick={() => setExpandedSeasonId(isExpanded ? null : seasonEntry.id)}
                  className={`px-5 py-4 bg-slate-50/80 dark:bg-[#21252f] border-slate-200/80 dark:border-[#2f3644] flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-100/70 dark:hover:bg-[#262b36] transition-colors ${
                    isExpanded ? "rounded-t-2xl border-b" : "rounded-2xl"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <PixelTrophy variant="gold" className="w-6 h-6 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-black text-slate-900 dark:text-slate-100 truncate">
                        {seasonEntry.title || `Temporada ${seasonEntry.season}`}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {p1?.teamName ? `Campeón: ${p1.teamName}` : "Sin campeón asignado"} · {seasonEntry.awards.length} trofeos
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSeason(seasonEntry.id);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/15 transition-colors cursor-pointer"
                      title="Eliminar temporada del Salón de la Fama"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-5 space-y-6">
                    {/* General Season Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                          Año / ID
                        </label>
                        <input
                          type="text"
                          value={seasonEntry.season}
                          onChange={(e) => handleFieldChange(seasonEntry.id, "season", e.target.value)}
                          className="w-full px-3 py-1.5 text-sm font-mono font-bold rounded-lg bg-slate-50 dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                          Título
                        </label>
                        <input
                          type="text"
                          value={seasonEntry.title}
                          onChange={(e) => handleFieldChange(seasonEntry.id, "title", e.target.value)}
                          className="w-full px-3 py-1.5 text-sm font-semibold rounded-lg bg-slate-50 dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                          Carreras
                        </label>
                        <input
                          type="number"
                          value={seasonEntry.totalRaces || 0}
                          onChange={(e) =>
                            handleFieldChange(seasonEntry.id, "totalRaces", Number(e.target.value) || 0)
                          }
                          className="w-full px-3 py-1.5 text-sm font-mono rounded-lg bg-slate-50 dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                          Resumen / Crónica breve
                        </label>
                        <input
                          type="text"
                          value={seasonEntry.summary || ""}
                          onChange={(e) => handleFieldChange(seasonEntry.id, "summary", e.target.value)}
                          placeholder="Ej. Temporada decidida en Lombardía..."
                          className="w-full px-3 py-1.5 text-sm rounded-lg bg-slate-50 dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    {/* Podium Editor */}
                    <div className="space-y-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Podio Oficial (1º, 2º y 3º)
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {([1, 2, 3] as const).map((pos) => {
                          const entry = pos === 1 ? p1 : pos === 2 ? p2 : p3;
                          const variant = pos === 1 ? "gold" : pos === 2 ? "silver" : "bronze";
                          return (
                            <div
                              key={pos}
                              className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200 dark:border-[#2f3644] space-y-2"
                            >
                              <div className="flex items-center gap-2 font-bold text-xs text-slate-800 dark:text-slate-100">
                                <PixelTrophy variant={variant} className="w-5 h-5" />
                                <span>{pos}º Puesto</span>
                              </div>
                              <input
                                type="text"
                                value={entry?.teamName || ""}
                                onChange={(e) => handlePodiumChange(seasonEntry.id, pos, "teamName", e.target.value)}
                                placeholder="Nombre del equipo"
                                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                              />
                              <input
                                type="text"
                                value={entry?.manager || ""}
                                onChange={(e) => handlePodiumChange(seasonEntry.id, pos, "manager", e.target.value)}
                                placeholder="Mánager (opcional)"
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                              />
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="number"
                                  value={entry?.points ?? 0}
                                  onChange={(e) =>
                                    handlePodiumChange(seasonEntry.id, pos, "points", Number(e.target.value) || 0)
                                  }
                                  placeholder="Puntos"
                                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                                />
                                <input
                                  type="number"
                                  value={entry?.wins ?? 0}
                                  onChange={(e) =>
                                    handlePodiumChange(seasonEntry.id, pos, "wins", Number(e.target.value) || 0)
                                  }
                                  placeholder="Victorias"
                                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Awards & Trophies Editor */}
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Trofeos y Premios Especiales
                        </h4>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleAddAward(seasonEntry.id)}
                          className="text-xs gap-1.5 cursor-pointer w-fit"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Añadir premio personalizado
                        </Button>
                      </div>

                      {/* Quick Presets */}
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1 inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-amber-500" />
                            Plantillas rápidas:
                          </span>
                          {QUICK_AWARD_PRESETS.map((preset) => {
                            const matchesLoadedSeason =
                              seasonEntry.season.trim() === String(selectedSeason || "").trim();
                            const suggestion = matchesLoadedSeason
                              ? presetSuggestions[preset.key]
                              : null;
                            const description = getAwardDescription(preset.title, preset.key);

                            return (
                              <div key={preset.key} className="relative group">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAddAward(seasonEntry.id, preset, seasonEntry.season)
                                  }
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-[#242934] hover:bg-slate-200 dark:hover:bg-[#2f3644] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-[#343b4a] transition-colors cursor-pointer"
                                >
                                  <PixelAwardIcon iconId={preset.icon} className="w-3.5 h-3.5" />
                                  <span>+ {preset.title}</span>
                                  {suggestion && (
                                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 max-w-[110px] truncate">
                                      · {suggestion.winner}
                                    </span>
                                  )}
                                </button>

                                {/* Rich Hover Tooltip */}
                                <div
                                  role="tooltip"
                                  className="pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-64 p-3 rounded-xl bg-slate-900 dark:bg-[#101319] text-slate-100 border border-slate-700 dark:border-[#343b4a] shadow-xl text-left"
                                >
                                  <div className="flex items-center gap-1.5 font-bold text-xs text-amber-300 mb-1">
                                    <PixelAwardIcon iconId={preset.icon} className="w-3.5 h-3.5 shrink-0" />
                                    <span>{preset.title}</span>
                                  </div>
                                  <p className="text-[11px] leading-snug text-slate-200">
                                    {description}
                                  </p>
                                  {matchesLoadedSeason && (
                                    <div className="mt-2 pt-1.5 border-t border-slate-700/80 text-[11px]">
                                      {suggestion ? (
                                        <span className="text-emerald-300 font-semibold">
                                          Sugerido ({selectedSeason}): {suggestion.winner} · {suggestion.subtitle}
                                        </span>
                                      ) : (
                                        <span className="text-slate-400">
                                          Sin datos registrados aún en {selectedSeason}.
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {seasonEntry.season.trim() === String(selectedSeason || "").trim() && (
                          <p className="text-[11px] text-slate-400 dark:text-slate-500">
                            Pasa el cursor sobre cualquier plantilla para ver qué premia. Las que tienen ganador detectado en el Excel de {selectedSeason} se rellenan automáticamente.
                          </p>
                        )}
                      </div>

                      {seasonEntry.awards.length > 0 && (
                        <div className="space-y-2">
                          {seasonEntry.awards.map((award) => {
                            const awardDesc = getAwardDescription(award.title);
                            return (
                              <div
                                key={award.id}
                                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200 dark:border-[#2f3644]"
                              >
                                <div className="sm:col-span-3 flex items-center gap-2">
                                  <div className="p-1.5 rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] shrink-0">
                                    <PixelAwardIcon iconId={award.icon} className="w-5 h-5" />
                                  </div>
                                  <select
                                    value={award.icon}
                                    onChange={(e) =>
                                      handleUpdateAward(seasonEntry.id, award.id, "icon", e.target.value)
                                    }
                                    className="w-full px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] text-slate-800 dark:text-slate-100 cursor-pointer"
                                  >
                                    {PIXEL_AWARD_ICON_OPTIONS.map((opt) => (
                                      <option key={opt.id} value={opt.id} className="bg-white dark:bg-[#1a1d24]">
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="sm:col-span-3 flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={award.title}
                                    onChange={(e) =>
                                      handleUpdateAward(seasonEntry.id, award.id, "title", e.target.value)
                                    }
                                    placeholder="Nombre del premio"
                                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                                  />
                                  <div className="relative group shrink-0">
                                    <span
                                      tabIndex={0}
                                      aria-label={`Explicación de ${award.title}`}
                                      className="inline-flex items-center justify-center w-6 h-6 rounded-md text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-200/70 dark:hover:bg-[#2a303d] transition-colors cursor-help"
                                    >
                                      <Info className="w-3.5 h-3.5" />
                                    </span>
                                    <div
                                      role="tooltip"
                                      className="pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full right-0 mb-2 z-50 w-60 p-2.5 rounded-xl bg-slate-900 dark:bg-[#101319] text-slate-100 border border-slate-700 dark:border-[#343b4a] shadow-xl text-[11px] leading-snug"
                                    >
                                      <div className="font-bold text-amber-300 mb-0.5">{award.title || "Premio"}</div>
                                      <div>{awardDesc}</div>
                                    </div>
                                  </div>
                                </div>

                                <div className="sm:col-span-3">
                                  <input
                                    type="text"
                                    value={award.winner}
                                    onChange={(e) =>
                                      handleUpdateAward(seasonEntry.id, award.id, "winner", e.target.value)
                                    }
                                    placeholder="Ganador (equipo / mánager)"
                                    className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                                  />
                                </div>

                                <div className="sm:col-span-2">
                                  <input
                                    type="text"
                                    value={award.subtitle || ""}
                                    onChange={(e) =>
                                      handleUpdateAward(seasonEntry.id, award.id, "subtitle", e.target.value)
                                    }
                                    placeholder="Dato / puntos"
                                    className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#343b4a] text-slate-900 dark:text-slate-100"
                                  />
                                </div>

                                <div className="sm:col-span-1 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAward(seasonEntry.id, award.id)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/15 transition-colors cursor-pointer"
                                    title="Eliminar premio"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AdminHallOfFameView;
