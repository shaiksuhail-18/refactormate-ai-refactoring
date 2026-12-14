# RefactorMate – System Architecture

## 1. Overview

RefactorMate is an AI-powered code quality analysis and refactoring platform designed to transform messy or unoptimized source code into clean, readable, and maintainable code while preserving intended program semantics.

The project evolved from an initial static HTML prototype (`docs/legacy-prototype.html` from commit `0a780f6`) into a direct-access full-stack architecture with a React/TypeScript/Monaco frontend and a Python FastAPI + SQLAlchemy backend. Users land directly on the Developer Dashboard and Workspace with no login or signup wall.

## 2. High-Level Architecture

```
+-----------------------------------------------------------------------+
|                        React + TypeScript SPA                         |
|  Vite • Tailwind CSS • Monaco Editor • Monaco DiffEditor • Lucide     |
|                                                                       |
|  Pages: Dashboard (/), Workspace, Analyzer, Compare, Projects,        |
|         History, Settings, Docs                                       |
|  Local persistence: Anonymous workspace ID + draft cache (localStorage)|
+-----------------------------------+-----------------------------------+
                                    | HTTPS / REST JSON (X-Client-Id)
                                    v
+-----------------------------------------------------------------------+
|                       FastAPI Backend (Python 3.13)                   |
|                                                                       |
|  Preferences       Code Router       Projects/History   Health/Dash   |
|  (/preferences)    (Analyze/Refactor) (CRUD + Search)   (Metrics/AI)  |
|                                                                       |
|  Security Layer: Pydantic validation, file validator, rate limiter    |
|  Diff Engine: Python difflib structured line-level comparison         |
|  Static Checks: Python AST syntax & structural pre-validation         |
+-------------------+-------------------------------+-------------------+
                    |                               |
                    v                               v
+-----------------------------------+  +--------------------------------+
|     SQLAlchemy ORM Database       |  |    Configurable AI Engine      |
|  SQLite (local) / PostgreSQL      |  |  Gemini / OpenAI / Anthropic / |
|                                   |  |  Local Ollama                  |
|  Models (keyed by client_id):     |  |  Returns strict structured JSON|
|  - app_preferences                |  |  or honest 503 setup guidance  |
|  - projects                       |  +--------------------------------+
|  - code_sessions                  |
|  - analysis_results               |
|  - refactoring_results            |
|  - activity_logs                  |
+-----------------------------------+
```

## 3. Security Design

- **Zero Secrets in Frontend**: All LLM API keys live strictly in backend environment variables (`backend/.env` or process env).
- **No Code Execution**: Uploaded or pasted source code is never executed (`eval`, `exec`, subprocess compilation) on the server; only safe text/AST parsing is performed.
- **Upload Hardening**: Enforces extension allowlist (`.py`, `.java`, `.c`, `.cpp`, `.cc`, `.h`, `.hpp`, `.js`, `.jsx`, `.mjs`, `.ts`, `.tsx`, `.sql`, `.txt`), UTF-8 text validation, null-byte rejection, and 256 KB size cap.
- **Zero Personal Information Collection**: No user accounts, passwords, emails, or personal details are requested or stored. Workspaces are scoped via an anonymous browser-generated `X-Client-Id` (or default `local-workspace`).
- **Rate Limiting**: Sliding-window rate limits per workspace/IP for AI analysis, refactoring, and upload routes.

## 4. Supported Languages

Python, Java, C, C++, JavaScript, TypeScript, and SQL.
