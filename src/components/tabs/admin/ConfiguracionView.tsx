import React, { useState, useEffect, useCallback } from "react";
import { useDataStore } from "../../../lib/stores/useDataStore";
import { useShallow } from "zustand/react/shallow";
import { toast } from "sonner";
import { Save, Loader2, Palette, Image as ImageIcon, Zap } from "lucide-react";
import { Button } from "../../ui/button";
import { MILESTONE_DEFINITIONS } from "./milestonesConfigData";
import { DEFAULT_BANNER_IMAGES } from "./configuracion/bannerDefaults";
import { RecapVisibilityConfigCard } from "./configuracion/RecapVisibilityConfigCard";
import { AchievementsCriteriaConfigCard } from "./configuracion/AchievementsCriteriaConfigCard";
import { HeroBannerConfigSection } from "./configuracion/HeroBannerConfigSection";
import { MilestonesConfigSection } from "./configuracion/MilestonesConfigSection";
import { upsertGlobalConfigKeys } from "../../../lib/config/configStorage";
import {
  RECAP_CONFIG_KEY,
  RecapVisibilityConfig,
  parseRecapConfig,
} from "../../../lib/config/recapConfig";
import {
  ACHIEVEMENTS_CONFIG_KEY,
  AchievementsCriteriaMap,
  parseAchievementsCriteria,
} from "../../../lib/achievements/achievementsConfig";

