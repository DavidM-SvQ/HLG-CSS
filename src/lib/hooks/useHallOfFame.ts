import { useState, useEffect, useCallback } from "react";
import localforage from "localforage";
import { supabase } from "../../supabase";
import { useAuth } from "../auth/AuthContext";
import { getGrandTourKey, isGrandTour, isMonument, normalizeRaceName } from "../cyclingDomain";
import { getVal, normalizeStr, parseDate } from "../data-processing";
import type { CarreraRow, CyclistMetadata, HallOfFameData, HallOfFameSeason, PlayerScore } from "../types";

const HOF_STORAGE_KEY = "global_file_hall_of_fame";
const HOF_REMOTE_ID = "hall_of_fame";

const EMPTY_HOF: HallOfFameData = {
  seasons: [],
};

function normalizeHallOfFame(raw: unknown): HallOfFameData {
  if (!raw || typeof raw !== "object") return EMPTY_HOF;
  const obj = raw as Partial<HallOfFameData>;
  const seasons = Array.isArray(obj.seasons) ? obj.seasons : [];
  return {
    seasons: [...seasons].sort((a, b) => String(b.season).localeCompare(String(a.season))),
    updatedAt: obj.updatedAt,
  };
}

export function useHallOfFame() {
  const { isSupabaseConfigured } = useAuth();
  const [data, setData] = useState<HallOfFameData>(EMPTY_HOF);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadHallOfFame = useCallback(async () => {
    setLoading(true);
    try {
      const cached = await localforage.getItem<HallOfFameData>(HOF_STORAGE_KEY);
      if (cached) {
        setData(normalizeHallOfFame(cached));
        setLoading(false);
      }

      if (isSupabaseConfigured && navigator.onLine) {
        const { data: remote, error } = await supabase
          .from("global_files")
          .select("data, updated_at")
          .eq("id", HOF_REMOTE_ID)
          .maybeSingle();

        if (!error && remote?.data) {
          const normalized = normalizeHallOfFame({
            ...(typeof remote.data === "object" ? remote.data : {}),
            updatedAt: remote.updated_at,
          });
          setData(normalized);
          await localforage.setItem(HOF_STORAGE_KEY, normalized);
        }
      }
    } catch (err) {
      console.warn("Could not load Hall of Fame:", err);
    } finally {
      setLoading(false);
    }
  }, [isSupabaseConfigured]);

  useEffect(() => {
    loadHallOfFame();
  }, [loadHallOfFame]);

  const saveHallOfFame = useCallback(
    async (nextSeasons: HallOfFameSeason[]): Promise<boolean> => {
      setSaving(true);
      try {
        const isoNow = new Date().toISOString();
        const payload: HallOfFameData = {
          seasons: [...nextSeasons].sort((a, b) => String(b.season).localeCompare(String(a.season))),
          updatedAt: isoNow,
        };

        if (isSupabaseConfigured && navigator.onLine) {
          const { error } = await supabase.from("global_files").upsert({
            id: HOF_REMOTE_ID,
            data: payload,
            updated_at: isoNow,
          });
          if (error) throw error;
        }

        await localforage.setItem(HOF_STORAGE_KEY, payload);
        setData(payload);
        return true;
      } catch (err) {
        console.error("Error saving Hall of Fame:", err);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [isSupabaseConfigured]
  );

  return {
    data,
    loading,
    saving,
    saveHallOfFame,
    refetch: loadHallOfFame,
  };
}

/**
 * Returns true if the given team or player label represents undrafted / free-agent riders.
 */
export function isNonDraftTeam(value?: string | null): boolean {
  const norm = String(value || "").trim().toLowerCase();
  if (!norm) return true;
  return (
    norm === "no draft" ||
    norm.startsWith("no draft") ||
    norm === "libre" ||
    norm === "sin equipo" ||
    norm === "sin asignar"
  );
}

/**
 * Generates a ready-to-edit HallOfFameSeason snapshot from the currently loaded season's standings.
 */
export function buildSeasonSnapshot(params: {
  season: string;
  leaderboard: PlayerScore[];
  globalTeamWinsCount: Record<string, number>;
  cyclistRoundMap: Record<string, string>;
  totalRaces: number;
}): HallOfFameSeason {
  const { season, leaderboard, globalTeamWinsCount, cyclistRoundMap, totalRaces } = params;

  // Strictly exclude "No draft" / undrafted aggregates from standings, podium, MVP, and awards
  const draftedLeaderboard = leaderboard.filter(
    (p) => !isNonDraftTeam(p.jugador) && !isNonDraftTeam(p.nombreEquipo)
  );

  const sortedTeams = [...draftedLeaderboard]
    .sort((a, b) => b.puntos - a.puntos)
    .map((p) => {
      const wins =
        globalTeamWinsCount[p.nombreEquipo] ??
        globalTeamWinsCount[p.jugador] ??
        0;
      return {
        jugador: p.jugador,
        nombreEquipo: p.nombreEquipo || p.jugador,
        puntos: p.puntos,
        wins,
      };
    });

  const podium = sortedTeams.slice(0, 3).map((team, idx) => ({
    position: (idx + 1) as 1 | 2 | 3,
    manager: team.jugador,
    teamName: team.nombreEquipo,
    points: Math.round(team.puntos),
    wins: team.wins,
  }));

  // Aggregate points per drafted cyclist from drafted teams only
  const cyclistTotals = new Map<
    string,
    { name: string; points: number; manager: string; round: string }
  >();

  draftedLeaderboard.forEach((player) => {
    const teamLabel = player.nombreEquipo || player.jugador;
    (player.detalles || []).forEach((det) => {
      const name = (det.ciclista || "").trim();
      if (!name) return;
      const prev = cyclistTotals.get(name);
      const rawRound = det.ronda || cyclistRoundMap[name] || cyclistRoundMap[name.toLowerCase()] || "";
      const round = isNonDraftTeam(rawRound) ? "" : String(rawRound).trim();
      if (prev) {
        prev.points += Number(det.puntosObtenidos) || 0;
        if (!prev.round && round) prev.round = round;
      } else {
        cyclistTotals.set(name, {
          name,
          points: Number(det.puntosObtenidos) || 0,
          manager: teamLabel,
          round,
        });
      }
    });
  });

  const sortedCyclists = Array.from(cyclistTotals.values()).sort((a, b) => b.points - a.points);
  const topCyclist = sortedCyclists[0];

  // Robo del Draft: highest-scoring drafted cyclist in round >= 4 (fallback >= 2), ignoring invalid rounds like 99
  const parseValidRound = (r: string): number => {
    const digits = String(r || "").replace(/[^0-9]/g, "");
    const n = parseInt(digits, 10);
    if (!Number.isFinite(n) || n <= 0 || n >= 99) return 0;
    return n;
  };
  const lateRoundCyclists = sortedCyclists.filter((c) => parseValidRound(c.round) >= 4 && c.points > 0);
  const bestSteal =
    lateRoundCyclists[0] || sortedCyclists.find((c) => parseValidRound(c.round) >= 2 && c.points > 0);

  const mostWinsTeam = [...sortedTeams].sort((a, b) => b.wins - a.wins)[0];
  const lastTeam = sortedTeams.length > 3 ? sortedTeams[sortedTeams.length - 1] : null;

  const awards: HallOfFameSeason["awards"] = [];
  if (podium[0]) {
    awards.push({
      id: `champ-${season}`,
      title: "Campeón General",
      winner: podium[0].teamName,
      subtitle: `${podium[0].points.toLocaleString("es-ES")} pts`,
      icon: "jersey-yellow",
      category: "major",
    });
  }
  if (mostWinsTeam && mostWinsTeam.wins > 0) {
    awards.push({
      id: `wins-${season}`,
      title: "Rey de las Victorias",
      winner: mostWinsTeam.nombreEquipo,
      subtitle: `${mostWinsTeam.wins} victorias`,
      icon: "flag",
      category: "special",
    });
  }
  if (lastTeam) {
    awards.push({
      id: `lantern-${season}`,
      title: "Farolillo Rojo",
      winner: lastTeam.nombreEquipo,
      subtitle: `${Math.round(lastTeam.puntos).toLocaleString("es-ES")} pts`,
      icon: "lantern",
      category: "fun",
    });
  }

  return {
    id: `season-${season}-${Date.now()}`,
    season,
    title: `Temporada ${season}`,
    summary: `Cierre oficial de la temporada ${season} con ${totalRaces} carreras computadas.`,
    totalRaces,
    podium,
    mvpCyclist: topCyclist
      ? {
          name: topCyclist.name,
          points: Math.round(topCyclist.points),
          manager: topCyclist.manager,
        }
      : undefined,
    bestDraftPick: bestSteal
      ? {
          name: bestSteal.name,
          round: String(bestSteal.round),
          points: Math.round(bestSteal.points),
          manager: bestSteal.manager,
        }
      : undefined,
    awards,
    archivedAt: new Date().toISOString(),
  };
}

export type PresetAwardKey =
  | "tour"
  | "giro"
  | "vuelta"
  | "monuments"
  | "worlds"
  | "points"
  | "mountain"
  | "young"
  | "streak"
  | "panenkita"
  | "lantern";

export const PRESET_AWARD_DESCRIPTIONS: Record<PresetAwardKey, string> = {
  tour: "Equipo con más puntos fantasy acumulados en todas las etapas y clasificaciones del Tour de Francia.",
  giro: "Equipo con más puntos fantasy acumulados en todas las etapas y clasificaciones del Giro de Italia.",
  vuelta: "Equipo con más puntos fantasy acumulados en todas las etapas y clasificaciones de la Vuelta a España.",
  monuments: "Equipo con más puntos sumados entre los 5 Monumentos (Milán-San Remo, Flandes, París-Roubaix, Lieja y Lombardía).",
  worlds: "Equipo con más puntos sumados en los Campeonatos del Mundo UCI (ruta y contrarreloj).",
  points: "Regularidad / Puntos en GV — Equipo que más puntos acumula en las clasificaciones de Regularidad / Puntos de las Grandes Vueltas (Giro, Tour y Vuelta).",
  mountain: "Rey de la montaña en GV — Equipo que más puntos acumula en las clasificaciones de la Montaña de las Grandes Vueltas (Giro, Tour y Vuelta).",
  young: "Equipo con más puntos en clasificaciones de Mejor Joven (maillot blanco); si no figuran en el Excel, se calcula sumando los puntos de sus ciclistas Sub-25.",
  streak: "Equipo con la mayor racha de 3 o más carreras ganadas de forma consecutiva (desempatando por puntos en la racha); si nadie llega a 3 seguidas, premia la mayor puntuación en un solo mes.",
  panenkita: "Equipo que más puntos ha conseguido con sus elecciones tardías del Draft (rondas 20 a 25).",
  lantern: "Equipo que finaliza en última posición de la clasificación general de la temporada.",
};

export function getAwardDescription(title?: string | null, presetKey?: PresetAwardKey): string {
  if (presetKey && PRESET_AWARD_DESCRIPTIONS[presetKey]) {
    return PRESET_AWARD_DESCRIPTIONS[presetKey];
  }
  const norm = stripNorm(title);
  if (!norm) return "Trofeo o reconocimiento especial de la temporada.";
  if (norm.includes("campeon general")) {
    return "Equipo con mayor puntuación total al finalizar la temporada (excluyendo ciclistas no elegidos).";
  }
  if (norm.includes("rey de las victorias") || norm.includes("mas victorias")) {
    return "Equipo que más carreras oficiales ha ganado a lo largo de toda la temporada.";
  }
  if (norm.includes("tour de francia") || norm.includes("tour de france")) {
    return PRESET_AWARD_DESCRIPTIONS.tour;
  }
  if (norm.includes("giro")) {
    return PRESET_AWARD_DESCRIPTIONS.giro;
  }
  if (norm.includes("vuelta")) {
    return PRESET_AWARD_DESCRIPTIONS.vuelta;
  }
  if (norm.includes("monumento")) {
    return PRESET_AWARD_DESCRIPTIONS.monuments;
  }
  if (norm.includes("mundo") || norm.includes("mundial")) {
    return PRESET_AWARD_DESCRIPTIONS.worlds;
  }
  if (norm.includes("regularidad") || norm.includes("puntos")) {
    return PRESET_AWARD_DESCRIPTIONS.points;
  }
  if (norm.includes("montana")) {
    return PRESET_AWARD_DESCRIPTIONS.mountain;
  }
  if (norm.includes("joven")) {
    return PRESET_AWARD_DESCRIPTIONS.young;
  }
  if (norm.includes("racha")) {
    return PRESET_AWARD_DESCRIPTIONS.streak;
  }
  if (norm.includes("panenkita")) {
    return PRESET_AWARD_DESCRIPTIONS.panenkita;
  }
  if (norm.includes("farolillo")) {
    return PRESET_AWARD_DESCRIPTIONS.lantern;
  }
  return "Premio especial otorgado en esta temporada.";
}

export interface AwardSuggestion {
  winner: string;
  subtitle: string;
}

const stripNorm = (val?: string | null): string =>
  String(val || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const parseDraftRoundNum = (raw?: string | null): number => {
  if (!raw || isNonDraftTeam(raw)) return 0;
  const digits = String(raw).replace(/[^0-9]/g, "");
  const n = parseInt(digits, 10);
  if (!Number.isFinite(n) || n <= 0 || n >= 99) return 0;
  return n;
};

function isWorldChampionshipRace(raceName: string): boolean {
  const clean = stripNorm(raceName);
  if (!clean) return false;
  if (
    clean.includes("sub23") ||
    clean.includes("sub-23") ||
    clean.includes("u23") ||
    clean.includes("junior") ||
    clean.includes("femenin") ||
    clean.includes("women")
  ) {
    return false;
  }
  return (
    clean.includes("mundial") ||
    clean.includes("campeonato del mundo") ||
    clean.includes("world championship") ||
    clean.includes("uci world") ||
    clean === "wc" ||
    clean.startsWith("wc ") ||
    clean.startsWith("cm ") ||
    clean.includes("mundo ruta") ||
    clean.includes("mundo cri")
  );
}

function pickTopScorer(scores: Map<string, number>): { winners: string[]; points: number } | null {
  let maxPts = 0;
  scores.forEach((pts) => {
    if (pts > maxPts) maxPts = pts;
  });
  if (maxPts <= 0) return null;
  const winners: string[] = [];
  scores.forEach((pts, team) => {
    if (Math.abs(pts - maxPts) < 0.001) {
      winners.push(team);
    }
  });
  return { winners, points: Math.round(maxPts) };
}

/**
 * Computes an automatic winner + points/data suggestion for a Hall of Fame quick preset
 * using the currently loaded season's Excel/Sheets data (excluding "No draft").
 */
export function suggestPresetAwardWinner(
  presetKey: PresetAwardKey,
  params: {
    season: string;
    leaderboard: PlayerScore[];
    raceWinners: Record<string, string>;
    cyclistMetadata: Record<string, CyclistMetadata>;
    cyclistRoundMap: Record<string, string>;
    carrerasData?: CarreraRow[] | null;
  }
): AwardSuggestion | null {
  const { season, leaderboard, raceWinners, cyclistMetadata, cyclistRoundMap, carrerasData } = params;
  const drafted = leaderboard.filter(
    (p) => !isNonDraftTeam(p.jugador) && !isNonDraftTeam(p.nombreEquipo)
  );
  if (drafted.length === 0) return null;

  const fmtPts = (n: number) => `${Math.round(n).toLocaleString("es-ES")} pts`;

  // Helper: sum points per team matching a detail predicate
  const sumByDetail = (predicate: (det: PlayerScore["detalles"][number]) => boolean) => {
    const totals = new Map<string, number>();
    drafted.forEach((p) => {
      const team = p.nombreEquipo || p.jugador;
      let sum = 0;
      (p.detalles || []).forEach((d) => {
        if (predicate(d)) sum += Number(d.puntosObtenidos) || 0;
      });
      if (sum > 0) totals.set(team, sum);
    });
    return pickTopScorer(totals);
  };

  if (presetKey === "tour" || presetKey === "giro" || presetKey === "vuelta") {
    const top = sumByDetail((d) => getGrandTourKey(d.carrera || "") === presetKey);
    if (!top) return null;
    return {
      winner: top.winners.join(" / "),
      subtitle: fmtPts(top.points),
    };
  }

  if (presetKey === "monuments") {
    const top = sumByDetail((d) => isMonument(d.carrera || ""));
    if (!top) return null;

    // Also count monument race wins for the top team(s) if available
    const seenMon = new Set<string>();
    const monWins: Record<string, number> = {};
    Object.entries(raceWinners || {}).forEach(([raceName, winnerTeam]) => {
      if (isNonDraftTeam(winnerTeam) || !isMonument(raceName)) return;
      const canon = normalizeRaceName(raceName);
      if (seenMon.has(canon)) return;
      seenMon.add(canon);
      monWins[winnerTeam] = (monWins[winnerTeam] || 0) + 1;
    });

    const primaryWins = top.winners.length === 1 ? monWins[top.winners[0]] || 0 : 0;
    return {
      winner: top.winners.join(" / "),
      subtitle:
        primaryWins > 0
          ? `${fmtPts(top.points)} · ${primaryWins} ${primaryWins === 1 ? "victoria" : "victorias"}`
          : fmtPts(top.points),
    };
  }

  if (presetKey === "worlds") {
    const top = sumByDetail((d) => isWorldChampionshipRace(d.carrera || ""));
    if (!top) return null;
    return {
      winner: top.winners.join(" / "),
      subtitle: fmtPts(top.points),
    };
  }

  if (presetKey === "points") {
    const isPointsClass = (d: PlayerScore["detalles"][number]) => {
      const t = stripNorm(d.tipoResultado);
      return t.includes("regularidad") || t.includes("puntos") || t === "cp";
    };
    const topGV = sumByDetail((d) => isGrandTour(d.carrera || "") && isPointsClass(d));
    const top = topGV || sumByDetail(isPointsClass);
    if (!top) return null;
    return {
      winner: top.winners.join(" / "),
      subtitle: fmtPts(top.points),
    };
  }

  if (presetKey === "mountain") {
    const isMountainClass = (d: PlayerScore["detalles"][number]) => {
      const t = stripNorm(d.tipoResultado);
      return t.includes("montana") || t === "cm" || t.includes("kom");
    };
    const topGV = sumByDetail((d) => isGrandTour(d.carrera || "") && isMountainClass(d));
    const top = topGV || sumByDetail(isMountainClass);
    if (!top) return null;
    return {
      winner: top.winners.join(" / "),
      subtitle: fmtPts(top.points),
    };
  }

  if (presetKey === "young") {
    // 1. Check explicit Young classification points first
    const byClassification = sumByDetail((d) => {
      const t = stripNorm(d.tipoResultado);
      return t.includes("joven") || t === "cj";
    });
    if (byClassification) {
      return {
        winner: byClassification.winners.join(" / "),
        subtitle: fmtPts(byClassification.points),
      };
    }

    // 2. Fallback: sum points from U25 drafted cyclists per team
    const seasonYear = parseInt(String(season).replace(/[^0-9]/g, ""), 10) || new Date().getFullYear();
    const normMeta: Record<string, CyclistMetadata> = {};
    Object.entries(cyclistMetadata || {}).forEach(([k, v]) => {
      normMeta[normalizeStr(k)] = v;
    });

    const isYoungCyclist = (cyclistName: string): boolean => {
      const meta = cyclistMetadata?.[cyclistName] || normMeta[normalizeStr(cyclistName)];
      if (!meta) return false;
      const age = parseInt(String(meta.edad || "").replace(/[^0-9]/g, ""), 10);
      if (Number.isFinite(age) && age > 0 && age <= 25) return true;
      const born = parseInt(String(meta.nacido || "").replace(/[^0-9]/g, ""), 10);
      if (Number.isFinite(born) && born >= 1980 && seasonYear - born <= 25) return true;
      return false;
    };

    const byU25 = sumByDetail((d) => isYoungCyclist(d.ciclista || ""));
    if (!byU25) return null;
    return {
      winner: byU25.winners.join(" / "),
      subtitle: `${fmtPts(byU25.points)} (Sub-25)`,
    };
  }

  if (presetKey === "panenkita") {
    const top = sumByDetail((d) => {
      const rawRound =
        d.ronda || cyclistRoundMap[d.ciclista] || cyclistRoundMap[(d.ciclista || "").toLowerCase()] || "";
      const r = parseDraftRoundNum(rawRound);
      return r >= 20 && r <= 25;
    });
    if (!top) return null;
    return {
      winner: top.winners.join(" / "),
      subtitle: `${fmtPts(top.points)} (R20-R25)`,
    };
  }

  if (presetKey === "streak") {
    // 1. Require 3+ consecutive race wins chronologically; break ties by points scored during that winning streak
    if (Array.isArray(carrerasData) && carrerasData.length > 0) {
      const racePtsByTeam = new Map<string, number>();
      drafted.forEach((p) => {
        const team = p.nombreEquipo || p.jugador;
        (p.detalles || []).forEach((d) => {
          const canon = normalizeRaceName(d.carrera || "");
          if (!canon) return;
          const k = `${team}###${canon}`;
          racePtsByTeam.set(k, (racePtsByTeam.get(k) || 0) + (Number(d.puntosObtenidos) || 0));
        });
      });

      const orderedRaces = carrerasData
        .map((r, idx) => {
          const name = String(getVal(r, "Carrera") || getVal(r, "Prueba") || "").trim();
          const dateVal = parseDate(String(getVal(r, "Fecha") || ""));
          const winner =
            raceWinners?.[name] ||
            raceWinners?.[normalizeRaceName(name)] ||
            raceWinners?.[normalizeStr(name)];
          return { name, canon: normalizeRaceName(name), dateVal, idx, winner };
        })
        .filter((r) => r.name && r.winner && !isNonDraftTeam(r.winner))
        .sort((a, b) => (a.dateVal !== b.dateVal ? a.dateVal - b.dateVal : a.idx - b.idx));

      let bestStreak = 0;
      let bestStreakPoints = 0;
      let bestTeams = new Set<string>();
      let currentTeam = "";
      let currentStreak = 0;
      let currentStreakPoints = 0;

      orderedRaces.forEach((r) => {
        const racePts = racePtsByTeam.get(`${r.winner}###${r.canon}`) || 0;
        if (r.winner === currentTeam) {
          currentStreak += 1;
          currentStreakPoints += racePts;
        } else {
          currentTeam = r.winner!;
          currentStreak = 1;
          currentStreakPoints = racePts;
        }

        if (
          currentStreak > bestStreak ||
          (currentStreak === bestStreak && currentStreakPoints > bestStreakPoints + 0.001)
        ) {
          bestStreak = currentStreak;
          bestStreakPoints = currentStreakPoints;
          bestTeams = new Set([currentTeam]);
        } else if (
          currentStreak === bestStreak &&
          Math.abs(currentStreakPoints - bestStreakPoints) <= 0.001
        ) {
          bestTeams.add(currentTeam);
        }
      });

      if (bestStreak >= 3 && bestTeams.size > 0) {
        return {
          winner: Array.from(bestTeams).join(" / "),
          subtitle:
            bestStreakPoints > 0
              ? `${bestStreak} victorias seguidas (${fmtPts(bestStreakPoints)})`
              : `${bestStreak} victorias seguidas`,
        };
      }
    }

    // 2. Fallback: best single-month points burst across drafted teams
    const monthNames = [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
    ];
    const raceMonthByCanon = new Map<string, number>();
    (carrerasData || []).forEach((r) => {
      const name = String(getVal(r, "Carrera") || getVal(r, "Prueba") || "").trim();
      const dateStr = String(getVal(r, "Fecha") || "").trim();
      const parts = dateStr.split(/[-/]/);
      if (name && parts.length >= 2) {
        const m = parseInt(parts[1], 10) - 1;
        if (m >= 0 && m <= 11) {
          raceMonthByCanon.set(normalizeRaceName(name), m);
        }
      }
    });

    let bestBurst = 0;
    let bestBurstTeam = "";
    let bestBurstMonth = -1;

    drafted.forEach((p) => {
      const team = p.nombreEquipo || p.jugador;
      const byMonth = new Map<number, number>();
      (p.detalles || []).forEach((d) => {
        let monthIdx = raceMonthByCanon.get(normalizeRaceName(d.carrera || ""));
        if (monthIdx === undefined && d.fecha) {
          const parts = String(d.fecha).split(/[-/]/);
          if (parts.length >= 2) {
            const m = parseInt(parts[1], 10) - 1;
            if (m >= 0 && m <= 11) monthIdx = m;
          }
        }
        if (monthIdx !== undefined) {
          byMonth.set(monthIdx, (byMonth.get(monthIdx) || 0) + (Number(d.puntosObtenidos) || 0));
        }
      });
      byMonth.forEach((pts, mIdx) => {
        if (pts > bestBurst) {
          bestBurst = pts;
          bestBurstTeam = team;
          bestBurstMonth = mIdx;
        }
      });
    });

    if (bestBurst > 0 && bestBurstTeam) {
      const mLabel = bestBurstMonth >= 0 ? ` (${monthNames[bestBurstMonth]})` : "";
      return {
        winner: bestBurstTeam,
        subtitle: `${fmtPts(bestBurst)}${mLabel}`,
      };
    }

    return null;
  }

  if (presetKey === "lantern") {
    const sorted = [...drafted].sort((a, b) => a.puntos - b.puntos);
    const last = sorted[0];
    if (!last) return null;
    return {
      winner: last.nombreEquipo || last.jugador,
      subtitle: fmtPts(last.puntos),
    };
  }

  return null;
}
