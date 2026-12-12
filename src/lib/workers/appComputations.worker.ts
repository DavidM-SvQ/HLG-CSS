import {
  computeSeasonData,
  type ComputeSeasonInput,
  type ComputedSeasonPayload,
} from '../computations/computeSeasonData';

export interface ComputeWorkerRequest {
  requestId: number;
  payload: ComputeSeasonInput;
}

export interface ComputeWorkerResponse {
  requestId: number;
  ok: boolean;
  result?: ComputedSeasonPayload;
  error?: string;
}

self.onmessage = (event: MessageEvent<ComputeWorkerRequest>) => {
  const { requestId, payload } = event.data;
  try {
    const result = computeSeasonData(payload);
    const response: ComputeWorkerResponse = { requestId, ok: true, result };
    self.postMessage(response);
  } catch (err) {
    const response: ComputeWorkerResponse = {
      requestId,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(response);
  }
};
