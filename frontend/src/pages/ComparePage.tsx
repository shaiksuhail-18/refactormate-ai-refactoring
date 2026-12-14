import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AlertCircle, Check, Copy, Download, GitCompare, Loader2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { DiffViewerPanel } from "../components/editor/DiffViewerPanel";
import { CodeEditorPanel } from "../components/editor/CodeEditorPanel";
import { AnalysisPanel } from "../components/editor/AnalysisPanel";
import { ApiError, api } from "../services/api";
import { SUPPORTED_LANGUAGES, downloadCodeFile } from "../utils/languages";
import type {
  CodeSessionDetail,
  CodeSessionSummary,
  DiffStats,
  SupportedLanguage,
} from "../types";

export function ComparePage() {
  const { sessionId } = useParams<{ sessionId?: string }>();
  const [sessions, setSessions] = useState<CodeSessionSummary[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>(sessionId || "");
  const [sessionDetail, setSessionDetail] = useState<CodeSessionDetail | null>(null);

  const [language, setLanguage] = useState<SupportedLanguage>("python");
  const [originalCode, setOriginalCode] = useState(
    "def f(a,b):\n    c = a + b\n    return c\n"
  );
  const [refactoredCode, setRefactoredCode] = useState(
    "def add_numbers(num1: float, num2: float) -> float:\n    return num1 + num2\n"
  );
  const [diffStats, setDiffStats] = useState<DiffStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    api
      .listHistory({ status: "refactored" })
      .then(setSessions)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedSessionId) {
      setSessionDetail(null);
      return;
    }
    const idNum = Number(selectedSessionId);
    if (!Number.isFinite(idNum)) return;

    setLoading(true);
    setErrorMsg(null);
    api
      .getSessionDetail(idNum)
      .then((detail) => {
        setSessionDetail(detail);
        setLanguage(detail.language);
        setOriginalCode(detail.original_code);
        if (detail.latest_refactoring) {
          setRefactoredCode(detail.latest_refactoring.refactored_code);
          setDiffStats(detail.latest_refactoring.diff_stats);
        }
      })
      .catch((err) => {
        setErrorMsg(err instanceof ApiError ? err.message : "Could not load session.");
      })
      .finally(() => setLoading(false));
  }, [selectedSessionId]);

  useEffect(() => {
    if (sessionDetail?.latest_refactoring) return;
    let active = true;
    api
      .computeDiff(originalCode, refactoredCode)
      .then((stats) => {
        if (active) setDiffStats(stats);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [originalCode, refactoredCode, sessionDetail]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(refactoredCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AppShell
      title="Code Comparison & Diff Viewer"
      subtitle="Side-by-side comparison showing added, removed, modified lines, and AI change explanations"
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy Refactored
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCodeFile(refactoredCode, sessionDetail?.title || "comparison", language)
            }
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download Refactored
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {errorMsg && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="glass-card rounded-2xl p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="cmp-session" className="block text-xs font-semibold text-slate-300">
                Load Saved Refactored Session
              </label>
              <select
                id="cmp-session"
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              >
                <option value="">Manual Side-by-Side Comparison</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.language.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cmp-lang" className="block text-xs font-semibold text-slate-300">
                Syntax Highlighting Language
              </label>
              <select
                id="cmp-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-sm text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
            Loading diff comparison...
          </div>
        ) : (
          <DiffViewerPanel
            originalCode={originalCode}
            refactoredCode={refactoredCode}
            language={language}
            diffStats={diffStats}
            height="440px"
          />
        )}

        {!selectedSessionId && (
          <details className="glass-card rounded-2xl p-4">
            <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-white">
              <GitCompare className="h-4 w-4 text-sky-400" aria-hidden="true" />
              Edit Original & Refactored Snippets Directly
            </summary>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-400">Original Input</p>
                <CodeEditorPanel
                  value={originalCode}
                  language={language}
                  onChange={(val) => {
                    setSessionDetail(null);
                    setOriginalCode(val);
                  }}
                  height="240px"
                />
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-400">Modified / Refactored Input</p>
                <CodeEditorPanel
                  value={refactoredCode}
                  language={language}
                  onChange={(val) => {
                    setSessionDetail(null);
                    setRefactoredCode(val);
                  }}
                  height="240px"
                />
              </div>
            </div>
          </details>
        )}

        {sessionDetail?.latest_refactoring && (
          <AnalysisPanel
            analysis={sessionDetail.latest_analysis}
            refactoring={sessionDetail.latest_refactoring}
          />
        )}
      </div>
    </AppShell>
  );
}
