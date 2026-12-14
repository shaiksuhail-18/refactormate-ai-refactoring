import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowRight, FileUp, Loader2, SearchCode } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { CodeEditorPanel } from "../components/editor/CodeEditorPanel";
import { AnalysisPanel } from "../components/editor/AnalysisPanel";
import { AiSetupBanner } from "../components/common/AiSetupBanner";
import { usePreferences } from "../context/PreferencesContext";
import { ApiError, api } from "../services/api";
import { SUPPORTED_LANGUAGES, getLanguageConfig } from "../utils/languages";
import type { AIStatus, CodeSessionDetail, SupportedLanguage } from "../types";

export function AnalyzerPage() {
  const { preferences } = usePreferences();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const defaultLang = preferences.preferred_language || "python";
  const [language, setLanguage] = useState<SupportedLanguage>(defaultLang);
  const [code, setCode] = useState<string>(getLanguageConfig(defaultLang).starterCode);
  const [title, setTitle] = useState("Code Quality Audit");
  const [focusGoals, setFocusGoals] = useState("");
  const [sessionResult, setSessionResult] = useState<CodeSessionDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiSetup, setAiSetup] = useState<{ message: string; aiStatus?: AIStatus | null } | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const uploaded = await api.uploadCodeFile(file);
      setCode(uploaded.code);
      setLanguage(uploaded.detected_language);
      setTitle(uploaded.filename);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Upload failed.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const runAnalysis = async () => {
    if (!code.trim()) {
      setErrorMsg("Paste or upload code to analyze.");
      return;
    }
    setErrorMsg(null);
    setAiSetup(null);
    setLoading(true);
    try {
      const result = await api.analyzeCode({
        code,
        language,
        title,
        focus_goals: focusGoals || undefined,
      });
      setSessionResult(result);
    } catch (err) {
      if (err instanceof ApiError && err.code === "AI_NOT_CONFIGURED") {
        setAiSetup({ message: err.message, aiStatus: err.aiStatus });
      } else {
        setErrorMsg(err instanceof ApiError ? err.message : "Analysis failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell
      title="AI Code Analyzer"
      subtitle="Deep inspection for bugs, complexity, smells, security risks, and performance"
      actions={
        sessionResult ? (
          <Link
            to={`/workspace/${sessionResult.id}`}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            Refactor This Session
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : undefined
      }
    >
      <div className="space-y-5">
        {aiSetup && <AiSetupBanner message={aiSetup.message} aiStatus={aiSetup.aiStatus} />}
        {errorMsg && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="glass-card rounded-2xl p-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label htmlFor="an-lang" className="block text-xs font-semibold text-slate-300">
                Language
              </label>
              <select
                id="an-lang"
                value={language}
                onChange={(e) => {
                  const next = e.target.value as SupportedLanguage;
                  setLanguage(next);
                  setCode(getLanguageConfig(next).starterCode);
                }}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="an-title" className="block text-xs font-semibold text-slate-300">
                Audit Title
              </label>
              <input
                id="an-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="an-goals" className="block text-xs font-semibold text-slate-300">
                Audit Focus (optional)
              </label>
              <input
                id="an-goals"
                type="text"
                value={focusGoals}
                onChange={(e) => setFocusGoals(e.target.value)}
                placeholder="e.g. security, SQL injection, readability"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".py,.java,.c,.h,.cpp,.cc,.cxx,.hpp,.js,.jsx,.mjs,.ts,.tsx,.sql,.txt"
                onChange={handleUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                <FileUp className="h-4 w-4 text-sky-400" aria-hidden="true" />
                Upload File
              </button>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={runAnalysis}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <SearchCode className="h-4 w-4" aria-hidden="true" />
              )}
              {loading ? "Running AI Audit..." : "Run AI Code Analysis"}
            </button>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <CodeEditorPanel value={code} language={language} onChange={setCode} height="340px" />
        </div>

        {sessionResult?.latest_analysis && (
          <AnalysisPanel analysis={sessionResult.latest_analysis} />
        )}
      </div>
    </AppShell>
  );
}
