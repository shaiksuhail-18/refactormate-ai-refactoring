import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  FolderKanban,
  Gauge,
  GitCompare,
  Loader2,
  SearchCode,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { QualityBadge } from "../components/common/Badges";
import { ApiError, api } from "../services/api";
import type { DashboardSummary } from "../types";

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDashboard()
      .then(setSummary)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Failed to load dashboard.");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="RefactorMate Dashboard"
      subtitle="AI-powered code analysis, optimization, and refactoring workspace"
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            to="/analyzer"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            <SearchCode className="h-4 w-4 text-sky-400" aria-hidden="true" />
            Analyze Code
          </Link>
          <Link
            to="/workspace"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 hover:brightness-110"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Open Workspace
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center gap-3 py-16 text-sm text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
          Loading workspace metrics...
        </div>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      ) : summary ? (
        <div className="space-y-6">
          {/* Quick Start Hero Banner */}
          <section className="glass-card relative overflow-hidden rounded-2xl p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                  Instant Developer Studio
                </p>
                <h2 className="mt-1 text-2xl font-bold text-white">
                  Write Better Code. Automatically.
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
                  Paste source code or upload files across Python, Java, C, C++, JavaScript, TypeScript, and SQL to analyze quality, generate cleaner refactored code, and compare side-by-side diffs immediately.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/workspace"
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:brightness-110"
                >
                  Start Refactoring
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/compare"
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
                >
                  <GitCompare className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  Compare Code
                </Link>
              </div>
            </div>
          </section>

          {/* Metrics Grid */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={SearchCode}
              label="Total Analyses"
              value={String(summary.total_analyses)}
              sub="AI code quality audits"
            />
            <StatCard
              icon={Sparkles}
              label="Total Refactorings"
              value={String(summary.total_refactorings)}
              sub={`${summary.total_sessions} saved sessions`}
            />
            <StatCard
              icon={Gauge}
              label="Code Quality Overview"
              value={
                summary.average_quality_after != null
                  ? `${summary.average_quality_after}/100`
                  : summary.average_quality_score != null
                    ? `${summary.average_quality_score}/100`
                    : "—"
              }
              sub={
                summary.average_quality_score != null && summary.average_quality_after != null
                  ? `Avg before ${summary.average_quality_score} → after ${summary.average_quality_after}`
                  : "Run an analysis or refactoring to measure"
              }
            />
            <StatCard
              icon={FolderKanban}
              label="Projects"
              value={String(summary.total_projects)}
              sub="Local anonymous workspaces"
            />
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent Sessions */}
            <section className="glass-card rounded-2xl p-5 lg:col-span-2">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
                <h2 className="text-base font-semibold text-white">Recent Analysis & Refactoring History</h2>
                <Link to="/history" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                  View all →
                </Link>
              </div>

              {summary.recent_sessions.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  No saved analyses or refactorings yet.{" "}
                  <Link to="/workspace" className="font-semibold text-sky-400 hover:underline">
                    Open the Refactoring Workspace
                  </Link>{" "}
                  to paste code or upload a file.
                </div>
              ) : (
                <div className="mt-4 divide-y divide-slate-800/80">
                  {summary.recent_sessions.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/workspace/${s.id}`}
                            className="truncate text-sm font-semibold text-white hover:text-sky-300"
                          >
                            {s.title}
                          </Link>
                          <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] uppercase text-slate-300">
                            {s.language}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {s.project_name || "General Snippets"} • {new Date(s.updated_at).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {s.quality_score_after != null ? (
                          <QualityBadge score={s.quality_score_after} label="After" />
                        ) : s.quality_score != null ? (
                          <QualityBadge score={s.quality_score} />
                        ) : null}
                        {s.status === "refactored" && (
                          <Link
                            to={`/compare/${s.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
                          >
                            <GitCompare className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                            Diff
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Language Breakdown & Activity */}
            <div className="space-y-6">
              <section className="glass-card rounded-2xl p-5">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                  <TrendingUp className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-white">Languages Used</h2>
                </div>
                {Object.keys(summary.language_breakdown).length === 0 ? (
                  <p className="mt-4 text-xs text-slate-400">No sessions recorded yet.</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {Object.entries(summary.language_breakdown).map(([lang, count]) => {
                      const pct = Math.round((count / Math.max(1, summary.total_sessions)) * 100);
                      return (
                        <div key={lang}>
                          <div className="flex justify-between text-xs">
                            <span className="font-mono uppercase text-slate-200">{lang}</span>
                            <span className="text-slate-400">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-400"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="glass-card rounded-2xl p-5">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                  <Activity className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-white">Recent Activity</h2>
                </div>
                {summary.recent_activity.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-400">
                    Actions like file uploads, analyses, and refactorings will appear here.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {summary.recent_activity.slice(0, 6).map((act) => (
                      <li key={act.id} className="text-xs leading-relaxed">
                        <div className="text-slate-200">{act.description}</div>
                        <div className="text-[11px] text-slate-500">
                          {new Date(act.created_at).toLocaleString()}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>

          {/* Recent Projects */}
          <section className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
              <h2 className="text-base font-semibold text-white">Projects</h2>
              <Link to="/projects" className="text-xs font-semibold text-sky-400 hover:text-sky-300">
                Manage projects →
              </Link>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {summary.recent_projects.map((p) => (
                <div key={p.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase text-sky-400">
                      {p.primary_language}
                    </span>
                    <span className="text-xs text-slate-400">{p.session_count} sessions</span>
                  </div>
                  <h3 className="mt-2 truncate text-sm font-semibold text-white">{p.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                    {p.description || "No description provided."}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400">{label}</span>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-sky-400">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>
      <div className="mt-3 text-2xl font-bold text-white">{value}</div>
      <p className="mt-1 text-xs text-slate-400">{sub}</p>
    </div>
  );
}
