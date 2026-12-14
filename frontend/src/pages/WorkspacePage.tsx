import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  Check,
  Columns2,
  Copy,
  Download,
  FileUp,
  GitCompare,
  Loader2,
  RotateCcw,
  SearchCode,
  Sparkles,
} from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { CodeEditorPanel } from "../components/editor/CodeEditorPanel";
import { DiffViewerPanel } from "../components/editor/DiffViewerPanel";
import { AnalysisPanel } from "../components/editor/AnalysisPanel";
import { AiSetupBanner } from "../components/common/AiSetupBanner";
import { usePreferences } from "../context/PreferencesContext";
import { ApiError, api } from "../services/api";
import {
  SUPPORTED_LANGUAGES,
  downloadCodeFile,
  getLanguageConfig,
} from "../utils/languages";
import type {
  AIStatus,
  CodeSessionDetail,
  Project,
  SupportedLanguage,
} from "../types";

const DRAFT_STORAGE_KEY = "refactormate_workspace_draft";

export function WorkspacePage() {
  const { sessionId } = useParams<{ sessionId?: string }>();
  const navigate = useNavigate();
  const { preferences } = usePreferences();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const defaultLang = preferences.preferred_language || "python";

  const [language, setLanguage] = useState<SupportedLanguage>(() => {
    if (sessionId) return defaultLang;
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { language?: SupportedLanguage };
        if (parsed.language) return parsed.language;
      }
    } catch {
      // ignore
    }
    return defaultLang;
  });

  const [originalCode, setOriginalCode] = useState<string>(() => {
    if (!sessionId) {
      try {
        const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as { code?: string };
          if (typeof parsed.code === "string" && parsed.code.length > 0) return parsed.code;
        }
      } catch {
        // ignore
      }
    }
    return getLanguageConfig(defaultLang).starterCode;
  });

  const [refactoredCode, setRefactoredCode] = useState<string>("");
  const [sessionTitle, setSessionTitle] = useState<string>("Code Refactoring Session");
  const [filename, setFilename] = useState<string | undefined>(undefined);
  const [focusGoals, setFocusGoals] = useState<string>("");
  const [projectId, setProjectId] = useState<number | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);

  const [activeSession, setActiveSession] = useState<CodeSessionDetail | null>(null);
  const [viewMode, setViewMode] = useState<"editors" | "diff">("editors");
  const [analyzing, setAnalyzing] = useState(false);
  const [refactoring, setRefactoring] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiSetupPrompt, setAiSetupPrompt] = useState<{
    message: string;
    aiStatus?: AIStatus | null;
  } | null>(null);

  useEffect(() => {
    if (!sessionId) {
      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({ language, code: originalCode })
        );
      } catch {
        // ignore storage quota errors
      }
    }
  }, [language, originalCode, sessionId]);

  useEffect(() => {
    api
      .listProjects()
      .then((list) => {
        setProjects(list);
        if (list.length > 0 && projectId === null) {
          setProjectId(list[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    const idNum = Number(sessionId);
    if (!Number.isFinite(idNum)) return;

    api
      .getSessionDetail(idNum)
      .then((detail) => {
        setActiveSession(detail);
        setLanguage(detail.language);
        setOriginalCode(detail.original_code);
        setSessionTitle(detail.title);
        setFilename(detail.original_filename || undefined);
        setProjectId(detail.project_id ?? null);
        if (detail.latest_refactoring) {
          setRefactoredCode(detail.latest_refactoring.refactored_code);
        } else {
          setRefactoredCode("");
        }
      })
      .catch((err) => {
        setErrorMsg(err instanceof ApiError ? err.message : "Could not load saved session.");
      });
  }, [sessionId]);

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    const prevStarter = getLanguageConfig(language).starterCode.trim();
    setLanguage(nextLang);
    if (!originalCode.trim() || originalCode.trim() === prevStarter) {
      setOriginalCode(getLanguageConfig(nextLang).starterCode);
      setRefactoredCode("");
      setActiveSession(null);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const uploaded = await api.uploadCodeFile(file);
      setOriginalCode(uploaded.code);
      setLanguage(uploaded.detected_language);
      setFilename(uploaded.filename);
      setSessionTitle(uploaded.filename);
      setRefactoredCode("");
      setActiveSession(null);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Failed to upload file.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAnalyze = async () => {
    if (!originalCode.trim()) {
      setErrorMsg("Enter or upload source code before analyzing.");
      return;
    }
    setErrorMsg(null);
    setAiSetupPrompt(null);
    setAnalyzing(true);
    try {
      const res = await api.analyzeCode({
        code: originalCode,
        language,
        title: sessionTitle,
        filename,
        project_id: projectId,
        session_id: activeSession?.id ?? null,
        focus_goals: focusGoals || undefined,
      });
      setActiveSession(res);
    } catch (err) {
      if (err instanceof ApiError && err.code === "AI_NOT_CONFIGURED") {
        setAiSetupPrompt({ message: err.message, aiStatus: err.aiStatus });
      } else {
        setErrorMsg(err instanceof ApiError ? err.message : "Analysis request failed.");
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRefactor = async () => {
    if (!originalCode.trim()) {
      setErrorMsg("Enter or upload source code before refactoring.");
      return;
    }
    setErrorMsg(null);
    setAiSetupPrompt(null);
    setRefactoring(true);
    try {
      const res = await api.refactorCode({
        code: originalCode,
        language,
        title: sessionTitle,
        filename,
        project_id: projectId,
        session_id: activeSession?.id ?? null,
        focus_goals: focusGoals || undefined,
      });
      setActiveSession(res);
      setRefactoredCode(res.latest_refactoring?.refactored_code || "");
    } catch (err) {
      if (err instanceof ApiError && err.code === "AI_NOT_CONFIGURED") {
        setAiSetupPrompt({ message: err.message, aiStatus: err.aiStatus });
      } else {
        setErrorMsg(err instanceof ApiError ? err.message : "Refactoring request failed.");
      }
    } finally {
      setRefactoring(false);
    }
  };

  const handleCopy = async () => {
    if (!refactoredCode) return;
    await navigator.clipboard.writeText(refactoredCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!refactoredCode) return;
    downloadCodeFile(refactoredCode, filename || sessionTitle, language);
  };

  const handleReset = () => {
    const starter = getLanguageConfig(language).starterCode;
    setOriginalCode(starter);
    setRefactoredCode("");
    setActiveSession(null);
    setFilename(undefined);
    setSessionTitle("Code Refactoring Session");
    setFocusGoals("");
    setErrorMsg(null);
    setAiSetupPrompt(null);
    setViewMode("editors");
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    if (sessionId) {
      navigate("/workspace", { replace: true });
    }
  };

  const busy = analyzing || refactoring || uploading;

  return (
    <AppShell
      title="AI Code Refactoring Workspace"
      subtitle="Analyze quality, refactor with AI, inspect diffs, and export clean code"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === "editors" ? "diff" : "editors"))}
            disabled={!refactoredCode}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {viewMode === "editors" ? (
              <>
                <GitCompare className="h-4 w-4 text-sky-400" aria-hidden="true" />
                Side-by-Side Diff
              </>
            ) : (
              <>
                <Columns2 className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                Split Editors
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={busy}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Editor
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {aiSetupPrompt && (
          <AiSetupBanner message={aiSetupPrompt.message} aiStatus={aiSetupPrompt.aiStatus} />
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Controls Bar */}
        <div className="glass-card rounded-2xl p-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label htmlFor="ws-language" className="block text-xs font-semibold text-slate-300">
                Programming Language
              </label>
              <select
                id="ws-language"
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label} ({lang.extension})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ws-project" className="block text-xs font-semibold text-slate-300">
                Project
              </label>
              <select
                id="ws-project"
                value={projectId ?? ""}
                onChange={(e) => setProjectId(e.target.value ? Number(e.target.value) : null)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                <option value="">No specific project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ws-title" className="block text-xs font-semibold text-slate-300">
                Session Title
              </label>
              <input
                id="ws-title"
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="e.g. Order total cleanup"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ws-goals" className="block text-xs font-semibold text-slate-300">
                Focus Goals (optional)
              </label>
              <input
                id="ws-goals"
                type="text"
                value={focusGoals}
                onChange={(e) => setFocusGoals(e.target.value)}
                placeholder="e.g. add types, optimize loops"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".py,.java,.c,.h,.cpp,.cc,.cxx,.hpp,.js,.jsx,.mjs,.ts,.tsx,.sql,.txt"
                onChange={handleFileUpload}
                className="hidden"
                id="ws-file-upload"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
                ) : (
                  <FileUp className="h-4 w-4 text-sky-400" aria-hidden="true" />
                )}
                Upload Code File
              </button>
              {filename && (
                <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-300">
                  {filename}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleAnalyze}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-100 transition hover:bg-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {analyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <SearchCode className="h-4 w-4 text-indigo-300" aria-hidden="true" />
                )}
                {analyzing ? "Analyzing..." : "Analyze Code"}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleRefactor}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {refactoring ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                {refactoring ? "Refactoring..." : "Refactor Code"}
              </button>
            </div>
          </div>
        </div>

        {/* Editor Area */}
        {viewMode === "diff" && refactoredCode ? (
          <DiffViewerPanel
            originalCode={originalCode}
            refactoredCode={refactoredCode}
            language={language}
            diffStats={activeSession?.latest_refactoring?.diff_stats}
          />
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">
            <section className="glass-card rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">Original Code</h2>
                  <p className="text-xs text-slate-400">
                    {originalCode.split(/\r?\n/).length} lines • {originalCode.length} chars
                  </p>
                </div>
                <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-300">
                  {getLanguageConfig(language).label}
                </span>
              </div>
              <CodeEditorPanel
                value={originalCode}
                language={language}
                onChange={setOriginalCode}
                ariaLabel="Original source code editor"
              />
            </section>

            <section className="glass-card rounded-2xl p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-white">Refactored Code</h2>
                  <p className="text-xs text-slate-400">
                    {refactoredCode
                      ? `${refactoredCode.split(/\r?\n/).length} lines • Ready to review & export`
                      : "Click Refactor Code to generate AI improvements"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!refactoredCode}
                    onClick={handleCopy}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={!refactoredCode}
                    onClick={handleDownload}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Download className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                    Download
                  </button>
                </div>
              </div>

              <CodeEditorPanel
                value={
                  refactoredCode ||
                  `// AI-refactored ${getLanguageConfig(language).label} code will appear here once generated.`
                }
                language={language}
                readOnly={!refactoredCode}
                onChange={(val) => {
                  if (refactoredCode) setRefactoredCode(val);
                }}
                ariaLabel="Refactored source code editor"
              />
            </section>
          </div>
        )}

        {(activeSession?.latest_analysis || activeSession?.latest_refactoring) && (
          <AnalysisPanel
            analysis={activeSession.latest_analysis}
            refactoring={activeSession.latest_refactoring}
          />
        )}
      </div>
    </AppShell>
  );
}
