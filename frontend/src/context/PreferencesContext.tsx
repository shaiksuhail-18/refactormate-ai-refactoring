import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api";
import type {
  AppPreferences,
  ProviderPreference,
  SupportedLanguage,
  ThemePreference,
} from "../types";

const LOCAL_PREFS_KEY = "refactormate_prefs";

interface PreferencesState {
  theme_preference: ThemePreference;
  preferred_language: SupportedLanguage;
  preferred_ai_provider: ProviderPreference;
  preferred_ai_model?: string;
}

const DEFAULT_PREFS: PreferencesState = {
  theme_preference: "midnight",
  preferred_language: "python",
  preferred_ai_provider: "auto",
  preferred_ai_model: "",
};

interface PreferencesContextValue {
  preferences: PreferencesState;
  applyTheme: (theme: ThemePreference) => void;
  savePreferences: (next: Partial<PreferencesState>) => Promise<AppPreferences>;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(undefined);

function readCachedPrefs(): PreferencesState {
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<PreferencesState>(() => readCachedPrefs());

  const applyTheme = useCallback((theme: ThemePreference) => {
    document.documentElement.setAttribute("data-theme", theme);
  }, []);

  useEffect(() => {
    applyTheme(preferences.theme_preference);
  }, [applyTheme, preferences.theme_preference]);

  useEffect(() => {
    let active = true;
    api
      .getPreferences()
      .then((remote) => {
        if (!active) return;
        const merged: PreferencesState = {
          theme_preference: (remote.theme_preference as ThemePreference) || "midnight",
          preferred_language: (remote.preferred_language as SupportedLanguage) || "python",
          preferred_ai_provider: (remote.preferred_ai_provider as ProviderPreference) || "auto",
          preferred_ai_model: remote.preferred_ai_model || "",
        };
        setPreferences(merged);
        localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(merged));
        applyTheme(merged.theme_preference);
      })
      .catch(() => {
        // Keep local preferences if backend is momentarily unreachable
      });
    return () => {
      active = false;
    };
  }, [applyTheme]);

  const savePreferences = useCallback(
    async (next: Partial<PreferencesState>) => {
      const updated = await api.updatePreferences(next);
      const merged: PreferencesState = {
        theme_preference: (updated.theme_preference as ThemePreference) || "midnight",
        preferred_language: (updated.preferred_language as SupportedLanguage) || "python",
        preferred_ai_provider: (updated.preferred_ai_provider as ProviderPreference) || "auto",
        preferred_ai_model: updated.preferred_ai_model || "",
      };
      setPreferences(merged);
      localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(merged));
      applyTheme(merged.theme_preference);
      return updated;
    },
    [applyTheme]
  );

  return (
    <PreferencesContext.Provider value={{ preferences, applyTheme, savePreferences }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used inside PreferencesProvider");
  }
  return ctx;
}
