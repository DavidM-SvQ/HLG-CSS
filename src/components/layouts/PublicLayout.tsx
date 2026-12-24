import React, { Suspense, useState, useEffect } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { cn } from "../../lib/utils";
import { List, LayoutGrid } from "lucide-react";
import { TableSkeleton } from "../ui/Skeleton";
import { useDataStore } from "../../lib/stores/useDataStore";
import type { ConfigItemRow } from "../../lib/types";
import { HeroContextBanner } from "./HeroContextBanner";
import { MyTeamSummaryBanner } from "./MyTeamSummaryBanner";
import { RecapAnnouncementBanner } from "../recap/RecapAnnouncementBanner";
import { useTheme } from "../../lib/theme/ThemeContext";
import {
  PixelTrophy,
  PixelCheckeredFlag,
  PixelClipboard,
  PixelTeamUsers,
  PixelBike,
  PixelDraftGrid,
  PixelCrown,
  PixelInfo,
} from "../ui/PixelArtIcons";
import { lazyWithRetry } from "../../lib/utils/lazyWithRetry";

const EMPTY_CONFIG: ConfigItemRow[] = [];

const StartlistView = lazyWithRetry(() => import("../tabs/StartlistView").then(m => ({ default: m.StartlistView })));
const RaceView = lazyWithRetry(() => import("../tabs/RaceView").then(m => ({ default: m.RaceView })));
const TeamView = lazyWithRetry(() => import("../tabs/TeamView").then(m => ({ default: m.TeamView })));
const CyclistsView = lazyWithRetry(() => import("../tabs/CyclistsView").then(m => ({ default: m.CyclistsView })));
const SeasonView = lazyWithRetry(() => import("../tabs/SeasonView").then(m => ({ default: m.SeasonView })));
const HallOfFameView = lazyWithRetry(() => import("../tabs/HallOfFameView").then(m => ({ default: m.HallOfFameView })));
const InfoView = lazyWithRetry(() => import("../tabs/InfoView").then(m => ({ default: m.InfoView })));
const DraftView = lazyWithRetry(() => import("../tabs/DraftView").then(m => ({ default: m.DraftView })));

