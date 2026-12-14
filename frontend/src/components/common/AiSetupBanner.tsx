import { Link } from "react-router-dom";
import { AlertTriangle, Settings, Terminal } from "lucide-react";
import type { AIStatus } from "../../types";

export function AiSetupBanner({
  message,
  aiStatus,
}: {
  message?: string;
  aiStatus?: AIStatus | null;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 text-amber-100"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/15 text-amber-300">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              AI Provider Setup Required
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-amber-100/90">
              {message ||
                "No live LLM API key or local Ollama endpoint is configured in backend/.env. RefactorMate never generates fake AI results."}
            </p>
            {aiStatus?.setup_instructions && aiStatus.setup_instructions.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-xs text-amber-100/80">
                {aiStatus.setup_instructions.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2 font-mono">
                    <Terminal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <Link
          to="/settings"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-400/25"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
          Open AI Settings
        </Link>
      </div>
    </div>
  );
}
