import React, { useEffect, useMemo, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { Command } from "cmdk";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Bike,
  Users,
  Flag,
  List,
  Sparkles,
  Trophy,
  LayoutGrid,
  Award,
  Info,
  BarChart3,
  CornerDownLeft,
  X,
  Compass,
  Activity,
  Calendar,
  Swords,
} from "lucide-react";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useComputedStore } from "../../lib/stores/useComputedStore";
import { useShallow } from "zustand/react/shallow";
import { useAuth } from "../../lib/auth/AuthContext";
import { useRecapVisibility } from "../../lib/config/recapConfig";
import { getVal, normalizeStr, formatNumberSpanish } from "../../lib/data-processing";
import { isSameRace } from "../../lib/cyclingDomain";
import { trackEvent } from "../../lib/analytics/trackEvent";
import { cn } from "../../lib/utils";

type SearchCategory = "all" | "cyclists" | "teams" | "races" | "startlists" | "sections";

interface GlobalCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  setView: (view: "public" | "admin") => void;
}

interface IndexedCyclist {
  name: string;
  teamName: string;
  round: string;
  points: number;
  searchKey: string;
}

interface IndexedTeam {
  teamName: string;
  managerName: string;
  order: string;
  points: number;
  rank: number;
  searchKey: string;
}

interface IndexedRace {
  name: string;
  category: string;
  date: string;
  winner: string;
  searchKey: string;
}

interface IndexedStartlist {
  name: string;
  category: string;
  date: string;
  ridersCount: number;
  searchKey: string;
}

interface QuickSection {
  id: string;
  label: string;
  subtitle: string;
  path: string;
  viewMode: "public" | "admin";
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
}

