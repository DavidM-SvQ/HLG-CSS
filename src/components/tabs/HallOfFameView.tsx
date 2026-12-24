import React, { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Calendar, Info, Search } from "lucide-react";
import { useHallOfFame, isNonDraftTeam, getAwardDescription } from "../../lib/hooks/useHallOfFame";
import { useDataStore } from "../../lib/stores/useDataStore";
import { useAuth } from "../../lib/auth/AuthContext";
import { copyTextToClipboard } from "../../lib/clipboard";
import { cn } from "../../lib/utils";
import { TableSkeleton } from "../ui/Skeleton";
import { ExportToolbar } from "../ui/ExportToolbar";
import {
  PixelAwardIcon,
  PixelCrown,
  PixelLightning,
  PixelMedal,
  PixelStar,
  PixelTrophy,
} from "../ui/PixelArtIcons";
import type { HallOfFameSeason } from "../../lib/types";
import { useIsMyTeam, MY_TEAM_ROW_CLASS, MY_TEAM_CARD_CLASS } from "../../lib/stores/useMyTeamStore";
import { MyTeamBadge } from "../ui/MyTeamBadge";

interface ManagerPalmaresRow {
  key: string;
  name: string;
  gold: number;
  silver: number;
  bronze: number;
  specialAwards: number;
  totalPoints: number;
  seasonsCount: number;
  titlesYears: string[];
}

