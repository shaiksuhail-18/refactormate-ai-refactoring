import { BookOpen, Cpu, Database, Lock, Server, ShieldCheck } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";

export function DocsPage() {
  return (
    <AppShell
      title="About & Documentation"
      subtitle="Architecture, security controls, AI provider configuration, and REST API guide"
    >
      <div className="space-y-6">
        <section className="glass-card rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5 text-sky-400">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">Platform Documentation</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold text-white">About RefactorMate</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            RefactorMate is a direct-access AI-powered code quality analysis and refactoring platform. You can immediately paste source code or upload files without creating an account, run structured AI reviews across 7 programming languages, compare original vs. refactored code side by side, and retain local anonymous session history.
          </p>
        </section>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Cpu className="h-4 w-4 text-sky-400" aria-hidden="true" />
              AI Engine & Supported Providers
            </div>
            <p className="mt-2 text-sm text-slate-300">
              Configure any supported backend provider via <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-sky-300">backend/.env</code>:
            </p>
            <ul className="mt-3 space-y-1.5 font-mono text-xs text-slate-300">
              <li>• GEMINI_API_KEY (default: gemini-2.5-flash)</li>
              <li>• OPENAI_API_KEY (+ optional custom OPENAI_BASE_URL)</li>
              <li>• ANTHROPIC_API_KEY (default: claude-3-5-sonnet-latest)</li>
              <li>• OLLAMA_ENABLED=true (local models via localhost:11434)</li>
            </ul>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Security & Honest Verification
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
              <li>• Uploaded and pasted source code is never executed on the server.</li>
              <li>• File uploads enforce allowlisted extensions, UTF-8 text checks, and a 256 KB size limit.</li>
              <li>• Sliding-window rate limiting protects AI endpoints.</li>
              <li>• Python inputs/outputs are statically syntax-checked with AST without executing code.</li>
            </ul>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Database className="h-4 w-4 text-indigo-400" aria-hidden="true" />
              Anonymous Workspace Persistence
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              No personal details are collected or required. Browser drafts persist locally via{" "}
              <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-sky-300">localStorage</code>{" "}
              alongside an anonymous workspace ID, while SQLAlchemy stores projects, code sessions, analysis reports, refactoring diffs, and activity logs in SQLite or PostgreSQL.
            </p>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Server className="h-4 w-4 text-sky-400" aria-hidden="true" />
              REST API Overview
            </div>
            <ul className="mt-2 space-y-1 font-mono text-xs text-slate-300">
              <li>• GET / PATCH /api/preferences</li>
              <li>• POST /api/code/upload, /analyze, /refactor, /diff</li>
              <li>• GET / POST / DELETE /api/projects</li>
              <li>• GET / DELETE /api/history & /api/dashboard/summary</li>
            </ul>
          </div>
        </div>

        <section className="glass-card rounded-2xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Lock className="h-4 w-4 text-amber-400" aria-hidden="true" />
            Validation & Testing Responsibility
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            RefactorMate never claims AI-generated code is guaranteed bug-free or formally verified secure. Always inspect the side-by-side diff, review validation warnings, and run your own unit/integration tests before shipping changes to production.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
