"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { Language } from "@/lib/i18n";

export type Theme = "light" | "dark";

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  streak: number;
  setStreak: (value: number) => void;
  mounted: boolean;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const STORAGE_KEYS = {
  lang: "mingalar-english-lang",
  theme: "mingalar-english-theme",
  streak: "mingalar-english-streak",
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");
  const [theme, setThemeState] = useState<Theme>("dark");
  const [streak, setStreakState] = useState<number>(5);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(STORAGE_KEYS.lang);
      if (savedLang === "en" || savedLang === "mm") {
        setLangState(savedLang);
      }

      const savedTheme = window.localStorage.getItem(STORAGE_KEYS.theme);
      if (savedTheme === "light" || savedTheme === "dark") {
        setThemeState(savedTheme);
        document.documentElement.classList.toggle("dark", savedTheme === "dark");
      } else {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        const initialTheme: Theme = prefersDark ? "dark" : "light";
        setThemeState(initialTheme);
        document.documentElement.classList.toggle("dark", initialTheme === "dark");
      }

      const savedStreak = window.localStorage.getItem(STORAGE_KEYS.streak);
      if (savedStreak !== null) {
        const parsed = Number.parseInt(savedStreak, 10);
        if (!Number.isNaN(parsed) && parsed >= 0) {
          setStreakState(parsed);
        }
      }
    } catch {
      // Ignore storage access errors in restricted browsing contexts
    }
    setMounted(true);
  }, []);

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.lang, next);
    } catch {
      // Ignore
    }
  };

  const toggleLang = () => setLang(lang === "en" ? "mm" : "en");

  const setTheme = (next: Theme) => {
    setThemeState(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch {
      // Ignore
    }
  };

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  const setStreak = (value: number) => {
    const safe = Math.max(0, Math.floor(value));
    setStreakState(safe);
    try {
      window.localStorage.setItem(STORAGE_KEYS.streak, String(safe));
    } catch {
      // Ignore
    }
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        theme,
        setTheme,
        toggleTheme,
        streak,
        setStreak,
        mounted,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
