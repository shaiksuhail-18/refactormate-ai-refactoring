import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Loader2,
  Palette,
  RefreshCw,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { usePreferences } from "../context/PreferencesContext";
import { ApiError, api } from "../services/api";
import { SUPPORTED_LANGUAGES } from "../utils/languages";
import type {
  AIStatus,
  AITestResult,
  ProviderPreference,
  SupportedLanguage,
  ThemePreference,
} from "../types";

export function SettingsPage() {
  const { preferences, applyTheme, savePreferences } = usePreferences();
  const [theme, setTheme] = useState<ThemePreference>(preferences.theme_preference);
  const [defaultLang, setDefaultLang] = useState<SupportedLanguage>(
    preferences.preferred_language
  );
  const [aiProvider, setAiProvider] = useState<ProviderPreference>(
    preferences.preferred_ai_provider
  );
  const [aiModel, setAiModel] = useState<string>(preferences.preferred_ai_model || "");

  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<AITestResult | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setTheme(preferences.theme_preference);
    setDefaultLang(preferences.preferred_language);
    setAiProvider(preferences.preferred_ai_provider);
    setAiModel(preferences.preferred_ai_model || "");
  }, [preferences]);

  const loadAiStatus = async () => {
    try {
      setAiStatus(await api.getAiStatus());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadAiStatus();
  }, []);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await savePreferences({
        theme_preference: theme,
        preferred_language: defaultLang,
        preferred_ai_provider: aiProvider,
        preferred_ai_model: aiModel.trim(),
      });
      setFeedback({ type: "ok", text: "Application preferences saved." });
      await loadAiStatus();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof ApiError ? err.message : "Could not save preferences.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      setTestResult(await api.testAiConnection());
    } catch (err) {
      setTestResult({
        success: false,
        message: err instanceof ApiError ? err.message : "Connection test failed.",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <AppShell
      title="Application Settings"
      subtitle="Configure dark theme preferences, default language, and inspect backend AI providers"
    >
      <div className="space-y-6">
        <form onSubmit={handleSavePreferences} className="glass-card rounded-2xl p-6">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
            <Palette className="h-5 w-5 text-sky-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">Workspace & Theme Preferences</h2>
          </div>

          {feedback && (
            <div
              role="status"
              className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-xs ${
                feedback.type === "ok"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                  : "border-rose-500/35 bg-rose-500/10 text-rose-200"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <fieldset>
              <legend className="text-xs font-semibold text-slate-300">Dark Theme Variant</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "midnight", label: "Midnight" },
                    { id: "obsidian", label: "Obsidian" },
                    { id: "deep-navy", label: "Deep Navy" },
                  ] as const
                ).map((t) => (
                  <label
                    key={t.id}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      theme === t.id
                        ? "border-sky-400 bg-indigo-500/20 text-white"
                        : "border-slate-700 bg-[#070b17] text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    <input
                      type="radio"
                      name="theme"
                      value={t.id}
                      checked={theme === t.id}
                      onChange={() => {
                        setTheme(t.id);
                        applyTheme(t.id);
                      }}
                      className="sr-only"
                    />
                    {t.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="set-lang" className="block text-xs font-semibold text-slate-300">
                Default Editor Language
              </label>
              <select
                id="set-lang"
                value={defaultLang}
                onChange={(e) => setDefaultLang(e.target.value as SupportedLanguage)}
                className="mt-2 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="set-provider" className="block text-xs font-semibold text-slate-300">
                Preferred AI Provider
              </label>
              <select
                id="set-provider"
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as ProviderPreference)}
                className="mt-2 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              >
                <option value="auto">Auto (first configured backend key)</option>
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI / Compatible API</option>
                <option value="anthropic">Anthropic Claude</option>
                <option value="ollama">Local Ollama</option>
              </select>
            </div>

            <div>
              <label htmlFor="set-model" className="block text-xs font-semibold text-slate-300">
                Custom Model Name Override (optional)
              </label>
              <input
                id="set-model"
                type="text"
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                placeholder="Leave blank to use backend .env default"
                className="mt-2 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-5 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Save Preferences
            </button>
          </div>
        </form>

        {/* Backend AI Provider Diagnostics */}
        <section className="glass-card rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <Cpu className="h-5 w-5 text-indigo-400" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold text-white">Backend AI Provider Status</h2>
                <p className="text-xs text-slate-400">
                  API keys stay strictly in backend environment variables (`backend/.env`) and are never exposed in browser code.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={testing}
              onClick={handleTestConnection}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-100 hover:bg-indigo-500/25 disabled:opacity-50"
            >
              {testing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              )}
              Test AI Connection
            </button>
          </div>

          {testResult && (
            <div
              role="status"
              className={`mt-4 rounded-xl border p-3.5 text-xs ${
                testResult.success
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-200"
              }`}
            >
              <strong>{testResult.success ? "Connection OK:" : "Connection Check:"}</strong>{" "}
              {testResult.message}
            </div>
          )}

          {aiStatus && (
            <div className="mt-5 space-y-5">
              <div className="grid gap-3 md:grid-cols-2">
                {aiStatus.providers.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-4 ${
                      p.configured
                        ? "border-emerald-500/30 bg-emerald-500/5"
                        : "border-slate-800 bg-slate-900/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{p.label}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          p.configured
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {p.configured ? "Configured" : "Not Set"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">{p.detail}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-300">
                      <span>Model: {p.model}</span>
                      {p.masked_key && <span>Key: {p.masked_key}</span>}
                    </div>
                  </div>
                ))}
              </div>

              {!aiStatus.configured && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100">
                  <div className="flex items-center gap-2 font-semibold text-amber-300">
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    How to Enable Real AI Analysis & Refactoring
                  </div>
                  <ul className="mt-2.5 space-y-1.5 font-mono">
                    {aiStatus.setup_instructions.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Terminal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
