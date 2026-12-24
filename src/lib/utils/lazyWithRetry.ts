import React, { ComponentType } from "react";

const RELOAD_STORAGE_KEY = "__hlg_lazy_reload_ts";
const RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error: unknown): boolean {
  if (!error) return false;
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : String(error);
  const lower = message.toLowerCase();
  return (
    lower.includes("failed to fetch dynamically imported module") ||
    lower.includes("importing a module script failed") ||
    lower.includes("error loading dynamically imported module") ||
    lower.includes("chunkloaderror") ||
    lower.includes("loading chunk") ||
    lower.includes("loading css chunk")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

interface LazyRetryOptions {
  retries?: number;
  baseDelayMs?: number;
}

/**
 * Drop-in replacement for React.lazy that automatically retries transient
 * dynamic import failures (e.g. HTTP 429 rate limits in preview environments
 * or brief network hiccups) with exponential backoff + jitter, falling back
 * to a single guarded reload before bubbling to ErrorBoundary.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  options: LazyRetryOptions = {}
): React.LazyExoticComponent<T> {
  const { retries = 3, baseDelayMs = 500 } = options;

  return React.lazy(async () => {
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await importer();
      } catch (error) {
        lastError = error;

        if (!isDynamicImportError(error)) {
          throw error;
        }

        if (attempt < retries) {
          const jitter = Math.floor(Math.random() * 280);
          const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
          await sleep(delay);
        }
      }
    }

    // All retries exhausted on a dynamic import error: attempt at most one clean reload
    // within RELOAD_COOLDOWN_MS so we never enter an infinite reload loop.
    try {
      const now = Date.now();
      const lastReload = Number(window.sessionStorage.getItem(RELOAD_STORAGE_KEY) || "0");
      if (!lastReload || now - lastReload > RELOAD_COOLDOWN_MS) {
        window.sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now));
        window.location.reload();
        return await new Promise<{ default: T }>(() => {});
      }
    } catch {
      // sessionStorage may be unavailable in restricted contexts; fall through to ErrorBoundary
    }

    throw lastError;
  });
}
