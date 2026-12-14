import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ExternalLink,
  GitCompare,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { QualityBadge } from "../components/common/Badges";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { ApiError, api } from "../services/api";
import { SUPPORTED_LANGUAGES } from "../utils/languages";
import type { CodeSessionSummary } from "../types";

export function HistoryPage() {
  const [sessions, setSessions] = useState<CodeSessionSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CodeSessionSummary | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.listHistory({
        q: searchQuery.trim() || undefined,
        language: languageFilter || undefined,
        status: statusFilter || undefined,
      });
      setSessions(data);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Failed to load history.");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, languageFilter, statusFilter]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      await api.deleteSession(id);
      setSessions((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Failed to delete session.");
    }
  };

  return (
    <AppShell
      title="Refactoring History"
      subtitle="Search, reopen, compare, or delete saved analyses and refactorings"
      actions={
        <Link
          to="/workspace"
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
        >
          New Session
        </Link>
      }
    >
      <div className="space-y-5">
        {/* Semantic <search> filter bar */}
        <search className="glass-card rounded-2xl p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadHistory();
            }}
            className="grid gap-3 md:grid-cols-4"
          >
            <div className="md:col-span-2">
              <label htmlFor="hist-search" className="block text-xs font-semibold text-slate-300">
                Search Sessions or Code
              </label>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="hist-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, filename, or code snippet..."
                  className="min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="hist-lang" className="block text-xs font-semibold text-slate-300">
                Language
              </label>
              <select
                id="hist-lang"
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              >
                <option value="">All languages</option>
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hist-status" className="block text-xs font-semibold text-slate-300">
                Status
              </label>
              <select
                id="hist-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              >
                <option value="">All statuses</option>
                <option value="analyzed">Analyzed</option>
                <option value="refactored">Refactored</option>
              </select>
            </div>
          </form>
        </search>

        {errorMsg && (
          <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-sm text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
            Loading saved sessions...
          </div>
        ) : sessions.length === 0 ? (
          <div className="glass-card rounded-2xl p-10 text-center">
            <h2 className="text-base font-semibold text-white">No matching history sessions found</h2>
            <p className="mt-2 text-sm text-slate-400">
              Analyze or refactor code in the workspace to persist your session history here.
            </p>
            <Link
              to="/workspace"
              className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Go to Workspace
            </Link>
          </div>
        ) : (
          <div className="glass-card overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead className="border-b border-slate-800 bg-[#070b17]/90 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Session</th>
                  <th className="px-4 py-3.5">Language</th>
                  <th className="px-4 py-3.5">Quality</th>
                  <th className="px-4 py-3.5">Diff Summary</th>
                  <th className="px-4 py-3.5">Updated</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-white">{s.title}</div>
                      <div className="text-xs text-slate-400">
                        {s.project_name || "General"}
                        {s.original_filename ? ` • ${s.original_filename}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs uppercase text-sky-300">
                        {s.language}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      {s.quality_score_after != null ? (
                        <QualityBadge score={s.quality_score_after} label="After" />
                      ) : s.quality_score != null ? (
                        <QualityBadge score={s.quality_score} />
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs">
                      {s.status === "refactored" ? (
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-400">+{s.added_lines ?? 0}</span>
                          <span className="text-rose-400">-{s.removed_lines ?? 0}</span>
                          <span className="text-sky-400">~{s.modified_lines ?? 0}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400">Analysis only</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-400">
                      {new Date(s.updated_at).toLocaleString()}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/workspace/${s.id}`}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Open
                        </Link>
                        {s.status === "refactored" && (
                          <Link
                            to={`/compare/${s.id}`}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-slate-700"
                          >
                            <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
                            Compare
                          </Link>
                        )}
                        <button
                          type="button"
                          aria-label={`Delete ${s.title}`}
                          onClick={() => setDeleteTarget(s)}
                          className="inline-flex min-h-9 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          destructive
          title="Delete saved session?"
          description={`This permanently removes "${deleteTarget?.title || ""}" and its analysis/refactoring results from the database.`}
          confirmLabel="Delete Session"
          cancelLabel="Keep Session"
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </AppShell>
  );
}
