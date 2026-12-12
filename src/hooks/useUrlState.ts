import { useCallback, useState, useRef, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";

interface UrlBatchState {
  pathname: string;
  updates: Map<string, string | null>;
  onFlushed: Set<() => void>;
  scheduled: boolean;
}

const batchState: UrlBatchState = {
  pathname: "",
  updates: new Map(),
  onFlushed: new Set(),
  scheduled: false,
};

export function useUrlState<T>(
  key: string,
  initialValue: T
): [T, (val: T | ((prev: T) => T)) => void] {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const stringifiedInitialValue = JSON.stringify(initialValue);
  const initialValueRef = useRef(initialValue);
  const stateRef = useRef<T | undefined>(undefined);

  // Synchronously update initialValueRef ONLY when stringifiedInitialValue actually changes
  const prevStringifiedInitialRef = useRef(stringifiedInitialValue);
  if (prevStringifiedInitialRef.current !== stringifiedInitialValue) {
    prevStringifiedInitialRef.current = stringifiedInitialValue;
    try {
      initialValueRef.current = stringifiedInitialValue
        ? JSON.parse(stringifiedInitialValue)
        : initialValue;
    } catch {
      initialValueRef.current = initialValue;
    }
  }

  // Parse value from URL
  const getUrlValue = useCallback(() => {
    const val = searchParams.get(key);
    if (val !== null) {
      if (Array.isArray(initialValueRef.current)) {
        if (val.trim() === "") {
          if (Array.isArray(stateRef.current) && stateRef.current.length === 0) {
            return stateRef.current;
          }
          return initialValueRef.current;
        }
        const arr = val.split(",").filter((v) => v.trim() !== "") as unknown as T;
        if (JSON.stringify(arr) === JSON.stringify(stateRef.current)) {
          return stateRef.current as T;
        }
        return arr;
      }
      if (typeof initialValueRef.current === "number") {
        if (val.trim() === "") return initialValueRef.current;
        const num = Number(val);
        if (Number.isNaN(num)) return initialValueRef.current;
        return num as unknown as T;
      }
      if (typeof initialValueRef.current === "boolean") {
        return (val === "true") as unknown as T;
      }
      if (typeof initialValueRef.current === "object" && initialValueRef.current !== null) {
        try {
          const parsed = JSON.parse(val) as T;
          if (JSON.stringify(parsed) === JSON.stringify(stateRef.current)) {
            return stateRef.current as T;
          }
          return parsed;
        } catch {
          return initialValueRef.current;
        }
      }
      return val as unknown as T;
    }
    return initialValueRef.current;
  }, [key, searchParams]);

  const [state, setState] = useState<T>(() => getUrlValue());

  if (state !== undefined) {
    stateRef.current = state;
  }
  const skipSyncRef = useRef(false);

  // Sync from URL to state when URL changes externally (e.g., Back/Forward navigation)
  useEffect(() => {
    if (!skipSyncRef.current) {
      const nextVal = getUrlValue();
      if (JSON.stringify(stateRef.current) !== JSON.stringify(nextVal)) {
        setState(nextVal);
      }
    }
  }, [key, searchParams, getUrlValue]);

  const setUrlState = useCallback(
    (newVal: T | ((prev: T) => T)) => {
      const prev = stateRef.current as T;
      const computedVal = typeof newVal === "function" ? (newVal as (p: T) => T)(prev) : newVal;

      skipSyncRef.current = true;
      setState(computedVal);
      stateRef.current = computedVal;

      let stringVal = "";
      if (Array.isArray(computedVal)) {
        stringVal = computedVal.join(",");
      } else if (typeof computedVal === "object" && computedVal !== null) {
        stringVal = JSON.stringify(computedVal);
        if (Object.keys(computedVal).length === 0) stringVal = "";
      } else {
        stringVal = String(computedVal);
      }

      const currentPathname = window.location.pathname;
      if (batchState.pathname !== currentPathname) {
        batchState.updates.clear();
        batchState.onFlushed.forEach((cb) => cb());
        batchState.onFlushed.clear();
        batchState.pathname = currentPathname;
      }

      const shouldDelete =
        stringVal === "" ||
        stringVal === "[]" ||
        computedVal === null ||
        computedVal === undefined ||
        (typeof computedVal !== "object" && computedVal === initialValueRef.current) ||
        (Array.isArray(computedVal) && computedVal.length === 0) ||
        (typeof computedVal === "object" &&
          JSON.stringify(computedVal) === JSON.stringify(initialValueRef.current));

      batchState.updates.set(key, shouldDelete ? null : stringVal);
      batchState.onFlushed.add(() => {
        skipSyncRef.current = false;
      });

      if (!batchState.scheduled) {
        batchState.scheduled = true;
        queueMicrotask(() => {
          const targetPathname = batchState.pathname;
          const updatesSnapshot = new Map(batchState.updates);
          const callbacks = Array.from(batchState.onFlushed);

          batchState.updates.clear();
          batchState.onFlushed.clear();
          batchState.scheduled = false;

          try {
            // Abort flush if route changed before microtask ran
            if (window.location.pathname !== targetPathname) {
              return;
            }

            const params = new URLSearchParams(window.location.search);
            updatesSnapshot.forEach((val, paramKey) => {
              if (val === null) {
                params.delete(paramKey);
              } else {
                params.set(paramKey, val);
              }
            });

            const nextQuery = params.toString();
            const nextSearch = nextQuery ? `?${nextQuery}` : "";
            if (nextSearch !== window.location.search) {
              navigate(`${targetPathname}${nextSearch}${window.location.hash}`, {
                replace: true,
              });
            }
          } finally {
            callbacks.forEach((cb) => cb());
          }
        });
      }
    },
    [key, navigate]
  );

  return [state, setUrlState];
}
