# API Documentation — RefactorMate

Base URL (local development): `http://127.0.0.1:8000/api`  
Interactive Swagger UI: `http://127.0.0.1:8000/docs`

All endpoints work directly with no login required. Clients may optionally pass an anonymous `X-Client-Id` header (3-64 alphanumeric/`_`/`-` characters) to isolate workspace projects, history, and preferences; otherwise the backend uses `local-workspace`.

## Health & AI Configuration

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verifies API health and runs `SELECT 1` against the database |
| `GET` | `/api/ai/status` | Returns configured provider diagnostics (never exposes raw API keys) and setup steps |
| `POST` | `/api/ai/test` | Tests live connectivity and response latency of the active AI provider |

## Application Preferences

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/preferences` | Retrieves anonymous theme, default language, and AI provider preferences |
| `PATCH` | `/api/preferences` | Updates `theme_preference`, `preferred_language`, `preferred_ai_provider`, `preferred_ai_model` |

## Projects & Dashboard

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/dashboard/summary` | Aggregates analyses, refactorings, average scores, language breakdown, recent sessions, and activity |
| `GET` | `/api/projects` | Lists workspace projects (auto-creates `General Snippets` starter project on first access) |
| `POST` | `/api/projects` | Creates a new project |
| `GET` | `/api/projects/{project_id}` | Retrieves project details |
| `PATCH` | `/api/projects/{project_id}` | Updates project metadata |
| `DELETE` | `/api/projects/{project_id}` | Deletes a project and its sessions |

## Code Intelligence & History

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/code/upload` | Validates uploaded source file (extension allowlist, UTF-8 check, no null bytes, max 256 KB) without executing code |
| `POST` | `/api/code/analyze` | Runs AI code quality analysis + static checks; returns `503 AI_NOT_CONFIGURED` if no provider is configured |
| `POST` | `/api/code/refactor` | Generates refactored code, explanations, validation warnings, and exact line diff stats |
| `POST` | `/api/code/diff` | Computes structured added/removed/modified line counts and unified diff |
| `GET` | `/api/history` | Searches and filters saved sessions (`q`, `language`, `project_id`, `status`) |
| `GET` | `/api/history/{session_id}` | Returns full session with latest analysis and refactoring results |
| `DELETE` | `/api/history/{session_id}` | Deletes a saved session |
