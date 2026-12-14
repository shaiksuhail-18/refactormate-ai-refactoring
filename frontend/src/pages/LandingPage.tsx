import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Code2,
  Cpu,
  FileUp,
  GitCompare,
  History,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { Navbar } from "../components/layout/Navbar";
import { Footer } from "../components/layout/Footer";
import { useAuth } from "../context/AuthContext";

const PREVIEW_SAMPLES = {
  python: {
    label: "Python",
    scoreBefore: 52,
    scoreAfter: 94,
    before: `def f(a, b):
    c = a + b
    return c

def total_active(items):
    t = 0
    for i in range(len(items)):
        if items[i]["active"] == True:
            t = t + items[i]["price"] * items[i]["qty"]
    return t`,
    after: `from typing import TypedDict


class LineItem(TypedDict):
    active: bool
    price: float
    qty: int


def add_numbers(num1: float, num2: float) -> float:
    """Return the sum of two numeric values."""
    return num1 + num2


def calculate_active_total(items: list[LineItem]) -> float:
    """Calculate total cost for all active line items."""
    return sum(
        item["price"] * item["qty"]
        for item in items
        if item.get("active")
    )`,
    highlights: [
      "Replaced cryptic identifiers (`f`, `a`, `b`, `t`) with domain-clear names and type hints",
      "Eliminated redundant temporary variable `c` and index-based `range(len(...))` iteration",
      "Replaced `== True` comparison with idiomatic Python truthiness and `sum()` generator",
    ],
  },
  typescript: {
    label: "TypeScript",
    scoreBefore: 56,
    scoreAfter: 92,
    before: `export function findOrder(orders: any[], id: any) {
  let found = null;
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].id == id) {
      found = orders[i];
    }
  }
  return found;
}`,
    after: `export interface Order {
  id: string;
  total: number;
  status: "pending" | "paid" | "cancelled";
}

export function findOrderById(
  orders: readonly Order[],
  orderId: string
): Order | undefined {
  return orders.find((order) => order.id === orderId);
}`,
    highlights: [
      "Replaced `any[]` with strict `readonly Order[]` interface and explicit return type",
      "Used strict equality (`===`) instead of loose `==` coercion",
      "Short-circuited search via `Array.prototype.find()` instead of scanning the entire array",
    ],
  },
  sql: {
    label: "SQL",
    scoreBefore: 48,
    scoreAfter: 91,
    before: `SELECT *
FROM orders o, users u
WHERE o.user_id = u.id
  AND YEAR(o.created_at) = 2025
  AND o.status != 'cancelled';`,
    after: `SELECT
    o.id AS order_id,
    o.created_at,
    o.total_amount,
    u.email,
    u.full_name
FROM orders AS o
INNER JOIN users AS u
    ON o.user_id = u.id
WHERE o.created_at >= '2025-01-01'
  AND o.created_at < '2026-01-01'
  AND o.status <> 'cancelled';`,
    highlights: [
      "Replaced implicit comma join with explicit `INNER JOIN ... ON` syntax",
      "Replaced `SELECT *` with explicit columns to reduce I/O and prevent schema breakage",
      "Made date filter index-friendly (sargable range) instead of wrapping column in `YEAR()`",
    ],
  },
} as const;

type PreviewKey = keyof typeof PREVIEW_SAMPLES;

const LANGUAGES = [
  { name: "Python", ext: ".py", tag: "PEP 8 & Type Hints" },
  { name: "Java", ext: ".java", tag: "Streams & Clean OOP" },
  { name: "C", ext: ".c", tag: "Memory & Bounds Safety" },
  { name: "C++", ext: ".cpp", tag: "RAII & Modern STL" },
  { name: "JavaScript", ext: ".js", tag: "ES2023+ & Async Cleanliness" },
  { name: "TypeScript", ext: ".ts", tag: "Strict Types & Generics" },
  { name: "SQL", ext: ".sql", tag: "Sargable Queries & Joins" },
];

