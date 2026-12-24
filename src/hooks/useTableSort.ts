import { useState, useCallback } from "react";
import type { SortDirection } from "../components/ui/SortableHeader";

export interface TableSortState<K extends string> {
  sortKey: K;
  sortDir: SortDirection;
  toggleSort: (key: K, defaultDir?: SortDirection) => void;
  setSortKey: (key: K) => void;
  setSortDir: (dir: SortDirection) => void;
}

/**
 * Lightweight hook for client-side table column sorting.
 * Toggles asc/desc when clicking the active column, or selects a new column
 * with a sensible default direction (asc for text keys, desc for numeric keys).
 */
export function useTableSort<K extends string>(
  initialKey: K,
  initialDir: SortDirection = "desc",
  ascDefaultKeys: readonly K[] = []
): TableSortState<K> {
  const [sortKey, setSortKey] = useState<K>(initialKey);
  const [sortDir, setSortDir] = useState<SortDirection>(initialDir);

  const toggleSort = useCallback(
    (key: K, explicitDefaultDir?: SortDirection) => {
      if (sortKey === key) {
        setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(key);
        const fallbackDir: SortDirection =
          explicitDefaultDir ?? (ascDefaultKeys.includes(key) ? "asc" : "desc");
        setSortDir(fallbackDir);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sortKey]
  );

  return { sortKey, sortDir, toggleSort, setSortKey, setSortDir };
}

export function compareStrings(a: string | null | undefined, b: string | null | undefined): number {
  return String(a || "").localeCompare(String(b || ""), "es", { sensitivity: "base" });
}

export function compareNumbers(a: number | null | undefined, b: number | null | undefined): number {
  const na = a === null || a === undefined || Number.isNaN(a) ? -Infinity : a;
  const nb = b === null || b === undefined || Number.isNaN(b) ? -Infinity : b;
  return na - nb;
}
