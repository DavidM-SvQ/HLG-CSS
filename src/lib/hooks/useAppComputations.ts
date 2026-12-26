import { useEffect, useRef } from 'react';
import localforage from 'localforage';
import { useShallow } from 'zustand/react/shallow';
import { useDataStore } from '../stores/useDataStore';
import { useComputedStore } from '../stores/useComputedStore';
import {
  computeSeasonData,
  type ComputeSeasonInput,
  type ComputedSeasonPayload,
} from '../computations/computeSeasonData';
import {
  computeLeagueAchievements,
  type ComputeLeagueAchievementsInput,
} from '../achievements/achievementsEngine';
import { parseAchievementsCriteria } from '../achievements/achievementsConfig';
import type { LeagueAchievementsReport } from '../achievements/types';
import type {
  ComputeWorkerRequest,
  ComputeWorkerResponse,
} from '../workers/appComputations.worker';

const COMPUTED_CACHE_PREFIX = 'fantasy_ciclismo_computed_v3_';
const MAX_CACHED_SIGNATURES = 3;

const computedCacheStore = localforage.createInstance({
  name: 'fantasy-ciclismo-hlg',
  storeName: 'computed_season_cache',
});

async function persistComputedCache(cacheKey: string, payload: ComputedSeasonPayload): Promise<void> {
  try {
    await computedCacheStore.setItem(cacheKey, {
      savedAt: Date.now(),
      payload,
    });

    const keys = await computedCacheStore.keys();
    const cacheKeys = keys.filter((k) => k.startsWith(COMPUTED_CACHE_PREFIX));
    if (cacheKeys.length > MAX_CACHED_SIGNATURES) {
      const entries = await Promise.all(
        cacheKeys.map(async (k) => {
          const item = await computedCacheStore.getItem<{ savedAt?: number }>(k);
          return { key: k, savedAt: item?.savedAt ?? 0 };
        })
      );
      entries.sort((a, b) => b.savedAt - a.savedAt);
      const stale = entries.slice(MAX_CACHED_SIGNATURES);
      await Promise.all(stale.map((entry) => computedCacheStore.removeItem(entry.key)));
    }
  } catch (err) {
    console.warn('Could not persist computed cache to IndexedDB:', err);
  }
}

async function readComputedCache(cacheKey: string): Promise<ComputedSeasonPayload | null> {
  try {
    const cached = await computedCacheStore.getItem<{ payload?: ComputedSeasonPayload }>(cacheKey);
    if (cached && cached.payload && Array.isArray(cached.payload.leaderboard)) {
      return cached.payload;
    }
  } catch (err) {
    console.warn('Could not read computed cache from IndexedDB:', err);
  }
  return null;
}

