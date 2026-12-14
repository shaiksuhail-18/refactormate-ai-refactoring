import Editor from "@monaco-editor/react";
import { ensureMonacoSetup } from "./monacoSetup";
import { getLanguageConfig } from "../../utils/languages";
import type { SupportedLanguage } from "../../types";

ensureMonacoSetup();

interface CodeEditorPanelProps {
  value: string;
  language: SupportedLanguage;
  onChange?: (val: string) => void;
  readOnly?: boolean;
  height?: string;
  ariaLabel?: string;
}

export function CodeEditorPanel({
  value,
  language,
  onChange,
  readOnly = false,
  height = "420px",
  ariaLabel = "Source code editor",
}: CodeEditorPanelProps) {
  const cfg = getLanguageConfig(language);

  return (
    <div
      className="overflow-hidden rounded-xl border border-slate-800 bg-[#090e1c]"
      aria-label={ariaLabel}
    >
      <Editor
        height={height}
        language={cfg.monacoId}
        value={value}
        theme="refactormate-dark"
        onChange={(next) => {
          if (onChange && next !== undefined) {
            onChange(next);
          }
        }}
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          fontLigatures: true,
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 4,
          wordWrap: "on",
          padding: { top: 14, bottom: 14 },
          renderLineHighlight: "line",
          smoothScrolling: true,
        }}
      />
    </div>
  );
}
