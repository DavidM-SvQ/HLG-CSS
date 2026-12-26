import {
  computeSeasonData,
  type ComputeSeasonInput,
  type ComputedSeasonPayload,
} from '../computations/computeSeasonData';
import {
  computeLeagueAchievements,
  type ComputeLeagueAchievementsInput,
} from '../achievements/achievementsEngine';
import type { LeagueAchievementsReport } from '../achievements/types';

export type ComputeWorkerRequest =
  | {
      type: 'COMPUTE_SEASON';
      requestId: number;
      payload: ComputeSeasonInput;
    }
  | {
      type: 'COMPUTE_ACHIEVEMENTS';
      requestId: number;
      payload: ComputeLeagueAchievementsInput;
    };

export type ComputeWorkerResponse =
  | {
      type: 'COMPUTE_SEASON';
      requestId: number;
      ok: boolean;
      result?: ComputedSeasonPayload;
      error?: string;
    }
  | {
      type: 'COMPUTE_ACHIEVEMENTS';
      requestId: number;
      ok: boolean;
      result?: LeagueAchievementsReport;
      error?: string;
    };

self.onmessage = (event: MessageEvent<ComputeWorkerRequest>) => {
  const message = event.data;
  try {
    if (message.type === 'COMPUTE_ACHIEVEMENTS') {
      const result = computeLeagueAchievements(message.payload);
      const response: ComputeWorkerResponse = {
        type: 'COMPUTE_ACHIEVEMENTS',
        requestId: message.requestId,
        ok: true,
        result,
      };
      self.postMessage(response);
      return;
    }

    const result = computeSeasonData(message.payload);
    const response: ComputeWorkerResponse = {
      type: 'COMPUTE_SEASON',
      requestId: message.requestId,
      ok: true,
      result,
    };
    self.postMessage(response);
  } catch (err) {
    const response: ComputeWorkerResponse = {
      type: message.type,
      requestId: message.requestId,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(response);
  }
};
