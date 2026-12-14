# API Documentation — RefactorMate

Base URL (local development): `http://127.0.0.1:8000/api`  
Interactive Swagger UI: `http://127.0.0.1:8000/docs`

Protected routes require `Authorization: Bearer <access_token>`.

## Health & AI Configuration

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verifies API health and runs `SELECT 1` against the database |
| `GET` | `/api/ai/status` | Optional | Returns configured provider diagnostics (never exposes raw API keys) and setup steps |
| `POST` | `/api/ai/test` | Required | Tests live connectivity and response latency of the active AI provider |

## Authentication & Account

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Registers a user, hashes password with Argon2id, creates a starter project, returns JWT |
| `POST` | `/api/auth/login` | Public | Authenticates via email or username and returns JWT |
| `POST` | `/api/auth/logout` | Required | Revokes current JWT `jti` in `revoked_tokens` |
| `GET` | `/api/auth/me` | Required | Returns authenticated user profile and preferences |
| `POST` | `/api/auth/password` | Required | Verifies current password and updates password hash |
| `GET` | `/api/account` | Required | Retrieves user account profile and preferences |
| `PATCH` | `/api/account/profile` | Required | Updates `full_name`, `role_title`, and `bio` |
| `PATCH` | `/api/account/preferences` | Required | Updates `theme_preference`, `preferred_language`, `preferred_ai_provider`, `preferred_ai_model` |

## Projects & Dashboard

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard/summary` | Required | Aggregates user analyses, refactorings, average scores, language breakdown, recent sessions, and activity |
| `GET` | `/api/projects` | Required | Lists user projects |
| `POST` | `/api/projects` | Required | Creates a new project |
| `GET` | `/api/projects/{project_id}` | Required | Retrieves project details |
| `PATCH` | `/api/projects/{project_id}` | Required | Updates project metadata |
| `DELETE` | `/api/projects/{project_id}` | Required | Deletes a project and its sessions |

## Code Intelligence & History

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/code/upload` | Required | Validates uploaded source file (extension allowlist, UTF-8 check, no null bytes, max 256 KB) without executing code |
| `POST` | `/api/code/analyze` | Required | Runs AI code quality analysis + static checks; returns `503 AI_NOT_CONFIGURED` if no provider is configured |
| `POST` | `/api/code/refactor` | Required | Generates refactored code, explanations, validation warnings, and exact line diff stats |
| `POST` | `/api/code/diff` | Required | Computes structured added/removed/modified line counts and unified diff |
| `GET` | `/api/history` | Required | Searches and filters saved sessions (`q`, `language`, `project_id`, `status`) |
| `GET` | `/api/history/{session_id}` | Required | Returns full session with latest analysis and refactoring results |
| `DELETE` | `/api/history/{session_id}` | Required | Deletes a saved session |
