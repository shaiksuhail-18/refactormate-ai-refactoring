import { useId, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Gauge,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { QualityBadge, SeverityBadge } from "../common/Badges";
import type { AnalysisResult, RefactoringResult } from "../../types";

type TabId = "overview" | "issues" | "smells" | "performance" | "security" | "changes";

interface AnalysisPanelProps {
  analysis?: AnalysisResult | null;
  refactoring?: RefactoringResult | null;
}

export function AnalysisPanel({ analysis, refactoring }: AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>(refactoring ? "changes" : "overview");
  const tabPrefix = useId();

  if (!analysis && !refactoring) {
    return null;
  }

  const issues = refactoring?.detected_issues?.length
    ? refactoring.detected_issues
    : analysis?.detected_issues || [];
  const smells = refactoring?.code_smells?.length
    ? refactoring.code_smells
    : analysis?.code_smells || [];
  const performance = refactoring?.performance_recommendations?.length
    ? refactoring.performance_recommendations
    : analysis?.performance_recommendations || [];
  const security = refactoring?.security_observations?.length
    ? refactoring.security_observations
    : analysis?.security_observations || [];
  const warnings = Array.from(
    new Set([
      ...(analysis?.validation_warnings || []),
      ...(refactoring?.validation_warnings || []),
    ])
  );

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    ...(refactoring
      ? [{ id: "changes" as const, label: "Changes & Benefits", count: refactoring.explanation_of_changes.length }]
      : []),
    { id: "issues", label: "Issues", count: issues.length },
    { id: "smells", label: "Code Smells", count: smells.length },
    { id: "performance", label: "Performance", count: performance.length },
    { id: "security", label: "Security", count: security.length },
  ];

  const resolvedTab = tabs.some((t) => t.id === activeTab) ? activeTab : "overview";

  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-white">AI Code Intelligence Report</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Provider:{" "}
            <span className="font-mono text-slate-200">
              {refactoring?.ai_provider || analysis?.ai_provider} /{" "}
              {refactoring?.ai_model || analysis?.ai_model}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {analysis && <QualityBadge score={analysis.quality_score} label="Quality" />}
          {refactoring?.quality_score_before != null && refactoring?.quality_score_after != null && (
            <div className="flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-200">
              <span>{refactoring.quality_score_before}</span>
              <span aria-hidden="true">→</span>
              <span className="text-emerald-300">{refactoring.quality_score_after}/100</span>
            </div>
          )}
        </div>
      </div>

      {/* Scrollable single-row accessible tablist */}
      <div
        role="tablist"
        aria-label="Analysis sections"
        className="mt-3 flex gap-1 overflow-x-auto border-b border-slate-800"
      >
        {tabs.map((tab) => {
          const selected = resolvedTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${tabPrefix}-tab-${tab.id}`}
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`relative shrink-0 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
                selected
                  ? "border-sky-400 text-white"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="ml-1.5 rounded-full bg-slate-800 px-1.5 py-0.5 text-[11px] text-slate-300">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        aria-labelledby={`${tabPrefix}-tab-${resolvedTab}`}
        className="mt-5 space-y-4"
      >
        {resolvedTab === "overview" && (
          <div className="space-y-5">
            <p className="text-sm leading-relaxed text-slate-200">
              {refactoring?.overall_assessment || analysis?.summary}
            </p>

            {analysis && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <ScoreCard icon={Sparkles} label="Overall Quality" score={analysis.quality_score} />
                <ScoreCard icon={Layers} label="Readability" score={analysis.readability_score} />
                <ScoreCard icon={Cpu} label="Simplicity" score={analysis.complexity_score} />
                <ScoreCard icon={Gauge} label="Maintainability" score={analysis.maintainability_score} />
              </div>
            )}

            {warnings.length > 0 && (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  Validation Warnings & Verification Notes
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-amber-100/90">
                  {warnings.map((w, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {resolvedTab === "changes" && refactoring && (
          <div className="space-y-5">
            {refactoring.explanation_of_changes.length > 0 ? (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Key Refactoring Modifications
                </h3>
                {refactoring.explanation_of_changes.map((chg, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-white">{chg.title}</h4>
                      <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium uppercase text-indigo-300">
                        {chg.category}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{chg.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No change explanations recorded.</p>
            )}

            {refactoring.expected_benefits.length > 0 && (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Expected Engineering Benefits
                </div>
                <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {refactoring.expected_benefits.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-emerald-100">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {resolvedTab === "issues" && (
          <div className="space-y-3">
            {issues.length === 0 ? (
              <EmptyTabState text="No specific code defects or structural bugs flagged." />
            ) : (
              issues.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={item.severity} />
                      <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                    </div>
                    {item.line_hint && (
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                        {item.line_hint}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{item.description}</p>
                  {item.suggestion && (
                    <p className="mt-2 rounded-lg border border-sky-500/20 bg-sky-500/5 px-3 py-2 text-xs text-sky-200">
                      <strong className="font-semibold">Suggestion:</strong> {item.suggestion}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {resolvedTab === "smells" && (
          <div className="space-y-3">
            {smells.length === 0 ? (
              <EmptyTabState text="No notable code smells reported." />
            ) : (
              smells.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <div className="flex items-center gap-2">
                    <SeverityBadge severity={item.severity} />
                    <h3 className="text-sm font-semibold text-white">{item.smell}</h3>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{item.description}</p>
                  {item.suggestion && (
                    <p className="mt-2 rounded-lg border border-indigo-500/20 bg-indigo-500/5 px-3 py-2 text-xs text-indigo-200">
                      <strong className="font-semibold">Fix:</strong> {item.suggestion}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {resolvedTab === "performance" && (
          <div className="space-y-3">
            {performance.length === 0 ? (
              <EmptyTabState text="No major performance bottlenecks flagged for this snippet." />
            ) : (
              performance.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                    <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold uppercase text-sky-300">
                      {item.impact} impact
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{item.description}</p>
                  {item.recommendation && (
                    <p className="mt-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-200">
                      <strong className="font-semibold">Optimization:</strong> {item.recommendation}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {resolvedTab === "security" && (
          <div className="space-y-3">
            {security.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-300">
                <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <span>
                  No obvious security issues spotted in this snippet. Always run dedicated SAST/dependency scans for production code.
                </span>
              </div>
            ) : (
              security.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <div className="flex items-center gap-2">
                    <SeverityBadge severity={item.severity} />
                    <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{item.description}</p>
                  {item.remediation && (
                    <p className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
                      <strong className="font-semibold">Remediation:</strong> {item.remediation}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ScoreCard({
  icon: Icon,
  label,
  score,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  score: number;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        <Icon className="h-4 w-4 text-sky-400" aria-hidden="true" />
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-2xl font-bold text-white">{score}</span>
        <span className="text-xs text-slate-500">/100</span>
      </div>
    </div>
  );
}

function EmptyTabState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-400">
      {text}
    </div>
  );
}
