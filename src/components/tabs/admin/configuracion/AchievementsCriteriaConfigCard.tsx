import React, { useEffect, useMemo, useState } from "react";
import {
  Save,
  Loader2,
  RotateCcw,
  Users,
  ChevronDown,
  SlidersHorizontal,
  AlertTriangle,
  Lightbulb,
  Check,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Button } from "../../../ui/button";
import { PixelBadgeShield } from "../../../ui/PixelArtIcons";
import {
  AchievementPixelIcon,
  CATEGORY_LABELS,
  RARITY_META,
} from "../../../achievements/AchievementPixelIcon";
import {
  ACHIEVEMENT_FIELD_SPECS,
  AchievementCriteriaEntry,
  AchievementsCriteriaMap,
  DEFAULT_ACHIEVEMENTS_CRITERIA,
  RARITY_XP_BANDS,
  cloneDefaultAchievementsCriteria,
  getRarityFromXp,
  suggestPrestigeFromHolders,
} from "../../../../lib/achievements/achievementsConfig";
import { useLeagueAchievements } from "../../../../lib/achievements/useLeagueAchievements";
import {
  AchievementCategory,
  AchievementRarity,
} from "../../../../lib/achievements/types";
import { cn } from "../../../../lib/utils";

interface AchievementsCriteriaConfigCardProps {
  achievementsCriteria: AchievementsCriteriaMap;
  setAchievementsCriteria: React.Dispatch<
    React.SetStateAction<AchievementsCriteriaMap>
  >;
  isSaving: boolean;
  onSave: () => void;
}

const CATEGORY_OPTIONS: AchievementCategory[] = [
  "dominio",
  "especialidad",
  "estrategia",
  "epica",
];

const RARITY_OPTIONS: AchievementRarity[] = [
  "legendary",
  "epic",
  "rare",
  "common",
];

type AdminSortKey =
  | "default"
  | "rarity"
  | "category"
  | "holders"
  | "xp"
  | "title"
  | "enabled";

const RARITY_RANK: Record<AchievementRarity, number> = {
  legendary: 4,
  epic: 3,
  rare: 2,
  common: 1,
};

const CATEGORY_RANK: Record<AchievementCategory, number> = {
  dominio: 1,
  especialidad: 2,
  estrategia: 3,
  epica: 4,
};

function getRealismBand(holdersCount: number, totalManagers: number) {
  if (totalManagers === 0) {
    return {
      label: "Sin datos",
      badgeClass:
        "bg-slate-100 dark:bg-[#242934] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-[#343b4a]",
      barClass: "bg-slate-400",
    };
  }
  const pct = Math.round((holdersCount / totalManagers) * 100);
  if (holdersCount === 0) {
    return {
      label: "Nadie aún",
      badgeClass:
        "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30",
      barClass: "bg-rose-500",
    };
  }
  if (pct <= 25) {
    return {
      label: "Exclusivo",
      badgeClass:
        "bg-amber-50 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-400/30",
      barClass: "bg-amber-500",
    };
  }
  if (pct <= 65) {
    return {
      label: "Equilibrado",
      badgeClass:
        "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30",
      barClass: "bg-emerald-500",
    };
  }
  return {
    label: "Frecuente",
    badgeClass:
      "bg-sky-50 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-500/30",
    barClass: "bg-sky-500",
  };
}

interface FreeNumericInputProps {
  value: number;
  min: number;
  max: number;
  ariaLabel: string;
  onCommit: (nextVal: number) => void;
  className?: string;
}