export function PublicLayout() {
  const location = useLocation();
  const { mobileTableView, setMobileTableView } = useTheme();
  const configuracionData = useDataStore((s) => s.files.configuracion?.data || EMPTY_CONFIG);

  const getValue = (key: string, defaultValue: any) => {
    const item = configuracionData.find((item: any) => item.key === key);
    if (item === undefined) return defaultValue;
    if (item.value === "true") return true;
    if (item.value === "false") return false;
    return item.value;
  };

  const heroBannerEnabled = getValue("hero_banner_enabled", true);
  const heroBannerMode = getValue("hero_banner_mode", "static");
  const heroBannerImages = getValue("hero_banner_images", [
    // Famous Climbs & Locations
    "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Mont_Ventoux_090927.jpg/1200px-Mont_Ventoux_090927.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Alpe-dhuez-arrivee-tour.jpg/1200px-Alpe-dhuez-arrivee-tour.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Col_tourmalet_01.jpg/1280px-Col_tourmalet_01.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/2015_Mountain_pass_cycling_milestone_at_the_Col_du_Tourmalet_in_France_ascending_from_Sainte_Marie_de_Campan.jpg/1280px-2015_Mountain_pass_cycling_milestone_at_the_Col_du_Tourmalet_in_France_ascending_from_Sainte_Marie_de_Campan.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Passo_del_Gavia.jpg/1280px-Passo_del_Gavia.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Gavia_Pass%2C_Lombardy%2C_Italy_%28July_4_2004%29.jpg/1280px-Gavia_Pass%2C_Lombardy%2C_Italy_%28July_4_2004%29.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Passo_del_Mortirolo.JPG/1280px-Passo_del_Mortirolo.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/Stelvio_Pass_Bolzano_side_1.jpg/1280px-Stelvio_Pass_Bolzano_side_1.jpg",
    
    // Classics, Pavé, & Chapels
    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Pav%C3%A9%2C_100%C3%A8me_Paris-Roubaix.001.jpg/1280px-Pav%C3%A9%2C_100%C3%A8me_Paris-Roubaix.001.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Trou%C3%A9e_d%27Arenberg.jpg/1280px-Trou%C3%A9e_d%27Arenberg.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/Velodrome_de_Roubaix_1899.jpg/1280px-Velodrome_de_Roubaix_1899.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Theo_Vienne%2C_Founder_of_Paris-Roubaix%2C_circa_1896.jpg/1280px-Theo_Vienne%2C_Founder_of_Paris-Roubaix%2C_circa_1896.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Geraardsbergen_-_Oudeberg_top_2.jpg/1280px-Geraardsbergen_-_Oudeberg_top_2.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Madonna_del_Ghisallo.jpg/1280px-Madonna_del_Ghisallo.jpg",
    
    // Racing, Peloton & Grand Tours
    "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/TourDeFrance_2005_07_09.jpg/1280px-TourDeFrance_2005_07_09.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Wielrennen%2C_Tour_de_France_1903%2C_SFA001006411.jpg/1280px-Wielrennen%2C_Tour_de_France_1903%2C_SFA001006411.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Raymond_Poulidor%2C_Jacques_Anquetil_and_Federico_Bahamontes_podium%2C_Tour_de_France_1964_%28cropped%29.jpg/1280px-Raymond_Poulidor%2C_Jacques_Anquetil_and_Federico_Bahamontes_podium%2C_Tour_de_France_1964_%28cropped%29.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/Bernard_Hinault_1978.jpg/1280px-Bernard_Hinault_1978.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Giro_d%27Italia_2021%2C_Stage_15.jpg/1280px-Giro_d%27Italia_2021%2C_Stage_15.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/Borg%C3%A5_rund.jpg/1280px-Borg%C3%A5_rund.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Masson_flameng.jpg/1280px-Masson_flameng.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Tour_of_gippsland_final_stage.jpg/1280px-Tour_of_gippsland_final_stage.jpg",
    
    // Photo Finish & Sprint
    "https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Triple_dead-heat.jpg/1280px-Triple_dead-heat.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Bundesarchiv_Bild_183-1987-0822-034%2C_Sabine_Busch%2C_Cornelia_Ulrich.jpg/1280px-Bundesarchiv_Bild_183-1987-0822-034%2C_Sabine_Busch%2C_Cornelia_Ulrich.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/GGF_Race7d.jpg/1280px-GGF_Race7d.jpg",

    // High Quality Unsplash Cycling Photos
    "https://images.unsplash.com/photo-1541625602330-2277a4c46182?q=80&w=2070&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=2070&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=2070&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1582215286561-12fbd6c9057b?q=80&w=2070&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1579298245842-88085732b77f?q=80&w=2070&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1511994298241-608e28f14fde?q=80&w=2070&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1526401485004-46910ec6702d?q=80&w=2070&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1578160455420-7469a4739fc9?q=80&w=2070&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1600742116045-8c760d62c1cf?q=80&w=2070&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1471506480208-91b3a4cc78be?q=80&w=2070&auto=format&fit=crop"
  ]);
  const activeHeroBanner = getValue("active_hero_banner", heroBannerImages[0]);

  // Handle random image selection on mount
  const [randomBanner] = useState(() => {
    if (heroBannerImages && heroBannerImages.length > 0) {
      const randomIndex = Math.floor(Math.random() * heroBannerImages.length);
      return heroBannerImages[randomIndex];
    }
    return activeHeroBanner;
  });

  const displayBanner = heroBannerMode === "random" ? randomBanner : activeHeroBanner;

  // Scroll to top on route change to make transition smoother
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname]);

  const tabs = [
    { id: "season", icon: PixelTrophy, label: "Resultados temporada", path: "/season" },
    { id: "race", icon: PixelCheckeredFlag, label: "Clasificación de la carrera", path: "/race" },
    { id: "startlist", icon: PixelClipboard, label: "Startlist carrera", path: "/startlist" },
    { id: "team", icon: PixelTeamUsers, label: "Equipos", path: "/team" },
    { id: "cyclists", icon: PixelBike, label: "Ciclistas", path: "/cyclists" },
    { id: "draft", icon: PixelDraftGrid, label: "Draft", path: "/draft" },
    { id: "hall-of-fame", icon: PixelCrown, label: "Salón de la Fama", path: "/hall-of-fame" },
    { id: "info", icon: PixelInfo, label: "Información", path: "/info" },
  ];

  const isHome = location.pathname === "/" || location.pathname === "/season";
  const activeTab =
    tabs.find((t) => location.pathname.startsWith(t.path)) || tabs[0];

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Contextual Hero Banner (full roadbook hero on /season, compact live race bar on other tabs) */}
      <HeroContextBanner
        isHome={isHome}
        heroBannerEnabled={heroBannerEnabled}
        displayBanner={displayBanner}
        currentTabLabel={activeTab.label}
        currentTabPath={activeTab.path}
      />

      {/* Public Tabs Navigation */}
      <div className="flex items-center justify-start sm:justify-center lg:justify-start gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] relative">
        {tabs.map((tab) => {
          const isActive = location.pathname.startsWith(tab.path) || (tab.path === "/season" && location.pathname === "/");
          return (
            <Link
              key={tab.id}
              to={tab.path}
              className={cn(
                "relative flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-sm whitespace-nowrap transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40",
                isActive
                  ? "text-slate-950 dark:text-amber-300"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800/70",
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="active-tab-bg"
                  className="absolute inset-0 bg-amber-100/90 dark:bg-amber-400/15 border border-amber-300/80 dark:border-amber-400/35 rounded-xl"
                  initial={false}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <tab.icon className={cn("w-4 h-4 shrink-0 transition-opacity", isActive ? "opacity-100" : "opacity-85")} />
                {tab.label}
              </span>
            </Link>
          )
        })}
      </div>

      {/* Seasonal Recap Announcement Banner (when active) */}
      <RecapAnnouncementBanner />

      {/* Personalized Favorite Team Quick Summary Banner */}
      <MyTeamSummaryBanner />

      {/* Mobile-only Table Display Mode Switcher (Lista por defecto vs Tarjetas) */}
      <div className="flex md:hidden items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#1a1d24] border border-slate-200/80 dark:border-[#2f3644] shadow-2xs">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Vista de tablas
        </span>
        <div
          role="group"
          aria-label="Modo de visualización de tablas en móvil"
          className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#242934] border border-slate-200/70 dark:border-[#343b4a]"
        >
          <button
            type="button"
            onClick={() => setMobileTableView("list")}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer",
              mobileTableView === "list"
                ? "bg-white dark:bg-[#1a1d24] text-slate-900 dark:text-amber-300 shadow-2xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            )}
          >
            <List className="w-3.5 h-3.5" />
            <span>Lista</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTableView("cards")}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer",
              mobileTableView === "cards"
                ? "bg-white dark:bg-[#1a1d24] text-slate-900 dark:text-amber-300 shadow-2xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            )}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Tarjetas</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <Suspense fallback={<div className="p-8"><TableSkeleton rows={8} /></div>}>
        <motion.div
          key={location.pathname.split("/")[1] || "season"}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="w-full"
        >
          <Routes location={location}>
            <Route path="/" element={<Navigate to={{ pathname: "/season", search: location.search, hash: location.hash }} replace />} />
            <Route path="/season" element={<SeasonView />} />
            <Route path="/race" element={<RaceView />} />
            <Route path="/team" element={<TeamView />} />
            <Route path="/cyclists" element={<CyclistsView />} />
            <Route path="/ciclistas" element={<Navigate to={{ pathname: "/cyclists", search: location.search, hash: location.hash }} replace />} />
            <Route path="/startlist" element={<StartlistView />} />
            <Route path="/draft" element={<DraftView />} />
            <Route path="/hall-of-fame" element={<HallOfFameView />} />
            <Route path="/info" element={<InfoView />} />
          </Routes>
        </motion.div>
      </Suspense>
    </div>
  );
}
