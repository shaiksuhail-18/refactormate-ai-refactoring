import * as monaco from "monaco-editor";
import { loader } from "@monaco-editor/react";
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import tsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";

let initialized = false;

export function ensureMonacoSetup(): void {
  if (initialized) return;
  initialized = true;

  self.MonacoEnvironment = {
    getWorker(_workerId: string, label: string) {
      if (label === "typescript" || label === "javascript") {
        return new tsWorker();
      }
      return new editorWorker();
    },
  };

  monaco.editor.defineTheme("refactormate-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "64748b", fontStyle: "italic" },
      { token: "keyword", foreground: "a78bfa" },
      { token: "string", foreground: "34d399" },
      { token: "number", foreground: "38bdf8" },
      { token: "type", foreground: "60a5fa" },
    ],
    colors: {
      "editor.background": "#090e1c",
      "editor.foreground": "#e2e8f0",
      "editorLineNumber.foreground": "#475569",
      "editorLineNumber.activeForeground": "#94a3b8",
      "editor.selectionBackground": "#4f46e544",
      "editor.lineHighlightBackground": "#1e293b44",
      "editorCursor.foreground": "#38bdf8",
      "diffEditor.insertedTextBackground": "#10b98126",
      "diffEditor.removedTextBackground": "#f43f5f26",
    },
  });

  loader.config({ monaco });
}