export function ConfiguracionView() {
  const { files, fetchGlobalFile, activeSeason } = useDataStore(
    useShallow((s) => ({
      files: s.files,
      fetchGlobalFile: s.fetchGlobalFile,
      activeSeason: s.activeSeason,
    }))
  );
  const configuracionData = files.configuracion?.data || [];

  const getValue = useCallback(
    (key: string, defaultValue: any) => {
      const item = configuracionData.find((item: any) => item.key === key);
      if (item === undefined) return defaultValue;
      if (item.value === "true") return true;
      if (item.value === "false") return false;
      return item.value;
    },
    [configuracionData]
  );

  const [themesEnabled, setThemesEnabled] = useState<boolean>(getValue("themes_enabled", true));
  const [animationsEnabled, setAnimationsEnabled] = useState<boolean>(getValue("animations_enabled", true));
  const [heroBannerEnabled, setHeroBannerEnabled] = useState<boolean>(getValue("hero_banner_enabled", true));
  const [heroBannerMode, setHeroBannerMode] = useState<"static" | "random">(getValue("hero_banner_mode", "static"));
  const [fantasyCardsEnabled, setFantasyCardsEnabled] = useState<boolean>(getValue("fantasy_cards_enabled", true));
  const [gradientChartsEnabled, setGradientChartsEnabled] = useState<boolean>(getValue("gradient_charts_enabled", true));
  const [heroBannerImages, setHeroBannerImages] = useState<string[]>(getValue("hero_banner_images", DEFAULT_BANNER_IMAGES));
  const [activeHeroBanner, setActiveHeroBanner] = useState<string>(getValue("active_hero_banner", DEFAULT_BANNER_IMAGES[0]));

  const [masterMilestonesEnabled, setMasterMilestonesEnabled] = useState<boolean>(getValue("milestones_master_enabled", true));
  const [individualMilestones, setIndividualMilestones] = useState<Record<string, boolean>>(() => {
    const initialMap: Record<string, boolean> = {};
    MILESTONE_DEFINITIONS.forEach((m) => {
      initialMap[m.id] = getValue(`milestone_${m.id}`, true);
    });
    return initialMap;
  });

  const [recapConfig, setRecapConfig] = useState<RecapVisibilityConfig>(() =>
    parseRecapConfig(configuracionData)
  );
  const [achievementsCriteria, setAchievementsCriteria] =
    useState<AchievementsCriteriaMap>(() =>
      parseAchievementsCriteria(configuracionData)
    );

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (heroBannerImages.length < 15) {
      const customImages = heroBannerImages.filter(
        (img) => !img.includes("unsplash.com") && !img.includes("wikimedia.org")
      );
      setHeroBannerImages(Array.from(new Set([...DEFAULT_BANNER_IMAGES, ...customImages])));
    }
  }, []);

  const configuracionDataString = JSON.stringify(configuracionData);

  useEffect(() => {
    setThemesEnabled(getValue("themes_enabled", true));
    setAnimationsEnabled(getValue("animations_enabled", true));
    setHeroBannerEnabled(getValue("hero_banner_enabled", true));
    setHeroBannerMode(getValue("hero_banner_mode", "static"));
    setFantasyCardsEnabled(getValue("fantasy_cards_enabled", true));
    setGradientChartsEnabled(getValue("gradient_charts_enabled", true));
    setHeroBannerImages(getValue("hero_banner_images", DEFAULT_BANNER_IMAGES));
    setActiveHeroBanner(getValue("active_hero_banner", DEFAULT_BANNER_IMAGES[0]));

    setMasterMilestonesEnabled(getValue("milestones_master_enabled", true));
    const newMap: Record<string, boolean> = {};
    MILESTONE_DEFINITIONS.forEach((m) => {
      newMap[m.id] = getValue(`milestone_${m.id}`, true);
    });
    setIndividualMilestones(newMap);
    setRecapConfig(parseRecapConfig(configuracionData));
    setAchievementsCriteria(parseAchievementsCriteria(configuracionData));
  }, [configuracionDataString]);

  const persistConfig = useCallback(
    async (overrideRecapConfig?: RecapVisibilityConfig, successMessage?: string) => {
      setIsSaving(true);
      try {
        const effectiveRecapConfig = overrideRecapConfig ?? recapConfig;
        await upsertGlobalConfigKeys([
          { key: RECAP_CONFIG_KEY, value: JSON.stringify(effectiveRecapConfig) },
          {
            key: ACHIEVEMENTS_CONFIG_KEY,
            value: JSON.stringify(achievementsCriteria),
          },
          { key: "themes_enabled", value: themesEnabled.toString() },
          { key: "animations_enabled", value: animationsEnabled.toString() },
          { key: "hero_banner_enabled", value: heroBannerEnabled.toString() },
          { key: "hero_banner_mode", value: heroBannerMode },
          { key: "fantasy_cards_enabled", value: fantasyCardsEnabled.toString() },
          { key: "gradient_charts_enabled", value: gradientChartsEnabled.toString() },
          { key: "hero_banner_images", value: heroBannerImages },
          { key: "active_hero_banner", value: activeHeroBanner },
          { key: "milestones_master_enabled", value: masterMilestonesEnabled.toString() },
          ...MILESTONE_DEFINITIONS.map((m) => ({
            key: `milestone_${m.id}`,
            value: (individualMilestones[m.id] ?? true).toString(),
          })),
        ]);

        if (overrideRecapConfig) {
          setRecapConfig(overrideRecapConfig);
        }
        toast.success(successMessage || "Configuración guardada correctamente");
        fetchGlobalFile("configuracion", true, true);
      } catch (e) {
        console.error(e);
        toast.error("Error al guardar la configuración");
      } finally {
        setIsSaving(false);
      }
    },
    [
      recapConfig,
      achievementsCriteria,
      themesEnabled,
      animationsEnabled,
      heroBannerEnabled,
      heroBannerMode,
      fantasyCardsEnabled,
      gradientChartsEnabled,
      heroBannerImages,
      activeHeroBanner,
      masterMilestonesEnabled,
      individualMilestones,
      fetchGlobalFile,
    ]
  );

  const handleSave = useCallback(() => {
    void persistConfig();
  }, [persistConfig]);

  const handleRelaunchRecapAnnouncement = useCallback(() => {
    const currentNum = Number.parseInt(recapConfig.announcementVersion, 10);
    const nextVersion = Number.isFinite(currentNum)
      ? String(currentNum + 1)
      : String(Date.now());
    const nextConfig: RecapVisibilityConfig = {
      ...recapConfig,
      announcementVersion: nextVersion,
    };
    void persistConfig(
      nextConfig,
      `Aviso del Recap relanzado (v${nextVersion}) y guardado`
    );
  }, [recapConfig, persistConfig]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("La imagen es demasiado grande. Máximo 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setHeroBannerImages((prev) => [...prev, base64]);
      setActiveHeroBanner(base64);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleRemoveImage = useCallback(
    (urlToRemove: string) => {
      setHeroBannerImages((prev) => {
        const next = prev.filter((url) => url !== urlToRemove);
        if (activeHeroBanner === urlToRemove) {
          setActiveHeroBanner(next[0] || "");
        }
        return next;
      });
    },
    [activeHeroBanner]
  );

  const handleToggleAllMilestones = useCallback((enable: boolean) => {
    setMasterMilestonesEnabled(enable);
    const updatedMap: Record<string, boolean> = {};
    MILESTONE_DEFINITIONS.forEach((m) => {
      updatedMap[m.id] = enable;
    });
    setIndividualMilestones(updatedMap);
  }, []);

  const handleToggleIndividualMilestone = useCallback((id: string, enabled: boolean) => {
    setIndividualMilestones((prev) => ({ ...prev, [id]: enabled }));
  }, []);

  const visualToggles = [
    {
      icon: Palette,
      iconClass: "bg-yellow-100 text-yellow-600",
      title: "Temas especiales para Grandes Vueltas",
      description:
        "Aplica colores personalizados automáticamente y efectos inmersivos en el Tour de Francia, Giro de Italia, Vuelta a España, Monumentos y Clásicas.",
      checked: themesEnabled,
      onChange: setThemesEnabled,
    },
    {
      icon: Zap,
      iconClass: "bg-purple-100 text-purple-600",
      title: "Animaciones de tabla y contadores",
      description:
        "Muestra las filas en cascada y anima los números al cargar usando framer-motion (puede afectar el rendimiento en dispositivos antiguos).",
      checked: animationsEnabled,
      onChange: setAnimationsEnabled,
    },
    {
      icon: ImageIcon,
      iconClass: "bg-teal-100 text-teal-600",
      title: "Cromos de Ciclistas (Efecto Fantasy)",
      description:
        "Muestra retratos de los ciclistas en las tablas principales de clasificación, en lugar de texto plano.",
      checked: fantasyCardsEnabled,
      onChange: setFantasyCardsEnabled,
    },
    {
      icon: Palette,
      iconClass: "bg-pink-100 text-pink-600",
      title: "Gráficos con gradientes",
      description:
        "Activa un degradado colorido semitransparente debajo de las líneas de evolución de los equipos en las zonas de estadísticas.",
      checked: gradientChartsEnabled,
      onChange: setGradientChartsEnabled,
    },
  ];

  return (
    <div className="space-y-6">
      <RecapVisibilityConfigCard
        recapConfig={recapConfig}
        setRecapConfig={setRecapConfig}
        activeSeason={activeSeason || "2026"}
        isSaving={isSaving}
        onSave={handleSave}
        onRelaunchAnnouncement={handleRelaunchRecapAnnouncement}
      />

      <AchievementsCriteriaConfigCard
        achievementsCriteria={achievementsCriteria}
        setAchievementsCriteria={setAchievementsCriteria}
        isSaving={isSaving}
        onSave={handleSave}
      />

      <div className="bg-white border border-neutral-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-neutral-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-neutral-900">Ajustes visuales y de diseño</h2>
              <p className="text-sm text-neutral-500 mt-1">Configura la apariencia, animaciones y comportamiento visual.</p>
            </div>
          </div>
          <Button onClick={handleSave} disabled={isSaving} className="w-full sm:w-auto">
            {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Guardar cambios
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {visualToggles.map((toggle) => {
            const Icon = toggle.icon;
            return (
              <div
                key={toggle.title}
                className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl border border-neutral-200"
              >
                <div className="flex gap-4">
                  <div className={`p-2 rounded-lg h-fit ${toggle.iconClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-neutral-900">{toggle.title}</h3>
                    <p className="text-sm text-neutral-500 mt-1 max-w-xl">{toggle.description}</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer ml-4 shrink-0">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={toggle.checked}
                    onChange={(e) => toggle.onChange(e.target.checked)}
                  />
                  <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            );
          })}

          <HeroBannerConfigSection
            heroBannerEnabled={heroBannerEnabled}
            setHeroBannerEnabled={setHeroBannerEnabled}
            heroBannerMode={heroBannerMode}
            setHeroBannerMode={setHeroBannerMode}
            heroBannerImages={heroBannerImages}
            activeHeroBanner={activeHeroBanner}
            setActiveHeroBanner={setActiveHeroBanner}
            onFileUpload={handleFileUpload}
            onRemoveImage={handleRemoveImage}
          />

          <MilestonesConfigSection
            masterMilestonesEnabled={masterMilestonesEnabled}
            individualMilestones={individualMilestones}
            onToggleAllMilestones={handleToggleAllMilestones}
            onToggleIndividualMilestone={handleToggleIndividualMilestone}
          />
        </div>

        <div className="p-6 border-t border-neutral-200 bg-neutral-50 flex justify-end">
          <Button onClick={handleSave} disabled={isSaving} className="w-full sm:w-auto">
            {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Guardar cambios
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ConfiguracionView;
