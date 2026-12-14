import { AlertCircle, AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";

export function QualityBadge({ score, label }: { score: number; label?: string }) {
  const tone =
    score >= 85
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : score >= 65
        ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
        : score >= 45
          ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
          : "border-rose-500/30 bg-rose-500/10 text-rose-300";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}
    >
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label ? `${label}: ${score}/100` : `${score}/100`}</span>
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const norm = severity.toLowerCase();
  if (norm === "critical") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-rose-300">
        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
        Critical
      </span>
    );
  }
  if (norm === "high") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-orange-300">
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        High
      </span>
    );
  }
  if (norm === "medium") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-amber-300">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        Medium
      </span>
    );
  }
  if (norm === "low") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-sky-300">
        <Info className="h-3 w-3" aria-hidden="true" />
        Low
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-600/60 bg-slate-800/70 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-300">
      <Info className="h-3 w-3" aria-hidden="true" />
      {severity}
    </span>
  );
}
