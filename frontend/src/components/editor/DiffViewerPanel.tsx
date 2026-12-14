import { useState } from "react";
import { DiffEditor } from "@monaco-editor/react";
import { Columns2, FileDiff, Minus, Plus, RefreshCw } from "lucide-react";
import { ensureMonacoSetup } from "./monacoSetup";
import { getLanguageConfig } from "../../utils/languages";
import type { DiffStats, SupportedLanguage } from "../../types";

ensureMonacoSetup();

interface DiffViewerPanelProps {
  originalCode: string;
  refactoredCode: string;
  language: SupportedLanguage;
  diffStats?: DiffStats | null;
  height?: string;
}

export function DiffViewerPanel({
  originalCode,
  refactoredCode,
  language,
  diffStats,
  height = "460px",
}: DiffViewerPanelProps) {
  const [sideBySide, setSideBySide] = useState(true);
  const [showLineBreakdown, setShowLineBreakdown] = useState(false);
  const cfg = getLanguageConfig(language);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-surface/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          {diffStats ? (
            <>
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {diffStats.added_lines} added
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-300">
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                {diffStats.removed_lines} removed
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-sky-300">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {diffStats.modified_lines} modified
              </span>
              <span className="text-slate-400">
                {diffStats.total_original_lines} → {diffStats.total_refactored_lines} lines
              </span>
            </>
          ) : (
            <span className="text-slate-400">Live Monaco syntax-highlighted comparison</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSideBySide((prev) => !prev)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <Columns2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            {sideBySide ? "Side-by-Side" : "Inline Diff"}
          </button>
          {diffStats && diffStats.lines.length > 0 && (
            <button
              type="button"
              onClick={() => setShowLineBreakdown((prev) => !prev)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              <FileDiff className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              {showLineBreakdown ? "Hide Line Table" : "Line Breakdown"}
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#090e1c]">
        <DiffEditor
          height={height}
          language={cfg.monacoId}
          original={originalCode}
          modified={refactoredCode}
          theme="refactormate-dark"
          options={{
            readOnly: true,
            renderSideBySide: sideBySide,
            minimap: { enabled: false },
            fontSize: 13.5,
            fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            automaticLayout: true,
            scrollBeyondLastLine: false,
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>

      {showLineBreakdown && diffStats && (
        <div className="max-h-72 overflow-auto rounded-xl border border-slate-800 bg-[#090e1c] font-mono text-xs">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 bg-slate-900/95 text-slate-400">
              <tr>
                <th className="w-14 border-b border-slate-800 px-3 py-2">Old</th>
                <th className="w-14 border-b border-slate-800 px-3 py-2">New</th>
                <th className="border-b border-slate-800 px-3 py-2">Line Change</th>
              </tr>
            </thead>
            <tbody>
              {diffStats.lines.map((line, index) => {
                const rowStyle =
                  line.type === "added"
                    ? "bg-emerald-500/10 text-emerald-200"
                    : line.type === "removed"
                      ? "bg-rose-500/10 text-rose-200"
                      : "text-slate-300";
                const prefix = line.type === "added" ? "+" : line.type === "removed" ? "-" : " ";
                return (
                  <tr key={index} className={rowStyle}>
                    <td className="border-b border-slate-900/60 px-3 py-1 text-slate-500">
                      {line.old_line ?? ""}
                    </td>
                    <td className="border-b border-slate-900/60 px-3 py-1 text-slate-500">
                      {line.new_line ?? ""}
                    </td>
                    <td className="whitespace-pre border-b border-slate-900/60 px-3 py-1">
                      <span className="mr-2 select-none opacity-75">{prefix}</span>
                      {line.content}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