const FAQS = [
  {
    q: "How does RefactorMate ensure AI analysis is honest and not fabricated?",
    a: "RefactorMate sends your code through a real configurable LLM backend (Gemini, OpenAI, Anthropic, or local Ollama) combined with deterministic static checks like Python AST syntax verification and line-by-line difflib comparison. If no API key or local model is configured, the platform shows an explicit setup banner instead of generating fake output.",
  },
  {
    q: "Is my source code executed on the server?",
    a: "Never. Uploaded and pasted files undergo strict extension allowlisting, UTF-8 text validation, null-byte rejection, and size limits (256 KB). RefactorMate only reads text and runs non-executing AST syntax parsing.",
  },
  {
    q: "Are my API keys exposed to the browser or committed to Git?",
    a: "No. All provider credentials reside exclusively in backend environment variables (backend/.env) and are never sent to the browser or committed to GitHub.",
  },
  {
    q: "Can I compare original and refactored code side by side?",
    a: "Yes. Every refactoring session computes exact added, removed, and modified line counts and renders a full Monaco side-by-side or inline diff viewer along with change explanations and one-click file download.",
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [previewLang, setPreviewLang] = useState<PreviewKey>("python");
  const [previewView, setPreviewView] = useState<"split" | "explanation">("split");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const sample = PREVIEW_SAMPLES[previewLang];

  return (
    <div className="min-h-screen bg-app text-slate-100">
      <Navbar />

      {/* Hero Section */}
      <section className="grid-backdrop relative overflow-hidden border-b border-slate-800/70">
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/35 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              AI-Powered Code Quality & Refactoring Platform
            </div>

            <h1 className="mt-6 bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl">
              Write Better Code. Automatically.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Transform messy code into clean, optimized and maintainable software with AI-powered code analysis and refactoring.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                to={isAuthenticated ? "/workspace" : "/register"}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-indigo-600/30 transition hover:brightness-110"
              >
                Get Started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to={isAuthenticated ? "/analyzer" : "/login"}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
              >
                <Terminal className="h-4 w-4 text-sky-400" aria-hidden="true" />
                {isAuthenticated ? "Launch AI Analyzer" : "Sign In to Workspace"}
              </Link>
            </div>
          </div>

          {/* Live Interactive Code Editor Preview */}
          <div className="mx-auto mt-14 max-w-6xl">
            <div className="glass-card overflow-hidden rounded-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#070b17] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-rose-500/80" />
                  <span className="h-3 w-3 rounded-full bg-amber-500/80" />
                  <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
                  <span className="ml-2 text-xs font-medium text-slate-400">
                    Interactive Product Preview
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div role="tablist" aria-label="Preview language" className="flex rounded-lg border border-slate-800 bg-slate-900/80 p-0.5">
                    {(Object.keys(PREVIEW_SAMPLES) as PreviewKey[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={previewLang === key}
                        onClick={() => setPreviewLang(key)}
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                          previewLang === key
                            ? "bg-indigo-600 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {PREVIEW_SAMPLES[key].label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setPreviewView((prev) => (prev === "split" ? "explanation" : "split"))
                    }
                    className="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
                  >
                    {previewView === "split" ? "View AI Notes" : "View Side-by-Side"}
                  </button>
                </div>
              </div>

              {previewView === "split" ? (
                <div className="grid divide-y divide-slate-800 md:grid-cols-2 md:divide-x md:divide-y-0">
                  <div className="bg-[#090e1c] p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                        Original Code
                      </span>
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                        Quality: {sample.scoreBefore}/100
                      </span>
                    </div>
                    <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-300 sm:text-[13px]">
                      <code>{sample.before}</code>
                    </pre>
                  </div>

                  <div className="bg-[#08111f] p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                        AI Refactored Output
                      </span>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                        Quality: {sample.scoreAfter}/100
                      </span>
                    </div>
                    <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-emerald-100 sm:text-[13px]">
                      <code>{sample.after}</code>
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="bg-[#090e1c] p-6">
                  <h3 className="text-sm font-semibold text-white">
                    Why RefactorMate Improved This {sample.label} Code
                  </h3>
                  <ul className="mt-4 space-y-2.5">
                    {sample.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-300">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#070b17] px-5 py-3 text-xs text-slate-400">
                <span>Sample preview — sign in to analyze and refactor your own code using a live LLM backend.</span>
                <Link
                  to={isAuthenticated ? "/workspace" : "/register"}
                  className="inline-flex items-center gap-1 font-semibold text-sky-400 hover:text-sky-300"
                >
                  Open Live Workspace
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Built for Real Engineering Workflows
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
            Go beyond generic chat snippets. RefactorMate combines Monaco editing, structured static review, diff metrics, and persistent project history.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Cpu,
              title: "Structured AI Code Analysis",
              desc: "Scores readability, complexity, maintainability, and overall quality while pinpointing bugs and unused variables.",
            },
            {
              icon: Sparkles,
              title: "Behavior-Preserving Refactoring",
              desc: "Transforms tangled functions into clean, idiomatic code with line-by-line rationale and honest validation caveats.",
            },
            {
              icon: GitCompare,
              title: "Side-by-Side Diff Viewer",
              desc: "Inspect added, removed, and modified lines in Monaco DiffEditor or unified line tables before copying or downloading.",
            },
            {
              icon: ShieldCheck,
              title: "Security & Smell Auditing",
              desc: "Flags unsafe APIs, injection risks, duplicated branches, and overly complex conditionals with remediation guidance.",
            },
            {
              icon: Zap,
              title: "Performance Optimization",
              desc: "Surfaces quadratic loops, non-sargable SQL predicates, and unnecessary allocations with actionable fixes.",
            },
            {
              icon: History,
              title: "Project & History Persistence",
              desc: "Every session is saved in SQLite or PostgreSQL so you can search past reviews, reopen diffs, and track quality gains.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="glass-card rounded-2xl p-6 transition hover:border-indigo-500/40">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-sky-400">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-800/80 bg-[#060913]/80">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-bold tracking-tight text-white sm:text-3xl">
            How RefactorMate Works
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: FileUp,
                title: "Paste or Upload Source Code",
                desc: "Drop in a file (.py, .ts, .java, .cpp, .sql) or type directly inside the syntax-highlighted Monaco workspace.",
              },
              {
                step: "02",
                icon: Layers,
                title: "Run AI Analysis & Refactoring",
                desc: "Our backend dispatches structured prompts to your configured LLM provider and validates Python syntax safely.",
              },
              {
                step: "03",
                icon: Code2,
                title: "Compare Diffs & Export",
                desc: "Inspect exact added/removed/modified lines, review every explanation, and copy or download the clean output.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="rounded-2xl border border-slate-800 bg-[#0a0f1f] p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-indigo-400">STEP {item.step}</span>
                    <Icon className="h-5 w-5 text-sky-400" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supported Languages + Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              7 Core Languages Supported Out of the Box
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
              Tailored analysis rules and idiomatic refactoring prompts across backend, systems, web, and database languages.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {LANGUAGES.map((lang) => (
                <div
                  key={lang.name}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-surface px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{lang.name}</div>
                    <div className="text-xs text-slate-400">{lang.tag}</div>
                  </div>
                  <span className="rounded-md bg-slate-800 px-2 py-1 font-mono text-xs text-sky-300">
                    {lang.ext}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-7">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
              <Lock className="h-4 w-4" aria-hidden="true" />
              Why Teams Choose RefactorMate
            </div>
            <h3 className="mt-3 text-xl font-bold text-white">
              Security-First Architecture & Practical Use Cases
            </h3>
            <ul className="mt-5 space-y-3.5 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span><strong>Pull Request Prep:</strong> Clean up hackathon prototypes or legacy modules before peer review.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span><strong>Learning & Mentorship:</strong> Understand *why* a loop, SQL query, or function signature changed.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span><strong>Zero Secret Leakage:</strong> Keys stay strictly on the FastAPI backend via environment variables.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span><strong>Multi-Provider Ready:</strong> Run with Google Gemini, OpenAI, Anthropic Claude, or local Ollama.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-slate-800/80 bg-[#060913]/60">
        <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="mt-10 space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="rounded-2xl border border-slate-800 bg-surface">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-white sm:text-base"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180 text-sky-400" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-800/70 px-5 py-4 text-sm leading-relaxed text-slate-300">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
