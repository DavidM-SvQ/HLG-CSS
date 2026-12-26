import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

export type ThemeMode = "light" | "dark";
export type MobileTableViewMode = "list" | "cards";

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  mobileTableView: MobileTableViewMode;
  setMobileTableView: (view: MobileTableViewMode) => void;
  toggleMobileTableView: () => void;
}

const THEME_STORAGE_KEY = "fantasy_hlg_theme";
const MOBILE_TABLE_VIEW_KEY = "fantasy_hlg_mobile_table_view";

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "dark") {
      return "dark";
    }
  } catch {
    // ignore storage access errors
  }
  return "light";
}

function getInitialMobileTableView(): MobileTableViewMode {
  if (typeof window === "undefined") return "list";
  try {
    const stored = window.localStorage.getItem(MOBILE_TABLE_VIEW_KEY);
    if (stored === "cards") {
      return "cards";
    }
  } catch {
    // ignore storage access errors
  }
  return "list";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [mobileTableView, setMobileTableViewState] = useState<MobileTableViewMode>(getInitialMobileTableView);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", theme === "dark" ? "#171a21" : "#ffffff");
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.mobileTableView = mobileTableView;
    try {
      window.localStorage.setItem(MOBILE_TABLE_VIEW_KEY, mobileTableView);
    } catch {
      // ignore storage errors
    }
  }, [mobileTableView]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const setMobileTableView = useCallback((next: MobileTableViewMode) => {
    setMobileTableViewState(next);
  }, []);

  const toggleMobileTableView = useCallback(() => {
    setMobileTableViewState((prev) => (prev === "list" ? "cards" : "list"));
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === "dark",
        setTheme,
        toggleTheme,
        mobileTableView,
        setMobileTableView,
        toggleMobileTableView,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