function buildSearchKey(text: string): string {
  return (text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesMultiWordQuery(searchKey: string, rawQuery: string): boolean {
  const tokens = rawQuery
    .trim()
    .split(/\s+/)
    .map((t) => normalizeStr(t))
    .filter(Boolean);
  if (tokens.length === 0) return true;
  const compactKey = searchKey.replace(/\s+/g, "");
  return tokens.every((tok) => searchKey.includes(tok) || compactKey.includes(tok));
}

const PUBLIC_SECTIONS: QuickSection[] = [
  {
    id: "season-puntos",
    label: "Temporada · Clasificación General",
    subtitle: "Ranking de equipos, evolución y tabla diaria",
    path: "/season?seasonSubTab=puntos",
    viewMode: "public",
    icon: Trophy,
    keywords: "temporada clasificacion general ranking puntos evolucion",
  },
  {
    id: "season-rendimiento",
    label: "Temporada · Rendimiento Avanzado",
    subtitle: "Clutch GV, Tasa por día, Índice Poulidor y Proyección",
    path: "/season?seasonSubTab=rendimiento",
    viewMode: "public",
    icon: Activity,
    keywords: "rendimiento clutch poulidor proyeccion paridad tasa puntuacion",
  },
  {
    id: "season-h2h",
    label: "Temporada · Liga Cara a Cara (H2H) y Rivalidades",
    subtitle: "Clasificación virtual H2H, matriz N × N y duelos directos A vs B",
    path: "/season?seasonSubTab=h2h",
    viewMode: "public",
    icon: Swords,
    keywords: "h2h cara a cara rivalidades matriz duelos bestia negra virtual",
  },
  {
    id: "season-multitemporada",
    label: "Temporada · Comparador Multi-Temporada",
    subtitle: "Curva acumulada entre temporadas (2026 vs 2027+) a la misma fecha del calendario",
    path: "/season?seasonSubTab=multitemporada",
    viewMode: "public",
    icon: Calendar,
    keywords: "multitemporada multi temporada comparar 2026 2027 curva acumulada interanual fecha corte historico",
  },
  {
    id: "season-recap",
    label: "Temporada · Resumen Visual Recap (Wrapped)",
    subtitle: "Presentación interactiva de 6 diapositivas, tarjeta Mi Equipo y póster PNG para WhatsApp",
    path: "/season?seasonSubTab=recap",
    viewMode: "public",
    icon: Sparkles,
    keywords: "recap wrapped resumen visual diapositivas poster whatsapp story tarjeta compartir",
  },
  {
    id: "season-logros",
    label: "Temporada · Álbum de Logros Pixel Art",
    subtitle: "20 medallas desbloqueables por mánager, XP de prestigio, medallero y vitrina PNG",
    path: "/season?seasonSubTab=logros",
    viewMode: "public",
    icon: Award,
    keywords: "logros medallas album vitrina trofeos pixel art xp prestigio coleccion medallero",
  },
  {
    id: "draft-estrategia",
    label: "Draft · Estrategia de Mánagers",
    subtitle: "VOR, ADN radar, Dependencia, Mala Suerte y Maillot Blanco",
    path: "/draft?draftSubTab=estrategia",
    viewMode: "public",
    icon: LayoutGrid,
    keywords: "draft estrategia vor robos bluffs radar adn mala suerte maillot blanco sub25",
  },
  {
    id: "startlist-predictor",
    label: "Startlists y Predictor xPts",
    subtitle: "Previa pre-carrera, puntos esperados por equipo y lista de salida",
    path: "/startlist",
    viewMode: "public",
    icon: Sparkles,
    keywords: "predictor xpts previa pronostico favoritos startlist salida",
  },
  {
    id: "hall-of-fame",
    label: "Salón de la Fama",
    subtitle: "Palmarés histórico, podios y premios especiales por temporada",
    path: "/hall-of-fame",
    viewMode: "public",
    icon: Award,
    keywords: "salon fama historico campeones maillots premios palmares",
  },
  {
    id: "cyclists-comparativa",
    label: "Ciclistas · Comparativa Cara a Cara",
    subtitle: "Compara dos corredores frente a frente",
    path: "/cyclists?cyclistsSubTab=comparaciones",
    viewMode: "public",
    icon: Bike,
    keywords: "comparar comparativa cara a cara ciclistas corredores",
  },
  {
    id: "info",
    label: "Información y Reglas",
    subtitle: "Normativa de la liga, calendario y baremo de puntos",
    path: "/info",
    viewMode: "public",
    icon: Info,
    keywords: "informacion reglas normativa baremo calendario ayuda",
  },
];

const ADMIN_SECTIONS: QuickSection[] = [
  {
    id: "admin-analytics",
    label: "Admin · Estadísticas y Salud de Datos",
    subtitle: "Uso real de la liga y auditoría automática del Excel",
    path: "/admin",
    viewMode: "admin",
    icon: BarChart3,
    keywords: "admin estadisticas analitica salud datos auditoria",
  },
];

export const GlobalCommandPalette: React.FC<GlobalCommandPaletteProps> = ({
  open,
  onOpenChange,
  setView,
}) => {
  const navigate = useNavigate();
  const { isAdmin, isSupabaseConfigured } = useAuth();
  const { availability: recapAvailability } = useRecapVisibility();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<SearchCategory>("all");

  const {
    files,
    selectedSeason,
    activeSeason,
    availableSeasons,
    setSelectedSeason,
  } = useDataStore(
    useShallow((s) => ({
      files: s.files,
      selectedSeason: s.selectedSeason,
      activeSeason: s.activeSeason,
      availableSeasons: s.availableSeasons,
      setSelectedSeason: s.setSelectedSeason,
    }))
  );

  const {
    leaderboard,
    uniqueRaces,
    raceWinners,
    cyclistMetadata,
    playerByCyclist,
    playerTeamMap,
    cyclistRoundMap,
    raceCategoryByName,
  } = useComputedStore(
    useShallow((s) => ({
      leaderboard: s.leaderboard,
      uniqueRaces: s.uniqueRaces,
      raceWinners: s.raceWinners,
      cyclistMetadata: s.cyclistMetadata,
      playerByCyclist: s.playerByCyclist,
      playerTeamMap: s.playerTeamMap,
      cyclistRoundMap: s.cyclistRoundMap,
      raceCategoryByName: s.raceCategoryByName,
    }))
  );

  // Close palette on Escape (global Cmd+K / Ctrl+K / "/" shortcuts live in App.tsx)
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onOpenChange(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  // Reset search state when closing
  useEffect(() => {
    if (!open) {
      setSearch("");
      setCategory("all");
    }
  }, [open]);

  // Lock body scroll while palette is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Build lookup of race metadata (category & date) from carreras sheet
  const raceCalendarMeta = useMemo(() => {
    const rows = Array.isArray(files?.carreras?.data) ? files.carreras.data : [];
    return rows
      .map((r) => ({
        name: String(getVal(r, "Carrera") || getVal(r, "Prueba") || "").trim(),
        category: String(getVal(r, "Categoría") || getVal(r, "Categoria") || "").trim(),
        date: String(getVal(r, "Fecha") || "").trim(),
      }))
      .filter((r) => Boolean(r.name));
  }, [files?.carreras?.data]);

  const findRaceMeta = useCallback(
    (raceName: string) => {
      const directCat = raceCategoryByName[raceName] || "";
      const calMatch = raceCalendarMeta.find((c) => isSameRace(c.name, raceName));
      return {
        category: directCat || calMatch?.category || "",
        date: calMatch?.date || "",
      };
    },
    [raceCalendarMeta, raceCategoryByName]
  );

  // 1. Indexed Teams (Managers) — leaderboard + elecciones fallback
  const indexedTeams = useMemo<IndexedTeam[]>(() => {
    const filtered = (leaderboard || []).filter(
      (p) => p.nombreEquipo !== "No draft" && p.jugador !== "No draft"
    );
    if (filtered.length > 0) {
      return filtered.map((p, idx) => ({
        teamName: p.nombreEquipo || p.jugador,
        managerName: p.jugador,
        order: p.orden || "",
        points: Number(p.puntos || 0),
        rank: p.pos ?? idx + 1,
        searchKey: buildSearchKey(`${p.nombreEquipo} ${p.jugador} ${p.orden || ""}`),
      }));
    }

    // Fallback directly from elecciones if season has draft loaded without results yet
    const eleccionesRows = Array.isArray(files?.elecciones?.data) ? files.elecciones.data : [];
    const seen = new Map<string, IndexedTeam>();
    eleccionesRows.forEach((row) => {
      const jugador = String(getVal(row, "Nombre_TG") || getVal(row, "Jugador") || "").trim();
      const equipo = String(getVal(row, "Nombre_Equipo") || jugador).trim();
      if (!equipo || equipo === "No draft" || seen.has(equipo)) return;
      seen.set(equipo, {
        teamName: equipo,
        managerName: jugador || equipo,
        order: "",
        points: 0,
        rank: seen.size + 1,
        searchKey: buildSearchKey(`${equipo} ${jugador}`),
      });
    });
    return Array.from(seen.values());
  }, [leaderboard, files?.elecciones?.data]);

  // 2. Indexed Cyclists — metadata + playerByCyclist + raw elecciones/ciclistas fallback
  const indexedCyclists = useMemo<IndexedCyclist[]>(() => {
    const names = new Set<string>(Object.keys(cyclistMetadata || {}));
    Object.keys(playerByCyclist || {}).forEach((n) => names.add(n));

    if (names.size === 0) {
      const eleccionesRows = Array.isArray(files?.elecciones?.data) ? files.elecciones.data : [];
      eleccionesRows.forEach((r) => {
        const n = String(getVal(r, "Ciclista") || "").trim();
        if (n) names.add(n);
      });
      const ciclistasRows = Array.isArray(files?.ciclistas?.data) ? files.ciclistas.data : [];
      ciclistasRows.forEach((r) => {
        const n = String(getVal(r, "Ciclista") || "").trim();
        if (n) names.add(n);
      });
    }

    const list: IndexedCyclist[] = [];
    names.forEach((name) => {
      const meta = cyclistMetadata[name];
      const player = playerByCyclist[name] || "";
      const teamName =
        player && player !== "No draft"
          ? playerTeamMap[player] || player
          : "Libre (No draft)";
      const round = cyclistRoundMap[name] || meta?.ronda || "";
      const points = Number(meta?.puntosTotales || 0);
      list.push({
        name,
        teamName,
        round,
        points,
        searchKey: buildSearchKey(`${name} ${teamName} ${player} ${round} ${meta?.equipoBreve || ""}`),
      });
    });

    list.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
    return list;
  }, [
    cyclistMetadata,
    playerByCyclist,
    playerTeamMap,
    cyclistRoundMap,
    files?.elecciones?.data,
    files?.ciclistas?.data,
  ]);

  // 3. Indexed Completed Races
  const indexedRaces = useMemo<IndexedRace[]>(() => {
    return (uniqueRaces || [])
      .map((name) => {
        const meta = findRaceMeta(name);
        const winner = raceWinners[name] || "";
        return {
          name,
          category: meta.category,
          date: meta.date,
          winner,
          searchKey: buildSearchKey(`${name} ${meta.category} ${meta.date} ${winner}`),
        };
      })
      .reverse();
  }, [uniqueRaces, findRaceMeta, raceWinners]);

  // 4. Indexed Startlists
  const indexedStartlists = useMemo<IndexedStartlist[]>(() => {
    const raw = files?.startlist?.data;
    const arr = Array.isArray(raw) ? raw : raw ? [raw] : [];
    return arr
      .filter((sl) => sl && sl.carrera)
      .map((sl) => {
        const name = String(sl.carrera).trim();
        const meta = findRaceMeta(name);
        const ridersCount = Array.isArray(sl.resultados)
          ? sl.resultados.reduce(
              (acc, g) => acc + (Array.isArray(g.ciclistas) ? g.ciclistas.length : 0),
              0
            )
          : 0;
        return {
          name,
          category: meta.category,
          date: meta.date,
          ridersCount,
          searchKey: buildSearchKey(`${name} ${meta.category} ${meta.date} startlist predictor xpts`),
        };
      });
  }, [files?.startlist?.data, findRaceMeta]);

  const isSeasonEmpty =
    indexedTeams.length === 0 &&
    indexedCyclists.length === 0 &&
    indexedRaces.length === 0 &&
    indexedStartlists.length === 0;

  const fallbackSeason = useMemo(() => {
    if (activeSeason && activeSeason !== selectedSeason) return activeSeason;
    const other = (availableSeasons || []).find((s) => s !== selectedSeason);
    return other || (selectedSeason !== "2026" ? "2026" : null);
  }, [activeSeason, availableSeasons, selectedSeason]);

  const hasQuery = search.trim().length > 0;

  const filteredTeams = useMemo(() => {
    if (category !== "all" && category !== "teams") return [];
    const matches = hasQuery
      ? indexedTeams.filter((t) => matchesMultiWordQuery(t.searchKey, search))
      : indexedTeams;
    return matches.slice(0, hasQuery ? 12 : 6);
  }, [indexedTeams, hasQuery, search, category]);

  const filteredCyclists = useMemo(() => {
    if (category !== "all" && category !== "cyclists") return [];
    const matches = hasQuery
      ? indexedCyclists.filter((c) => matchesMultiWordQuery(c.searchKey, search))
      : indexedCyclists;
    return matches.slice(0, hasQuery ? 16 : 6);
  }, [indexedCyclists, hasQuery, search, category]);

  const filteredRaces = useMemo(() => {
    if (category !== "all" && category !== "races") return [];
    const matches = hasQuery
      ? indexedRaces.filter((r) => matchesMultiWordQuery(r.searchKey, search))
      : indexedRaces;
    return matches.slice(0, hasQuery ? 12 : 5);
  }, [indexedRaces, hasQuery, search, category]);

  const filteredStartlists = useMemo(() => {
    if (category !== "all" && category !== "startlists") return [];
    const matches = hasQuery
      ? indexedStartlists.filter((sl) => matchesMultiWordQuery(sl.searchKey, search))
      : indexedStartlists;
    return matches.slice(0, hasQuery ? 12 : 5);
  }, [indexedStartlists, hasQuery, search, category]);

  const filteredSections = useMemo(() => {
    if (category !== "all" && category !== "sections") return [];
    const visiblePublicSections = PUBLIC_SECTIONS.filter((sec) => {
      if (sec.id === "season-recap") {
        return recapAvailability.isSeasonRecapVisible || isAdmin;
      }
      return true;
    }).map((sec) => {
      if (
        sec.id === "season-recap" &&
        isAdmin &&
        !recapAvailability.isSeasonRecapVisible
      ) {
        return {
          ...sec,
          label: `${sec.label} (Oculto al público)`,
        };
      }
      return sec;
    });
    const allSecs = isAdmin
      ? [...visiblePublicSections, ...ADMIN_SECTIONS]
      : visiblePublicSections;
    if (!hasQuery) return allSecs;
    return allSecs.filter((s) =>
      matchesMultiWordQuery(buildSearchKey(`${s.label} ${s.subtitle} ${s.keywords}`), search)
    );
  }, [isAdmin, recapAvailability.isSeasonRecapVisible, hasQuery, search, category]);

  const handleSelect = useCallback(
    (
      path: string,
      viewMode: "public" | "admin",
      entityType: string,
      targetLabel: string
    ) => {
      setView(viewMode);
      navigate(path);
      onOpenChange(false);
      trackEvent("search_jump", {
        entityType,
        target: targetLabel,
      });
    },
    [navigate, onOpenChange, setView]
  );

  if (!open) return null;

  const isMac =
    typeof navigator !== "undefined" &&
    /Mac|iPod|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

  const filterTabs: Array<{ id: SearchCategory; label: string }> = [
    { id: "all", label: "Todo" },
    { id: "cyclists", label: "Ciclistas" },
    { id: "teams", label: "Equipos" },
    { id: "races", label: "Carreras" },
    { id: "startlists", label: "Startlists" },
    { id: "sections", label: "Secciones" },
  ];

  const hasResults =
    filteredTeams.length > 0 ||
    filteredCyclists.length > 0 ||
    filteredRaces.length > 0 ||
    filteredStartlists.length > 0 ||
    filteredSections.length > 0;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[8vh] sm:pt-[11vh] px-3 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Buscador Global Instantáneo"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/55 dark:bg-black/75 backdrop-blur-xs transition-opacity"
        onClick={() => onOpenChange(false)}
      />

      {/* Command Panel */}
      <Command
        shouldFilter={false}
        loop
        className="relative z-10 w-full max-w-2xl bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-[#2f3644]">
          <Search className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <Command.Input
            autoFocus
            value={search}
            onValueChange={setSearch}
            placeholder={`Buscar en Temporada ${selectedSeason} (ciclista, equipo, carrera, startlist)...`}
            className="flex-1 bg-transparent text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpiar búsqueda"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#242934] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] rounded-md hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-100 dark:border-[#262b36] bg-slate-50/70 dark:bg-[#15181e] overflow-x-auto [&::-webkit-scrollbar]:hidden">
          {filterTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCategory(t.id)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                category === t.id
                  ? "bg-white dark:bg-[#242934] text-slate-950 dark:text-amber-300 shadow-2xs border border-slate-200/80 dark:border-[#343b4a]"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Empty Season Notice */}
        {isSeasonEmpty && (
          <div className="mx-3 mt-3 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
              <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                La <strong>Temporada {selectedSeason}</strong> no tiene ciclistas, equipos ni carreras cargadas todavía.
              </span>
            </div>
            {fallbackSeason && (
              <button
                type="button"
                onClick={() => setSelectedSeason(fallbackSeason, isSupabaseConfigured)}
                className="px-3 py-1 rounded-lg bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-semibold hover:bg-slate-800 dark:hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cambiar a Temporada {fallbackSeason}
              </button>
            )}
          </div>
        )}

        {/* Results List */}
        <Command.List className="overflow-y-auto p-2.5 space-y-3 flex-1 min-h-[180px]">
          {!hasResults && (
            <div className="py-10 px-4 text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {search
                  ? `No se encontraron coincidencias para «${search}» en Temporada ${selectedSeason}`
                  : `Sin elementos en esta categoría para Temporada ${selectedSeason}`}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {isSeasonEmpty && fallbackSeason
                  ? `Cambia a la Temporada ${fallbackSeason} con el botón superior para buscar ciclistas, equipos y carreras.`
                  : "Prueba con otro apellido, mánager, carrera o cambia el filtro superior."}
              </p>
            </div>
          )}

          {/* Teams Group */}
          {filteredTeams.length > 0 && (
            <Command.Group
              heading={
                <span className="px-2 py-1 text-[11px] font-bold tracking-wide text-slate-500 dark:text-slate-400 block">
                  Equipos y Mánagers
                </span>
              }
            >
              {filteredTeams.map((team) => (
                <Command.Item
                  key={`team-${team.teamName}`}
                  value={`team-${team.teamName}`}
                  onSelect={() =>
                    handleSelect(
                      `/team?selected_team=${encodeURIComponent(team.teamName)}`,
                      "public",
                      "team",
                      team.teamName
                    )
                  }
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer text-sm text-slate-800 dark:text-slate-100 data-[selected=true]:bg-amber-50 dark:data-[selected=true]:bg-amber-400/15 data-[selected=true]:text-slate-950 dark:data-[selected=true]:text-amber-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Users className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{team.teamName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {team.managerName} · #{team.rank} en la general
                      </p>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                    {formatNumberSpanish(team.points)} pts
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {/* Cyclists Group */}
          {filteredCyclists.length > 0 && (
            <Command.Group
              heading={
                <span className="px-2 py-1 text-[11px] font-bold tracking-wide text-slate-500 dark:text-slate-400 block">
                  Ciclistas
                </span>
              }
            >
              {filteredCyclists.map((c) => (
                <Command.Item
                  key={`cyclist-${c.name}`}
                  value={`cyclist-${c.name}`}
                  onSelect={() =>
                    handleSelect(
                      `/cyclists?cyclistsSubTab=detalle&selected_cyclist=${encodeURIComponent(c.name)}`,
                      "public",
                      "cyclist",
                      c.name
                    )
                  }
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer text-sm text-slate-800 dark:text-slate-100 data-[selected=true]:bg-amber-50 dark:data-[selected=true]:bg-amber-400/15 data-[selected=true]:text-slate-950 dark:data-[selected=true]:text-amber-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Bike className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{c.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {c.teamName}
                        {c.round ? ` · Ronda ${c.round}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                    {formatNumberSpanish(c.points)} pts
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {/* Startlists & Predictor Group */}
          {filteredStartlists.length > 0 && (
            <Command.Group
              heading={
                <span className="px-2 py-1 text-[11px] font-bold tracking-wide text-slate-500 dark:text-slate-400 block">
                  Startlists y Previa xPts
                </span>
              }
            >
              {filteredStartlists.map((sl) => (
                <Command.Item
                  key={`startlist-${sl.name}`}
                  value={`startlist-${sl.name}`}
                  onSelect={() =>
                    handleSelect(
                      `/startlist?race=${encodeURIComponent(sl.name)}`,
                      "public",
                      "startlist",
                      sl.name
                    )
                  }
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer text-sm text-slate-800 dark:text-slate-100 data-[selected=true]:bg-amber-50 dark:data-[selected=true]:bg-amber-400/15 data-[selected=true]:text-slate-950 dark:data-[selected=true]:text-amber-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <List className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{sl.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        Startlist + xPts
                        {sl.category ? ` · ${sl.category}` : ""}
                        {sl.date ? ` · ${sl.date}` : ""}
                        {` · ${sl.ridersCount} ciclistas`}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                    Abrir previa
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {/* Races (Classification) Group */}
          {filteredRaces.length > 0 && (
            <Command.Group
              heading={
                <span className="px-2 py-1 text-[11px] font-bold tracking-wide text-slate-500 dark:text-slate-400 block">
                  Carreras (Clasificación)
                </span>
              }
            >
              {filteredRaces.map((race) => (
                <Command.Item
                  key={`race-${race.name}`}
                  value={`race-${race.name}`}
                  onSelect={() =>
                    handleSelect(
                      `/race?race=${encodeURIComponent(race.name)}`,
                      "public",
                      "race",
                      race.name
                    )
                  }
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer text-sm text-slate-800 dark:text-slate-100 data-[selected=true]:bg-amber-50 dark:data-[selected=true]:bg-amber-400/15 data-[selected=true]:text-slate-950 dark:data-[selected=true]:text-amber-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Flag className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{race.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {race.category || "Carrera"}
                        {race.date ? ` · ${race.date}` : ""}
                        {race.winner ? ` · Ganador: ${race.winner}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                    Ver clasificación
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {/* Quick Sections Group */}
          {filteredSections.length > 0 && (
            <Command.Group
              heading={
                <span className="px-2 py-1 text-[11px] font-bold tracking-wide text-slate-500 dark:text-slate-400 block">
                  Secciones y Herramientas
                </span>
              }
            >
              {filteredSections.map((sec) => {
                const Icon = sec.icon;
                return (
                  <Command.Item
                    key={sec.id}
                    value={sec.id}
                    onSelect={() =>
                      handleSelect(sec.path, sec.viewMode, "section", sec.label)
                    }
                    className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer text-sm text-slate-800 dark:text-slate-100 data-[selected=true]:bg-amber-50 dark:data-[selected=true]:bg-amber-400/15 data-[selected=true]:text-slate-950 dark:data-[selected=true]:text-amber-200 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{sec.label}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {sec.subtitle}
                        </p>
                      </div>
                    </div>
                    <Compass className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </Command.Item>
                );
              })}
            </Command.Group>
          )}
        </Command.List>

        {/* Built-in Usage Guide Footer */}
        <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-[#2f3644] bg-slate-50 dark:bg-[#15181e] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] font-mono text-[10px]">
                ↑↓
              </kbd>
              <span>mover</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="inline-flex items-center px-1.5 py-0.5 rounded bg-white dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] font-mono text-[10px]">
                <CornerDownLeft className="w-2.5 h-2.5" />
              </kbd>
              <span>abrir</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] font-mono text-[10px]">
                {isMac ? "⌘K" : "Ctrl+K"}
              </kbd>
              <span>o</span>
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] font-mono text-[10px]">
                /
              </kbd>
            </span>
          </div>
          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Temp. {selectedSeason} · {indexedCyclists.length} ciclistas · {indexedTeams.length} equipos · {indexedRaces.length} carreras
          </span>
        </div>
      </Command>
    </div>,
    document.body
  );
};