export function useAppComputations() {
  const carrerasFile = useDataStore((s) => s.files.carreras);
  const ciclistasFile = useDataStore((s) => s.files.ciclistas);
  const eleccionesFile = useDataStore((s) => s.files.elecciones);
  const equiposFile = useDataStore((s) => s.files.equipos);
  const puntosFile = useDataStore((s) => s.files.puntos);
  const resultadosFile = useDataStore((s) => s.files.resultados);
  const configuracionFile = useDataStore((s) => s.files.configuracion);
  const selectedSeason = useDataStore((s) => s.selectedSeason);

  const {
    leaderboard,
    uniqueRaces,
    raceWinners,
    cyclistMetadata,
    playerByCyclist,
    cyclistRoundMap,
    raceCategoryByName,
    globalTeamWinsCount,
    globalTeamPartialWinsCount,
    setComputedData,
    setIsComputing,
    setAchievementsData,
    setIsComputingAchievements,
  } = useComputedStore(
    useShallow((s) => ({
      leaderboard: s.leaderboard,
      uniqueRaces: s.uniqueRaces,
      raceWinners: s.raceWinners,
      cyclistMetadata: s.cyclistMetadata,
      playerByCyclist: s.playerByCyclist,
      cyclistRoundMap: s.cyclistRoundMap,
      raceCategoryByName: s.raceCategoryByName,
      globalTeamWinsCount: s.globalTeamWinsCount,
      globalTeamPartialWinsCount: s.globalTeamPartialWinsCount,
      setComputedData: s.setComputedData,
      setIsComputing: s.setIsComputing,
      setAchievementsData: s.setAchievementsData,
      setIsComputingAchievements: s.setIsComputingAchievements,
    }))
  );

  const lastDataSig = useRef<string>('');
  const lastAchievementsSig = useRef<string>('');
  const workerRef = useRef<Worker | null>(null);
  const activeSeasonRequestIdRef = useRef<number>(0);
  const activeAchievementsRequestIdRef = useRef<number>(0);

  const getOrCreateWorker = (): Worker | null => {
    if (typeof Worker === 'undefined') return null;
    if (!workerRef.current) {
      workerRef.current = new Worker(
        new URL('../workers/appComputations.worker.ts', import.meta.url),
        { type: 'module' }
      );
    }
    return workerRef.current;
  };

  // Terminate worker cleanly on unmount
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  // 1. Season scoring & metadata computation (Web Worker + IndexedDB cache)
  useEffect(() => {
    const anyLoading = Boolean(
      resultadosFile?.loading ||
      equiposFile?.loading ||
      puntosFile?.loading ||
      eleccionesFile?.loading ||
      carrerasFile?.loading ||
      ciclistasFile?.loading
    );

    const hasMinimumFiles =
      Array.isArray(resultadosFile?.data) &&
      Array.isArray(equiposFile?.data) &&
      Array.isArray(puntosFile?.data) &&
      Array.isArray(eleccionesFile?.data) &&
      Array.isArray(carrerasFile?.data) &&
      Array.isArray(ciclistasFile?.data);

    if (!hasMinimumFiles) {
      if (!anyLoading) {
        lastDataSig.current = '';
        lastAchievementsSig.current = '';
        setComputedData({
          leaderboard: [],
          raceWinners: {},
          globalTeamWinsCount: {},
          globalTeamPartialWinsCount: { totals: {}, byRace: {} },
          uniqueRaces: [],
          cyclistMetadata: {},
          playerOrderMap: {},
          playerByCyclist: {},
          playerTeamMap: {},
          teamToPlayerMap: {},
          cyclistRoundMap: {},
          raceCategoryByName: {},
          unassignedPointsLog: [],
          assignedPointsLog: [],
          debugLastRows: [],
          achievementsReport: null,
          achievementsSignature: '',
        });
        setIsComputing(false);
      }
      return;
    }

    const currentSig = [
      selectedSeason,
      `${resultadosFile.data!.length}@${resultadosFile.updatedAt || ''}`,
      `${equiposFile.data!.length}@${equiposFile.updatedAt || ''}`,
      `${puntosFile.data!.length}@${puntosFile.updatedAt || ''}`,
      `${eleccionesFile.data!.length}@${eleccionesFile.updatedAt || ''}`,
      `${carrerasFile.data!.length}@${carrerasFile.updatedAt || ''}`,
      `${ciclistasFile.data!.length}@${ciclistasFile.updatedAt || ''}`,
    ].join('|');

    if (currentSig === lastDataSig.current && lastDataSig.current !== '') {
      return;
    }

    let cancelled = false;
    const requestId = ++activeSeasonRequestIdRef.current;
    const cacheKey = `${COMPUTED_CACHE_PREFIX}${currentSig}`;

    const runComputation = async () => {
      // 1. Try IndexedDB cache first (no 5MB sessionStorage cap)
      const cachedPayload = await readComputedCache(cacheKey);
      if (cancelled || activeSeasonRequestIdRef.current !== requestId) return;

      if (cachedPayload) {
        lastDataSig.current = currentSig;
        setComputedData(cachedPayload);
        setIsComputing(false);
        return;
      }

      // 2. Compute off main thread via Web Worker
      lastDataSig.current = currentSig;
      setIsComputing(true);

      const input: ComputeSeasonInput = {
        carreras: carrerasFile.data!,
        ciclistas: ciclistasFile.data!,
        elecciones: eleccionesFile.data!,
        equipos: equiposFile.data!,
        puntos: puntosFile.data!,
        resultados: resultadosFile.data!,
      };

      const applyResult = (payload: ComputedSeasonPayload) => {
        if (cancelled || activeSeasonRequestIdRef.current !== requestId) return;
        setComputedData(payload);
        setIsComputing(false);
        void persistComputedCache(cacheKey, payload);
      };

      try {
        const worker = getOrCreateWorker();
        if (worker) {
          const handleMessage = (event: MessageEvent<ComputeWorkerResponse>) => {
            const msg = event.data;
            if (!msg || msg.type !== 'COMPUTE_SEASON' || msg.requestId !== requestId) return;
            worker.removeEventListener('message', handleMessage);
            worker.removeEventListener('error', handleError);

            if (msg.ok && msg.result) {
              applyResult(msg.result);
            } else {
              console.warn('Computation worker returned error, falling back to main thread:', msg.error);
              applyResult(computeSeasonData(input));
            }
          };

          const handleError = (err: ErrorEvent) => {
            worker.removeEventListener('message', handleMessage);
            worker.removeEventListener('error', handleError);
            console.warn('Computation worker failed, falling back to main thread:', err.message);
            workerRef.current?.terminate();
            workerRef.current = null;
            applyResult(computeSeasonData(input));
          };

          worker.addEventListener('message', handleMessage);
          worker.addEventListener('error', handleError);

          const message: ComputeWorkerRequest = {
            type: 'COMPUTE_SEASON',
            requestId,
            payload: input,
          };
          worker.postMessage(message);
          return;
        }
      } catch (err) {
        console.warn('Unable to spawn Web Worker, computing on main thread:', err);
      }

      // Fallback when Web Workers are unavailable
      applyResult(computeSeasonData(input));
    };

    const timer = setTimeout(() => {
      void runComputation();
    }, 30);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    carrerasFile,
    ciclistasFile,
    eleccionesFile,
    equiposFile,
    puntosFile,
    resultadosFile,
    selectedSeason,
    setComputedData,
    setIsComputing,
  ]);

  // 2. Precompute league achievements off the main thread in the same Web Worker
  useEffect(() => {
    if (!leaderboard.length) {
      lastAchievementsSig.current = '';
      return;
    }

    const parsedCriteria = parseAchievementsCriteria(configuracionFile?.data);
    const criteriaKey = JSON.stringify(parsedCriteria);
    const sig = [
      selectedSeason,
      leaderboard.length,
      leaderboard[0]?.puntos ?? 0,
      uniqueRaces.length,
      eleccionesFile?.data?.length ?? 0,
      criteriaKey,
    ].join('|');

    if (sig === lastAchievementsSig.current) {
      return;
    }

    let cancelled = false;
    const requestId = ++activeAchievementsRequestIdRef.current;

    const input: ComputeLeagueAchievementsInput = {
      season: selectedSeason,
      elecciones: eleccionesFile?.data ?? [],
      leaderboard,
      uniqueRaces,
      raceWinners,
      cyclistMetadata,
      playerByCyclist,
      cyclistRoundMap,
      raceCategoryByName,
      globalTeamWinsCount,
      globalTeamPartialWinsCount,
      criteria: parsedCriteria,
      includeDisabled: false,
    };

    const applyAchievements = (report: LeagueAchievementsReport) => {
      if (cancelled || activeAchievementsRequestIdRef.current !== requestId) return;
      lastAchievementsSig.current = sig;
      setAchievementsData(report, sig);
    };

    setIsComputingAchievements(true);

    const timer = setTimeout(() => {
      if (cancelled) return;
      try {
        const worker = getOrCreateWorker();
        if (worker) {
          const handleMessage = (event: MessageEvent<ComputeWorkerResponse>) => {
            const msg = event.data;
            if (!msg || msg.type !== 'COMPUTE_ACHIEVEMENTS' || msg.requestId !== requestId) return;
            worker.removeEventListener('message', handleMessage);
            worker.removeEventListener('error', handleError);

            if (msg.ok && msg.result) {
              applyAchievements(msg.result);
            } else {
              console.warn('Achievements worker returned error, falling back to main thread:', msg.error);
              applyAchievements(computeLeagueAchievements(input));
            }
          };

          const handleError = (err: ErrorEvent) => {
            worker.removeEventListener('message', handleMessage);
            worker.removeEventListener('error', handleError);
            console.warn('Achievements worker failed, falling back to main thread:', err.message);
            workerRef.current?.terminate();
            workerRef.current = null;
            applyAchievements(computeLeagueAchievements(input));
          };

          worker.addEventListener('message', handleMessage);
          worker.addEventListener('error', handleError);

          const message: ComputeWorkerRequest = {
            type: 'COMPUTE_ACHIEVEMENTS',
            requestId,
            payload: input,
          };
          worker.postMessage(message);
          return;
        }
      } catch (err) {
        console.warn('Unable to dispatch achievements to Web Worker, computing on main thread:', err);
      }

      applyAchievements(computeLeagueAchievements(input));
    }, 50);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    selectedSeason,
    leaderboard,
    uniqueRaces,
    raceWinners,
    cyclistMetadata,
    playerByCyclist,
    cyclistRoundMap,
    raceCategoryByName,
    globalTeamWinsCount,
    globalTeamPartialWinsCount,
    eleccionesFile?.data,
    configuracionFile?.data,
    setAchievementsData,
    setIsComputingAchievements,
  ]);
}