const FreeNumericInput: React.FC<FreeNumericInputProps> = ({
  value,
  min,
  max,
  ariaLabel,
  onCommit,
  className,
}) => {
  const [draft, setDraft] = useState<string>(String(value));
  const [isFocused, setIsFocused] = useState(false);

  // Sync external changes (stepper +/- buttons or Reset Defaults) when not actively editing
  useEffect(() => {
    if (!isFocused) {
      setDraft(String(value));
    }
  }, [value, isFocused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^0-9]/g, "");
    setDraft(cleaned);

    if (cleaned === "") return;
    const parsed = Number.parseInt(cleaned, 10);
    if (!Number.isFinite(parsed)) return;

    // Live-update simulator immediately when user types a valid positive number,
    // without snapping or capping the text box itself while they are still typing!
    if (parsed >= min && parsed <= max) {
      onCommit(parsed);
    }
  };

  const commitClamped = () => {
    setIsFocused(false);
    const trimmed = draft.trim();
    if (trimmed === "") {
      setDraft(String(value));
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.max(min, Math.min(max, parsed));
    setDraft(String(clamped));
    if (clamped !== value) {
      onCommit(clamped);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={draft}
      aria-label={ariaLabel}
      onFocus={() => setIsFocused(true)}
      onChange={handleChange}
      onBlur={commitClamped}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
};

export const AchievementsCriteriaConfigCard = React.memo(
  function AchievementsCriteriaConfigCard({
    achievementsCriteria,
    setAchievementsCriteria,
    isSaving,
    onSave,
  }: AchievementsCriteriaConfigCardProps) {
    const [categoryFilter, setCategoryFilter] = useState<
      AchievementCategory | "all"
    >("all");
    const [rarityFilter, setRarityFilter] = useState<
      AchievementRarity | "all"
    >("all");
    const [sortBy, setSortBy] = useState<AdminSortKey>("default");
    const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");
    const [expandedHoldersId, setExpandedHoldersId] = useState<string | null>(
      null
    );

    const handleSortChange = (nextKey: AdminSortKey) => {
      setSortBy(nextKey);
      if (nextKey === "title" || nextKey === "category" || nextKey === "default") {
        setSortDir("asc");
      } else {
        setSortDir("desc");
      }
    };

    // Live real-time simulation using unsaved draft criteria!
    const liveReport = useLeagueAchievements({
      overrideCriteria: achievementsCriteria,
      includeDisabled: true,
    });

    const totalManagers = liveReport.profiles.length;

    const { categoryCounts, categoryBreakdown, rarityBreakdown } = useMemo(() => {
      const catCounts: Record<AchievementCategory, number> = {
        dominio: 0,
        especialidad: 0,
        estrategia: 0,
        epica: 0,
      };
      const catBreakdown: Record<
        AchievementCategory,
        { active: number; total: number; xp: number }
      > = {
        dominio: { active: 0, total: 0, xp: 0 },
        especialidad: { active: 0, total: 0, xp: 0 },
        estrategia: { active: 0, total: 0, xp: 0 },
        epica: { active: 0, total: 0, xp: 0 },
      };
      const rarBreakdown: Record<
        AchievementRarity,
        { active: number; total: number; xp: number }
      > = {
        legendary: { active: 0, total: 0, xp: 0 },
        epic: { active: 0, total: 0, xp: 0 },
        rare: { active: 0, total: 0, xp: 0 },
        common: { active: 0, total: 0, xp: 0 },
      };

      liveReport.definitions.forEach((d) => {
        const isEnabled = achievementsCriteria[d.id]?.enabled ?? true;
        catCounts[d.category] += 1;
        catBreakdown[d.category].total += 1;
        rarBreakdown[d.rarity].total += 1;
        if (isEnabled) {
          catBreakdown[d.category].active += 1;
          catBreakdown[d.category].xp += d.xp;
          rarBreakdown[d.rarity].active += 1;
          rarBreakdown[d.rarity].xp += d.xp;
        }
      });

      return {
        categoryCounts: catCounts,
        categoryBreakdown: catBreakdown,
        rarityBreakdown: rarBreakdown,
      };
    }, [liveReport.definitions, achievementsCriteria]);

    const balanceStats = useMemo(() => {
      const enabledDefs = liveReport.definitions.filter(
        (d) => achievementsCriteria[d.id]?.enabled ?? true
      );
      let zeroUnlocks = 0;
      let highUnlocks = 0;
      enabledDefs.forEach((d) => {
        const st = liveReport.leagueStatsByAchievement[d.id];
        if (!st || totalManagers === 0) return;
        if (st.holdersCount === 0) zeroUnlocks += 1;
        else if (st.holdersPct >= 75) highUnlocks += 1;
      });
      const avgPerTeam =
        totalManagers > 0
          ? (
              liveReport.profiles.reduce((acc, p) => acc + p.unlockedCount, 0) /
              totalManagers
            ).toFixed(1)
          : "0.0";

      return {
        enabledCount: enabledDefs.length,
        totalCount: liveReport.definitions.length,
        zeroUnlocks,
        highUnlocks,
        avgPerTeam,
      };
    }, [liveReport, achievementsCriteria, totalManagers]);

    const filteredDefs = useMemo(() => {
      const base = liveReport.definitions.filter((d) => {
        if (categoryFilter !== "all" && d.category !== categoryFilter) {
          return false;
        }
        if (rarityFilter !== "all" && d.rarity !== rarityFilter) {
          return false;
        }
        return true;
      });

      if (sortBy === "default") return base;

      const indexMap = new Map<string, number>();
      liveReport.definitions.forEach((d, idx) => indexMap.set(d.id, idx));
      const dir = sortDir === "asc" ? 1 : -1;

      return base.sort((a, b) => {
        let cmp = 0;
        if (sortBy === "rarity") {
          cmp = RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];
          if (cmp === 0) cmp = a.xp - b.xp;
        } else if (sortBy === "category") {
          cmp = CATEGORY_RANK[a.category] - CATEGORY_RANK[b.category];
          if (cmp === 0) cmp = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
        } else if (sortBy === "holders") {
          const ha =
            liveReport.leagueStatsByAchievement[a.id]?.holdersCount ?? 0;
          const hb =
            liveReport.leagueStatsByAchievement[b.id]?.holdersCount ?? 0;
          cmp = ha - hb;
        } else if (sortBy === "xp") {
          cmp = a.xp - b.xp;
        } else if (sortBy === "title") {
          cmp = a.title.localeCompare(b.title, "es", { sensitivity: "base" });
        } else if (sortBy === "enabled") {
          const ea = (achievementsCriteria[a.id]?.enabled ?? true) ? 1 : 0;
          const eb = (achievementsCriteria[b.id]?.enabled ?? true) ? 1 : 0;
          cmp = ea - eb;
        }

        if (cmp !== 0) return cmp * dir;
        return (indexMap.get(a.id) ?? 0) - (indexMap.get(b.id) ?? 0);
      });
    }, [
      liveReport.definitions,
      liveReport.leagueStatsByAchievement,
      achievementsCriteria,
      categoryFilter,
      rarityFilter,
      sortBy,
      sortDir,
    ]);

    const updateEntry = (
      id: string,
      patch: Partial<AchievementCriteriaEntry>
    ) => {
      setAchievementsCriteria((prev) => ({
        ...prev,
        [id]: {
          ...(prev[id] || DEFAULT_ACHIEVEMENTS_CRITERIA[id]),
          ...patch,
        },
      }));
    };

    const handleResetDefaults = () => {
      setAchievementsCriteria(cloneDefaultAchievementsCriteria());
    };

    return (
      <div className="bg-white dark:bg-[#1a1d24] border border-neutral-200 dark:border-[#2f3644] rounded-2xl shadow-sm overflow-hidden">
        {/* Card Header */}
        <div className="p-6 border-b border-neutral-200 dark:border-[#2f3644] flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-50 dark:bg-amber-400/15 border border-amber-200/80 dark:border-amber-400/30 rounded-lg">
              <PixelBadgeShield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-slate-100">
                Criterios, Títulos y Baremos de Logros (Calibrador en directo)
              </h2>
              <p className="text-sm text-neutral-500 dark:text-slate-400 mt-1">
                Personaliza el título, la categoría, la rareza y el baremo de cada uno de los{" "}
                {balanceStats.totalCount} logros y comprueba al instante cuántos equipos de la{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  Temporada {liveReport.season}
                </strong>{" "}
                lo consiguen antes de guardar.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetDefaults}
              className="text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Restaurar por defecto
            </Button>
            <Button onClick={onSave} disabled={isSaving} className="shrink-0">
              {isSaving ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Guardar baremos
            </Button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Live Balance Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200 dark:border-[#2f3644]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Logros activos
              </p>
              <p className="text-lg font-black text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                {balanceStats.enabledCount}/{balanceStats.totalCount}{" "}
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  ({liveReport.maxPossibleXp} XP)
                </span>
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200 dark:border-[#2f3644]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Media por equipo
              </p>
              <p className="text-lg font-black text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                {balanceStats.avgPerTeam}{" "}
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  medallas ({totalManagers} eq.)
                </span>
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200 dark:border-[#2f3644]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Con 0 equipos
              </p>
              <p
                className={cn(
                  "text-lg font-black font-mono tabular-nums mt-0.5",
                  balanceStats.zeroUnlocks > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {balanceStats.zeroUnlocks}{" "}
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  sin lograr
                </span>
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200 dark:border-[#2f3644]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Frecuentes (≥75%)
              </p>
              <p className="text-lg font-black text-sky-700 dark:text-sky-300 font-mono tabular-nums mt-0.5">
                {balanceStats.highUnlocks}{" "}
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  logros
                </span>
              </p>
            </div>
          </div>

          {/* Live Breakdown Counters: By Rarity & By Category */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* By Rarity */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200 dark:border-[#2f3644] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Logros por rareza
                </p>
                {rarityFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setRarityFilter("all")}
                    className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                  >
                    Ver todas
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {RARITY_OPTIONS.map((rar) => {
                  const info = rarityBreakdown[rar];
                  const isSelected = rarityFilter === rar;
                  return (
                    <button
                      key={rar}
                      type="button"
                      onClick={() =>
                        setRarityFilter((prev) => (prev === rar ? "all" : rar))
                      }
                      title={`Filtrar por ${RARITY_META[rar].label} (${info.active} activos · ${info.xp} XP)`}
                      className={cn(
                        "rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer",
                        isSelected
                          ? "bg-white dark:bg-[#15181e] border-amber-400 ring-1 ring-amber-400/50"
                          : "bg-white/80 dark:bg-[#1a1d24] border-slate-200/80 dark:border-[#2f3644] hover:border-slate-300 dark:hover:border-[#3e4759]"
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: RARITY_META[rar].dotColor }}
                        />
                        <span
                          className={cn(
                            "text-[11px] font-bold truncate",
                            RARITY_META[rar].textClass
                          )}
                        >
                          {RARITY_META[rar].label}
                        </span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between gap-1 font-mono tabular-nums">
                        <span className="text-base font-black text-slate-900 dark:text-white">
                          {info.active}
                          {info.active !== info.total && (
                            <span className="text-[11px] font-semibold text-slate-400">
                              /{info.total}
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {info.xp} XP
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* By Category */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200 dark:border-[#2f3644] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Logros por categoría
                </p>
                {categoryFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("all")}
                    className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                  >
                    Ver todas
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CATEGORY_OPTIONS.map((cat) => {
                  const info = categoryBreakdown[cat];
                  const isSelected = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setCategoryFilter((prev) => (prev === cat ? "all" : cat))
                      }
                      title={`Filtrar por ${CATEGORY_LABELS[cat]} (${info.active} activos · ${info.xp} XP)`}
                      className={cn(
                        "rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer",
                        isSelected
                          ? "bg-white dark:bg-[#15181e] border-amber-400 ring-1 ring-amber-400/50"
                          : "bg-white/80 dark:bg-[#1a1d24] border-slate-200/80 dark:border-[#2f3644] hover:border-slate-300 dark:hover:border-[#3e4759]"
                      )}
                    >
                      <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                        {CATEGORY_LABELS[cat]}
                      </div>
                      <div className="mt-1 flex items-baseline justify-between gap-1 font-mono tabular-nums">
                        <span className="text-base font-black text-slate-900 dark:text-white">
                          {info.active}
                          {info.active !== info.total && (
                            <span className="text-[11px] font-semibold text-slate-400">
                              /{info.total}
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {info.xp} XP
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {totalManagers === 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-400/10 border border-amber-200 dark:border-amber-400/30 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                La temporada seleccionada en cabecera ({liveReport.season}) no tiene resultados cargados todavía. Selecciona una temporada con datos en el desplegable superior para ver el conteo de equipos en directo.
              </span>
            </div>
          )}

          {/* Category Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {(["all", ...CATEGORY_OPTIONS] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                    categoryFilter === cat
                      ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 border-slate-900 dark:border-amber-400"
                      : "bg-white dark:bg-[#21252f] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#343b4a] hover:bg-slate-50 dark:hover:bg-[#2a303d]"
                  )}
                >
                  {cat === "all"
                    ? `Todos (${liveReport.definitions.length})`
                    : `${CATEGORY_LABELS[cat]} (${categoryCounts[cat]})`}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 bg-white dark:bg-[#21252f] border border-slate-200 dark:border-[#343b4a] rounded-lg px-2.5 py-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={sortBy}
                  onChange={(e) =>
                    handleSortChange(e.target.value as AdminSortKey)
                  }
                  aria-label="Ordenar logros por"
                  className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
                >
                  <option value="default" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-[#1a1d24]">
                    Orden: Por defecto
                  </option>
                  <option value="rarity" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-[#1a1d24]">
                    Orden: Rareza
                  </option>
                  <option value="category" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-[#1a1d24]">
                    Orden: Categoría
                  </option>
                  <option value="holders" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-[#1a1d24]">
                    Orden: Nº de equipos
                  </option>
                  <option value="xp" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-[#1a1d24]">
                    Orden: Prestigio (XP)
                  </option>
                  <option value="title" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-[#1a1d24]">
                    Orden: Título (A–Z)
                  </option>
                  <option value="enabled" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-[#1a1d24]">
                    Orden: Activos / Inactivos
                  </option>
                </select>
              </div>

              {sortBy !== "default" && (
                <button
                  type="button"
                  onClick={() =>
                    setSortDir((prev) => (prev === "asc" ? "desc" : "asc"))
                  }
                  title={
                    sortDir === "asc"
                      ? "Cambiar a orden descendente"
                      : "Cambiar a orden ascendente"
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#21252f] border border-slate-200 dark:border-[#343b4a] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#2a303d] transition-colors cursor-pointer"
                >
                  {sortDir === "asc" ? (
                    <>
                      <ArrowUp className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Asc</span>
                    </>
                  ) : (
                    <>
                      <ArrowDown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Desc</span>
                    </>
                  )}
                </button>
              )}

              <div className="hidden xl:inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pl-1">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Simulación al instante</span>
              </div>
            </div>
          </div>

          {/* XP <-> Rarity Sync Reference Bar */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200/80 dark:border-[#2f3644] text-[11px] text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Sincronía XP → Rareza:
            </span>
            {(["common", "rare", "epic", "legendary"] as AchievementRarity[]).map(
              (rar) => (
                <span key={rar} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: RARITY_META[rar].dotColor }}
                  />
                  <span className={cn("font-bold", RARITY_META[rar].textClass)}>
                    {RARITY_META[rar].label}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    ({RARITY_XP_BANDS[rar].rangeLabel})
                  </span>
                </span>
              )
            )}
            <span className="text-slate-400 dark:text-slate-500 sm:ml-auto">
              Editable también a mano
            </span>
          </div>

          {/* Achievement Rows */}
          <div className="space-y-3">
            {filteredDefs.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#343b4a] p-6 text-center space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No hay logros que coincidan con la combinación de categoría y rareza seleccionada.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter("all");
                    setRarityFilter("all");
                  }}
                  className="text-xs font-bold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                >
                  Mostrar todos los logros
                </button>
              </div>
            )}
            {filteredDefs.map((def) => {
              const entry =
                achievementsCriteria[def.id] ||
                DEFAULT_ACHIEVEMENTS_CRITERIA[def.id];
              const specs = ACHIEVEMENT_FIELD_SPECS[def.id] || [];
              const rMeta = RARITY_META[def.rarity];
              const stats = liveReport.leagueStatsByAchievement[def.id] || {
                holdersCount: 0,
                totalManagers,
                holdersPct: 0,
                summaryText: "",
              };
              const holders = liveReport.holdersByAchievement[def.id] || [];
              const band = getRealismBand(stats.holdersCount, totalManagers);
              const isExpanded = expandedHoldersId === def.id;
              const syncedRarity = getRarityFromXp(entry.xp);
              const isManualRarity = def.rarity !== syncedRarity;
              const suggestion = suggestPrestigeFromHolders(
                stats.holdersCount,
                totalManagers
              );
              const matchesSuggestion = suggestion
                ? entry.xp === suggestion.xp && def.rarity === suggestion.rarity
                : false;

              return (
                <div
                  key={def.id}
                  className={cn(
                    "rounded-xl border p-4 transition-colors",
                    entry.enabled
                      ? "bg-neutral-50/70 dark:bg-[#21252f] border-neutral-200 dark:border-[#2f3644]"
                      : "bg-neutral-100/70 dark:bg-[#171a22] border-neutral-200/70 dark:border-[#262b36] opacity-65"
                  )}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    {/* Column 1: Editable Title, Category, Rarity, Short Description + Enable Switch */}
                    <div className="lg:col-span-5 space-y-2.5">
                      <div className="flex items-start gap-2.5">
                        <div
                          className={cn(
                            "w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5",
                            rMeta.pedestalClass
                          )}
                        >
                          <AchievementPixelIcon
                            icon={def.icon}
                            className="w-6 h-6"
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={entry.title ?? def.title}
                              onChange={(e) =>
                                updateEntry(def.id, { title: e.target.value })
                              }
                              maxLength={80}
                              aria-label={`Título del logro ${def.id}`}
                              placeholder={def.title}
                              className="w-full bg-white dark:bg-[#15181e] border border-neutral-300 dark:border-[#343b4a] rounded-lg px-2.5 py-1 text-sm font-extrabold text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500/40 focus:outline-none"
                            />
                            <label
                              className="relative inline-flex items-center cursor-pointer shrink-0"
                              title={
                                entry.enabled
                                  ? "Desactivar este logro"
                                  : "Activar este logro"
                              }
                            >
                              <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={entry.enabled}
                                onChange={(e) =>
                                  updateEntry(def.id, {
                                    enabled: e.target.checked,
                                  })
                                }
                              />
                              <div className="w-9 h-5 bg-neutral-300 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500" />
                            </label>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={entry.category ?? def.category}
                              onChange={(e) =>
                                updateEntry(def.id, {
                                  category: e.target
                                    .value as AchievementCategory,
                                })
                              }
                              aria-label={`Categoría de ${def.title}`}
                              className="bg-white dark:bg-[#15181e] border border-neutral-300 dark:border-[#343b4a] rounded-lg px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-amber-500/40 focus:outline-none cursor-pointer"
                            >
                              {CATEGORY_OPTIONS.map((cat) => (
                                <option key={cat} value={cat}>
                                  {CATEGORY_LABELS[cat]}
                                </option>
                              ))}
                            </select>

                            <div className="relative">
                              <select
                                value={entry.rarity ?? def.rarity}
                                onChange={(e) =>
                                  updateEntry(def.id, {
                                    rarity: e.target.value as AchievementRarity,
                                  })
                                }
                                title={
                                  isManualRarity
                                    ? `Rareza manual (según ${entry.xp} XP correspondería ${RARITY_META[syncedRarity].label})`
                                    : `Sincronizada con ${entry.xp} XP`
                                }
                                aria-label={`Rareza de ${def.title}`}
                                className={cn(
                                  "w-full bg-white dark:bg-[#15181e] border rounded-lg px-2 py-1 text-xs font-bold focus:ring-2 focus:ring-amber-500/40 focus:outline-none cursor-pointer",
                                  isManualRarity
                                    ? "border-amber-400/80 dark:border-amber-400/50"
                                    : "border-neutral-300 dark:border-[#343b4a]",
                                  rMeta.textClass
                                )}
                              >
                                {RARITY_OPTIONS.map((rar) => (
                                  <option
                                    key={rar}
                                    value={rar}
                                    className="text-slate-900 dark:text-slate-100"
                                  >
                                    {RARITY_META[rar].label}
                                    {isManualRarity && rar === def.rarity
                                      ? " (manual)"
                                      : ""}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={entry.shortDesc ?? def.shortDesc}
                            onChange={(e) =>
                              updateEntry(def.id, { shortDesc: e.target.value })
                            }
                            maxLength={180}
                            aria-label={`Descripción de ${def.title}`}
                            placeholder="Explicación breve del logro..."
                            className="w-full bg-white dark:bg-[#15181e] border border-neutral-200 dark:border-[#2f3644] rounded-lg px-2.5 py-1 text-[11px] text-slate-600 dark:text-slate-300 focus:ring-2 focus:ring-amber-500/40 focus:outline-none"
                          />
                        </div>
                      </div>

                      <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-[#1a1d24] border border-slate-200/80 dark:border-[#2f3644] rounded-lg px-2.5 py-1.5 leading-snug">
                        <span className="font-bold text-amber-700 dark:text-amber-300">
                          Criterio:{" "}
                        </span>
                        {def.requirement}
                      </p>
                    </div>

                    {/* Column 2: Threshold Controls + XP */}
                    <div className="lg:col-span-4 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        {specs
                          .filter((s) => s.type === "number")
                          .map((spec) => {
                            const currentVal =
                              (entry[spec.key] as number | undefined) ??
                              (DEFAULT_ACHIEVEMENTS_CRITERIA[def.id][
                                spec.key
                              ] as number) ??
                              1;
                            const step = spec.step ?? 1;
                            const min = spec.min ?? 1;
                            const max = spec.max ?? 99999;

                            return (
                              <div
                                key={spec.key}
                                className="flex flex-col gap-1 min-w-[155px] flex-1"
                              >
                                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                  {spec.label}
                                </label>
                                <div className="flex items-center rounded-lg border border-neutral-300 dark:border-[#343b4a] bg-white dark:bg-[#15181e] overflow-hidden focus-within:ring-2 focus-within:ring-amber-500/40 focus-within:border-amber-500">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateEntry(def.id, {
                                        [spec.key]: Math.max(
                                          min,
                                          currentVal - step
                                        ),
                                      })
                                    }
                                    className="px-2.5 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#242934] cursor-pointer shrink-0"
                                    aria-label={`Reducir ${spec.label}`}
                                  >
                                    −
                                  </button>
                                  <FreeNumericInput
                                    value={currentVal}
                                    min={min}
                                    max={max}
                                    ariaLabel={`${spec.label} de ${def.title}`}
                                    onCommit={(nextVal) =>
                                      updateEntry(def.id, {
                                        [spec.key]: nextVal,
                                      })
                                    }
                                    className="w-full min-w-[56px] text-center bg-transparent text-sm font-mono font-bold text-slate-900 dark:text-slate-100 py-1 px-1 outline-none tabular-nums"
                                  />
                                  {spec.unit && (
                                    <span className="pr-2 text-[10px] font-semibold text-slate-400 shrink-0 select-none">
                                      {spec.unit}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateEntry(def.id, {
                                        [spec.key]: Math.min(
                                          max,
                                          currentVal + step
                                        ),
                                      })
                                    }
                                    className="px-2.5 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#242934] cursor-pointer shrink-0"
                                    aria-label={`Aumentar ${spec.label}`}
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            );
                          })}

                        {/* XP Control (syncs rarity automatically) */}
                        <div className="flex flex-col gap-1 w-28 shrink-0">
                          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Prestigio
                          </label>
                          <div className="flex items-center rounded-lg border border-neutral-300 dark:border-[#343b4a] bg-white dark:bg-[#15181e] px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-amber-500/40 focus-within:border-amber-500">
                            <FreeNumericInput
                              value={entry.xp}
                              min={0}
                              max={99999}
                              ariaLabel={`XP de ${def.title}`}
                              onCommit={(nextVal) =>
                                updateEntry(def.id, {
                                  xp: nextVal,
                                  rarity: getRarityFromXp(nextVal),
                                })
                              }
                              className="w-full bg-transparent text-sm font-mono font-bold text-amber-700 dark:text-amber-300 outline-none tabular-nums"
                            />
                            <span className="text-[10px] font-bold text-slate-400 shrink-0 select-none">
                              XP
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Boolean toggles (allowLeader) */}
                      {specs
                        .filter((s) => s.type === "boolean")
                        .map((spec) => {
                          const checked = Boolean(entry[spec.key]);
                          return (
                            <label
                              key={spec.key}
                              className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  updateEntry(def.id, {
                                    [spec.key]: e.target.checked,
                                  })
                                }
                                className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 w-3.5 h-3.5 cursor-pointer"
                              />
                              <span>{spec.label}</span>
                            </label>
                          );
                        })}

                      {/* Non-intrusive live prestige suggestion based on teams achieving threshold */}
                      {suggestion && (
                        <div
                          className={cn(
                            "rounded-lg border px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]",
                            matchesSuggestion
                              ? "bg-emerald-50/60 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/25 text-emerald-800 dark:text-emerald-300"
                              : "bg-amber-50/70 dark:bg-amber-400/10 border-amber-200/80 dark:border-amber-400/30 text-slate-700 dark:text-slate-200"
                          )}
                          title={`Cálculo sugerido según ${suggestion.reason}`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            {matchesSuggestion ? (
                              <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Lightbulb className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                            )}
                            <span className="truncate">
                              {matchesSuggestion ? (
                                <>
                                  Prestigio acorde ({suggestion.xp} XP ·{" "}
                                  {RARITY_META[suggestion.rarity].label})
                                </>
                              ) : (
                                <>
                                  Sugerencia:{" "}
                                  <strong className="font-mono">
                                    {suggestion.xp} XP
                                  </strong>{" "}
                                  ·{" "}
                                  <strong
                                    className={
                                      RARITY_META[suggestion.rarity].textClass
                                    }
                                  >
                                    {RARITY_META[suggestion.rarity].label}
                                  </strong>{" "}
                                  <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                                    ({suggestion.reason})
                                  </span>
                                </>
                              )}
                            </span>
                          </div>

                          {!matchesSuggestion && (
                            <button
                              type="button"
                              onClick={() =>
                                updateEntry(def.id, {
                                  xp: suggestion.xp,
                                  rarity: suggestion.rarity,
                                })
                              }
                              className="px-2 py-0.5 rounded-md bg-white dark:bg-[#1a1d24] border border-amber-300 dark:border-amber-400/40 text-[10px] font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-400/20 transition-colors shrink-0 cursor-pointer"
                            >
                              Aplicar
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Column 3: Live Impact & Team Counter */}
                    <div className="lg:col-span-3 rounded-xl bg-white dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                          <span className="text-sm font-black font-mono tabular-nums text-slate-900 dark:text-white">
                            {stats.holdersCount}/{totalManagers}
                          </span>
                          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            ({stats.holdersPct}%)
                          </span>
                        </div>
                        <span
                          className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-md border",
                            band.badgeClass
                          )}
                        >
                          {band.label}
                        </span>
                      </div>

                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#2a303d] overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-200",
                            band.barClass
                          )}
                          style={{
                            width: `${
                              stats.holdersPct > 0
                                ? Math.max(6, stats.holdersPct)
                                : 0
                            }%`,
                          }}
                        />
                      </div>

                      {stats.summaryText && (
                        <p className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400 leading-snug">
                          {stats.summaryText}
                        </p>
                      )}

                      {totalManagers > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHoldersId((prev) =>
                              prev === def.id ? null : def.id
                            )
                          }
                          className="w-full pt-1 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <span>
                            {holders.length > 0
                              ? `Ver ${holders.length} ${
                                  holders.length === 1 ? "equipo" : "equipos"
                                }`
                              : "Ningún equipo aún"}
                          </span>
                          {holders.length > 0 && (
                            <ChevronDown
                              className={cn(
                                "w-3.5 h-3.5 transition-transform",
                                isExpanded && "rotate-180"
                              )}
                            />
                          )}
                        </button>
                      )}

                      {isExpanded && holders.length > 0 && (
                        <div className="pt-1.5 border-t border-slate-100 dark:border-white/5 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                          {holders.join(" · ")}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
);