export function HallOfFameView() {
  const { data, loading } = useHallOfFame();
  const isMyTeamFn = useIsMyTeam();
  const { isAdmin, isSupabaseConfigured } = useAuth();
  const availableSeasons = useDataStore((s) => s.availableSeasons);
  const setSelectedSeason = useDataStore((s) => s.setSelectedSeason);
  const navigate = useNavigate();

  const [selectedYearFilter, setSelectedYearFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCopyingMedalleroText, setIsCopyingMedalleroText] = useState(false);
  const medalleroRef = useRef<HTMLElement>(null);

  const seasons = data.seasons || [];

  // Aggregate All-Time Medal Table across all archived seasons
  const palmares = useMemo<ManagerPalmaresRow[]>(() => {
    const map = new Map<string, ManagerPalmaresRow>();

    const ensureEntry = (rawName: string) => {
      const display = rawName.trim();
      const key = display.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: display,
          gold: 0,
          silver: 0,
          bronze: 0,
          specialAwards: 0,
          totalPoints: 0,
          seasonsCount: 0,
          titlesYears: [],
        });
      }
      return map.get(key)!;
    };

    seasons.forEach((s) => {
      const seenInSeason = new Set<string>();

      s.podium.forEach((entry) => {
        const label = (entry.teamName || entry.manager || "").trim();
        if (!label || isNonDraftTeam(label)) return;
        const row = ensureEntry(label);
        if (entry.position === 1) {
          row.gold += 1;
          row.titlesYears.push(s.season);
        } else if (entry.position === 2) {
          row.silver += 1;
        } else if (entry.position === 3) {
          row.bronze += 1;
        }
        row.totalPoints += Number(entry.points) || 0;
        seenInSeason.add(row.key);
      });

      s.awards.forEach((award) => {
        if (award.category === "fun") return;
        const winnerLabel = (award.winner || "").trim();
        if (!winnerLabel || isNonDraftTeam(winnerLabel)) return;
        // Skip duplicate count for "Campeón General" already counted in gold
        if (award.title.toLowerCase().includes("campeón general")) return;
        const row = ensureEntry(winnerLabel);
        row.specialAwards += 1;
        seenInSeason.add(row.key);
      });

      seenInSeason.forEach((k) => {
        const row = map.get(k);
        if (row) row.seasonsCount += 1;
      });
    });

    return Array.from(map.values()).sort((a, b) => {
      if (b.gold !== a.gold) return b.gold - a.gold;
      if (b.silver !== a.silver) return b.silver - a.silver;
      if (b.bronze !== a.bronze) return b.bronze - a.bronze;
      if (b.specialAwards !== a.specialAwards) return b.specialAwards - a.specialAwards;
      return b.totalPoints - a.totalPoints;
    });
  }, [seasons]);

  const totalAwardsCount = useMemo(
    () => seasons.reduce((acc, s) => acc + (s.awards?.length || 0), 0),
    [seasons]
  );

  const filteredSeasons = useMemo<HallOfFameSeason[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return seasons.filter((s) => {
      if (selectedYearFilter !== "all" && s.season !== selectedYearFilter) return false;
      if (!q) return true;
      const hay = [
        s.season,
        s.title,
        s.summary,
        ...s.podium.map((p) => `${p.manager} ${p.teamName}`),
        s.mvpCyclist?.name,
        s.bestDraftPick?.name,
        ...s.awards.map((a) => `${a.title} ${a.winner} ${a.subtitle || ""}`),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [seasons, selectedYearFilter, searchQuery]);

  const handleOpenHistoricalSeason = async (seasonId: string) => {
    await setSelectedSeason(seasonId, isSupabaseConfigured, true);
    navigate("/season");
  };

  const handleCopyMedalleroText = async () => {
    if (palmares.length === 0) return;
    setIsCopyingMedalleroText(true);
    try {
      const lines = [
        "👑 MEDALLERO HISTÓRICO — FANTASY CICLISMO HLG",
        "",
        ...palmares.map((row, idx) => {
          const years = row.titlesYears.length > 0 ? ` (${row.titlesYears.join(", ")})` : "";
          const pts = row.totalPoints > 0 ? ` · ${row.totalPoints.toLocaleString("es-ES")} pts podio` : "";
          return `${idx + 1}. ${row.name}${years} — 🥇${row.gold} 🥈${row.silver} 🥉${row.bronze} · 🏆${row.specialAwards}${pts}`;
        }),
      ];
      await copyTextToClipboard(lines.join("\n"), "medallero-historico-hlg.txt");
    } finally {
      setTimeout(() => setIsCopyingMedalleroText(false), 1800);
    }
  };

  if (loading) {
    return (
      <div className="p-6 bg-white dark:bg-[#1a1d24] rounded-2xl border border-slate-200 dark:border-[#2f3644]">
        <TableSkeleton rows={6} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] rounded-2xl p-5 md:p-7 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-400/12 border border-amber-200/80 dark:border-amber-400/30 shrink-0">
              <PixelCrown className="w-8 h-8" title="Salón de la Fama" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                Salón de la Fama HLG
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
                Palmarés histórico de campeones, podios oficiales, Grandes Vueltas y premios especiales de cada temporada.
              </p>
              <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-2 font-medium tabular-nums">
                <span>{seasons.length} {seasons.length === 1 ? "temporada archivada" : "temporadas archivadas"}</span>
                <span aria-hidden="true">·</span>
                <span>{totalAwardsCount} {totalAwardsCount === 1 ? "trofeo registrado" : "trofeos registrados"}</span>
                <span aria-hidden="true">·</span>
                <span>{palmares.length} mánagers en el palmarés</span>
              </div>
            </div>
          </div>

          {seasons.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar mánager o premio..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/50 w-48"
                />
              </div>
              <select
                value={selectedYearFilter}
                onChange={(e) => setSelectedYearFilter(e.target.value)}
                aria-label="Filtrar por temporada"
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-50 dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400/50 cursor-pointer"
              >
                <option value="all" className="bg-white dark:bg-[#1a1d24]">Todas las temporadas</option>
                {seasons.map((s) => (
                  <option key={s.id} value={s.season} className="bg-white dark:bg-[#1a1d24]">
                    Temporada {s.season}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {seasons.length === 0 ? (
        <section className="bg-white dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] rounded-2xl p-8 md:p-12 text-center shadow-2xs">
          <div className="flex items-center justify-center gap-3 mb-4">
            <PixelTrophy variant="silver" className="w-8 h-8 opacity-80" />
            <PixelTrophy variant="gold" className="w-12 h-12" />
            <PixelTrophy variant="bronze" className="w-8 h-8 opacity-80" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            La vitrina está esperando a los primeros campeones
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
            Al cerrar cada temporada, los podios oficiales, MVPs y trofeos especiales quedan grabados aquí para siempre junto al archivo navegable de cada año.
          </p>
          {isAdmin && (
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mt-4">
              Como administrador, entra en Panel de Control → Salón de la Fama para capturar la temporada actual con un clic o añadir palmarés anteriores.
            </p>
          )}
        </section>
      ) : (
        <>
          {/* All-Time Medal Table */}
          {palmares.length > 0 && (
            <section
              ref={medalleroRef}
              className="bg-white dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] rounded-2xl shadow-2xs overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200/80 dark:border-[#2f3644] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <PixelTrophy variant="gold" className="w-5 h-5" />
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight">
                      Medallero Histórico
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Ordenado por títulos y podios
                    </span>
                  </div>
                </div>
                <div className="copy-button-ignore">
                  <ExportToolbar
                    targetRef={medalleroRef as React.RefObject<HTMLElement>}
                    filename="medallero-historico-hlg"
                    onCopyText={handleCopyMedalleroText}
                    isTextCopying={isCopyingMedalleroText}
                    textCopyLabel="Copiar texto del medallero"
                  />
                </div>
              </div>

              <div className="overflow-x-auto table-responsive-wrapper">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-[#21252f] border-b border-slate-200 dark:border-[#2f3644] text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      <th className="py-2.5 px-4 w-12 text-center">#</th>
                      <th className="py-2.5 px-4">Mánager / Equipo</th>
                      <th className="py-2.5 px-3 text-center">
                        <span className="inline-flex items-center gap-1 justify-center">
                          <PixelMedal place={1} className="w-4 h-4" /> Oro
                        </span>
                      </th>
                      <th className="py-2.5 px-3 text-center">
                        <span className="inline-flex items-center gap-1 justify-center">
                          <PixelMedal place={2} className="w-4 h-4" /> Plata
                        </span>
                      </th>
                      <th className="py-2.5 px-3 text-center">
                        <span className="inline-flex items-center gap-1 justify-center">
                          <PixelMedal place={3} className="w-4 h-4" /> Bronce
                        </span>
                      </th>
                      <th className="py-2.5 px-3 text-center">Premios</th>
                      <th className="py-2.5 px-4 text-right">Pts Podio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#292e3a]">
                    {palmares.map((row, idx) => {
                      const isMyTeam = isMyTeamFn(row.name);
                      return (
                      <tr
                        key={row.key}
                        className={cn(
                          "transition-colors",
                          isMyTeam
                            ? MY_TEAM_ROW_CLASS
                            : "hover:bg-slate-50/80 dark:hover:bg-[#242934]/70"
                        )}
                      >
                        <td className="py-2.5 px-4 text-center font-mono font-bold text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2 flex-wrap">
                            {isMyTeam && <MyTeamBadge compact />}
                            {idx === 0 && row.gold > 0 && (
                              <PixelCrown className="w-4 h-4 shrink-0" title="Líder histórico" />
                            )}
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              {row.name}
                            </span>
                            {row.titlesYears.length > 0 && (
                              <span className="text-xs text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
                                ({row.titlesYears.join(", ")})
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-black text-amber-600 dark:text-amber-400 tabular-nums">
                          {row.gold}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                          {row.silver}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                          {row.bronze}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                          {row.specialAwards}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {row.totalPoints > 0 ? row.totalPoints.toLocaleString("es-ES") : "-"}
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Archived Seasons Showcase */}
          <div className="space-y-6">
            {filteredSeasons.map((seasonEntry) => (
              <HallOfFameSeasonCard
                key={seasonEntry.id}
                seasonEntry={seasonEntry}
                canBrowseSeasonData={availableSeasons.includes(seasonEntry.season)}
                onOpenHistoricalSeason={handleOpenHistoricalSeason}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

interface HallOfFameSeasonCardProps {
  seasonEntry: HallOfFameSeason;
  canBrowseSeasonData: boolean;
  onOpenHistoricalSeason: (seasonId: string) => void;
}

function HallOfFameSeasonCard({
  seasonEntry,
  canBrowseSeasonData,
  onOpenHistoricalSeason,
}: HallOfFameSeasonCardProps) {
  const isMyTeamFn = useIsMyTeam();
  const cardRef = useRef<HTMLElement>(null);
  const [isCopyingText, setIsCopyingText] = useState(false);

  const orderedPodium = useMemo(
    () => [...seasonEntry.podium].sort((a, b) => a.position - b.position),
    [seasonEntry.podium]
  );

  const handleCopySeasonText = async () => {
    setIsCopyingText(true);
    try {
      const medalIcons: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };
      const lines: string[] = [
        `👑 SALÓN DE LA FAMA HLG — ${seasonEntry.title || `Temporada ${seasonEntry.season}`}`,
      ];
      if (seasonEntry.summary) {
        lines.push(seasonEntry.summary);
      }
      if (orderedPodium.length > 0) {
        lines.push("", "🏆 PODIO OFICIAL:");
        orderedPodium.forEach((p) => {
          const team = p.teamName || p.manager;
          const pts = Number(p.points || 0).toLocaleString("es-ES");
          const wins = p.wins ? ` (${p.wins} vic.)` : "";
          lines.push(`${medalIcons[p.position] || `${p.position}º`} ${team} — ${pts} pts${wins}`);
        });
      }
      if (seasonEntry.mvpCyclist) {
        lines.push(
          "",
          `⭐ Ciclista MVP: ${seasonEntry.mvpCyclist.name}${
            seasonEntry.mvpCyclist.manager ? ` (${seasonEntry.mvpCyclist.manager})` : ""
          } — ${seasonEntry.mvpCyclist.points.toLocaleString("es-ES")} pts`
        );
      }
      if (seasonEntry.bestDraftPick) {
        lines.push(
          `⚡ Robo del Draft (R${seasonEntry.bestDraftPick.round}): ${seasonEntry.bestDraftPick.name}${
            seasonEntry.bestDraftPick.manager ? ` (${seasonEntry.bestDraftPick.manager})` : ""
          } — ${seasonEntry.bestDraftPick.points.toLocaleString("es-ES")} pts`
        );
      }
      if (seasonEntry.awards && seasonEntry.awards.length > 0) {
        lines.push("", "🎖️ TROFEOS Y PREMIOS ESPECIALES:");
        seasonEntry.awards.forEach((a) => {
          lines.push(`• ${a.title}: ${a.winner}${a.subtitle ? ` (${a.subtitle})` : ""}`);
        });
      }

      const safeSeason = String(seasonEntry.season || "temporada")
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-");
      await copyTextToClipboard(lines.join("\n"), `salon-de-la-fama-${safeSeason}.txt`);
    } finally {
      setTimeout(() => setIsCopyingText(false), 1800);
    }
  };

  const safeFilename = `salon-de-la-fama-${String(seasonEntry.season || "temporada")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")}`;

  return (
    <article
      ref={cardRef}
      className="bg-white dark:bg-[#1a1d24] border border-slate-200/90 dark:border-[#2f3644] rounded-2xl shadow-2xs"
    >
      {/* Season Card Header */}
      <div className="px-5 py-4 rounded-t-2xl bg-slate-50/80 dark:bg-[#21252f] border-b border-slate-200/80 dark:border-[#2f3644] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <h3 className="text-lg font-black text-slate-900 dark:text-slate-50 tracking-tight">
              {seasonEntry.title || `Temporada ${seasonEntry.season}`}
            </h3>
            {seasonEntry.totalRaces ? (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                · {seasonEntry.totalRaces} carreras
              </span>
            ) : null}
          </div>
          {seasonEntry.summary && (
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {seasonEntry.summary}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center shrink-0 copy-button-ignore">
          <ExportToolbar
            targetRef={cardRef as React.RefObject<HTMLElement>}
            filename={safeFilename}
            onCopyText={handleCopySeasonText}
            isTextCopying={isCopyingText}
            textCopyLabel={`Copiar resumen ${seasonEntry.season}`}
          />
          {canBrowseSeasonData && (
            <button
              type="button"
              onClick={() => onOpenHistoricalSeason(seasonEntry.season)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-[#1a1d24] text-slate-800 dark:text-amber-300 border border-slate-200 dark:border-[#343b4a] hover:border-amber-400 dark:hover:border-amber-400/60 transition-colors cursor-pointer shrink-0"
            >
              <span>Explorar archivo {seasonEntry.season}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-5 space-y-6">
        {/* Official Podium */}
        {orderedPodium.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Podio Oficial
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {orderedPodium.map((entry) => {
                const variant =
                  entry.position === 1 ? "gold" : entry.position === 2 ? "silver" : "bronze";
                const borderClass =
                  entry.position === 1
                    ? "border-amber-300/90 dark:border-amber-400/40 bg-amber-50/40 dark:bg-amber-400/8"
                    : entry.position === 2
                    ? "border-slate-300/90 dark:border-[#3c4456] bg-slate-50/60 dark:bg-[#21252f]"
                    : "border-orange-200/90 dark:border-orange-400/30 bg-orange-50/35 dark:bg-orange-400/8";

                const isMyTeam = isMyTeamFn(entry.teamName, entry.manager);
                return (
                  <div
                    key={`${seasonEntry.id}-pos-${entry.position}`}
                    className={cn(
                      "rounded-xl border p-4 flex items-center justify-between gap-3",
                      isMyTeam ? MY_TEAM_CARD_CLASS : borderClass
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PixelTrophy
                        variant={variant}
                        className={entry.position === 1 ? "w-9 h-9" : "w-7 h-7"}
                        title={`${entry.position}º puesto`}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {entry.position === 1
                            ? "1º Campeón"
                            : entry.position === 2
                            ? "2º Subcampeón"
                            : "3º Podio"}
                        </div>
                        <div className="font-black text-slate-900 dark:text-slate-50 text-sm truncate flex items-center gap-1.5">
                          {isMyTeam && <MyTeamBadge compact />}
                          <span className="truncate">{entry.teamName || entry.manager}</span>
                        </div>
                        {entry.manager && entry.teamName && entry.manager !== entry.teamName && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {entry.manager}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-base text-slate-900 dark:text-slate-100 tabular-nums">
                        {Number(entry.points || 0).toLocaleString("es-ES")}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {entry.wins ? `${entry.wins} vic.` : "pts"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MVP Cyclist & Best Draft Pick Highlights */}
        {(seasonEntry.mvpCyclist || seasonEntry.bestDraftPick) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {seasonEntry.mvpCyclist && (
              <div className="relative group flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200/80 dark:border-[#2f3644] cursor-help">
                <div className="flex items-center gap-3 min-w-0">
                  <PixelStar className="w-6 h-6 shrink-0" title="MVP Ciclista" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                      <span>Ciclista MVP</span>
                      <Info className="w-3 h-3 opacity-60 copy-button-ignore" />
                    </div>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">
                      {seasonEntry.mvpCyclist.name}
                    </div>
                    {seasonEntry.mvpCyclist.manager && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        Equipo: {seasonEntry.mvpCyclist.manager}
                      </div>
                    )}
                  </div>
                </div>
                <span className="font-mono font-black text-sm text-slate-900 dark:text-amber-300 tabular-nums shrink-0">
                  {seasonEntry.mvpCyclist.points.toLocaleString("es-ES")} pts
                </span>
                <div
                  role="tooltip"
                  className="copy-button-ignore pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-40 w-64 p-2.5 rounded-xl bg-slate-900 dark:bg-[#101319] text-slate-100 border border-slate-700 dark:border-[#343b4a] shadow-xl text-[11px] leading-snug"
                >
                  <div className="font-bold text-amber-300 mb-0.5">Ciclista MVP</div>
                  <div>Ciclista elegido en el Draft con mayor puntuación acumulada durante toda la temporada.</div>
                </div>
              </div>
            )}

            {seasonEntry.bestDraftPick && (
              <div className="relative group flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#21252f] border border-slate-200/80 dark:border-[#2f3644] cursor-help">
                <div className="flex items-center gap-3 min-w-0">
                  <PixelLightning className="w-6 h-6 shrink-0" title="Robo del Draft" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                      <span>Robo del Draft · Ronda {seasonEntry.bestDraftPick.round}</span>
                      <Info className="w-3 h-3 opacity-60 copy-button-ignore" />
                    </div>
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">
                      {seasonEntry.bestDraftPick.name}
                    </div>
                    {seasonEntry.bestDraftPick.manager && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        Equipo: {seasonEntry.bestDraftPick.manager}
                      </div>
                    )}
                  </div>
                </div>
                <span className="font-mono font-black text-sm text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                  {seasonEntry.bestDraftPick.points.toLocaleString("es-ES")} pts
                </span>
                <div
                  role="tooltip"
                  className="copy-button-ignore pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-40 w-64 p-2.5 rounded-xl bg-slate-900 dark:bg-[#101319] text-slate-100 border border-slate-700 dark:border-[#343b4a] shadow-xl text-[11px] leading-snug"
                >
                  <div className="font-bold text-emerald-300 mb-0.5">Robo del Draft</div>
                  <div>Ciclista elegido a partir de la ronda 4 con la mayor puntuación total de la temporada.</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Trophy & Awards Showcase */}
        {seasonEntry.awards && seasonEntry.awards.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Trofeos y Premios Especiales
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {seasonEntry.awards.map((award) => {
                const awardDesc = getAwardDescription(award.title);
                return (
                  <div
                    key={award.id}
                    tabIndex={0}
                    className="relative group flex items-center gap-3 p-3.5 rounded-xl bg-slate-50/70 dark:bg-[#21252f] border border-slate-200/80 dark:border-[#2f3644] hover:border-amber-300/80 dark:hover:border-amber-400/40 transition-colors cursor-help"
                  >
                    <div className="p-2 rounded-lg bg-white dark:bg-[#1a1d24] border border-slate-200/80 dark:border-[#343b4a] shrink-0">
                      <PixelAwardIcon iconId={award.icon} className="w-6 h-6" title={award.title} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate">
                          {award.title}
                        </div>
                        <Info className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-500 shrink-0 transition-colors copy-button-ignore" />
                      </div>
                      <div className="text-sm font-black text-slate-900 dark:text-slate-100 truncate">
                        {award.winner}
                      </div>
                      {award.subtitle && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                          {award.subtitle}
                        </div>
                      )}
                    </div>

                    <div
                      role="tooltip"
                      className="copy-button-ignore pointer-events-none invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-40 w-64 p-3 rounded-xl bg-slate-900 dark:bg-[#101319] text-slate-100 border border-slate-700 dark:border-[#343b4a] shadow-xl text-left"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-xs text-amber-300 mb-1">
                        <PixelAwardIcon iconId={award.icon} className="w-3.5 h-3.5 shrink-0" />
                        <span>{award.title}</span>
                      </div>
                      <p className="text-[11px] leading-snug text-slate-200">
                        {awardDesc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default HallOfFameView;
