# RefactorMate — AI-Powered Code Refactoring Assistant

![Python](https://img.shields.io/badge/Python-3.13-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-REST%20API-009688)
![React](https://img.shields.io/badge/React-18%20%2B%20TypeScript-61dafb)
![Monaco Editor](https://img.shields.io/badge/Editor-Monaco%20Editor-1e293b)

**RefactorMate** is a full-stack AI-powered code quality analysis and refactoring platform. Developers can paste source code or upload files across **Python, Java, C, C++, JavaScript, TypeScript, and SQL**, run structured AI quality audits, generate cleaner and optimized refactored code with detailed explanations, compare changes in a side-by-side Monaco diff viewer, and persist sessions across projects and history.

---

## Key Features

- **Modern Developer SaaS UI**: Dark navy/obsidian interface with theme variants (`Midnight`, `Obsidian`, `Deep Navy`), responsive navigation, and accessible controls.
- **Monaco Code Refactoring Workspace**: Full Monaco Editor with language-aware syntax highlighting, file upload validation, Analyze Code, Refactor Code, Copy, Download, and Reset actions.
- **Structured AI Code Analysis**: Evaluates readability, complexity, maintainability, detected bugs, code smells, naming conventions, unused variables, performance bottlenecks, security observations, and Python AST syntax checks.
- **Side-by-Side Code Comparison**: Monaco `DiffEditor` (side-by-side and inline views) plus deterministic `difflib` line statistics (added, removed, modified lines) and expandable line-level breakdown.
- **Configurable Multi-Provider AI Engine**: Supports **Google Gemini**, **OpenAI / OpenAI-compatible APIs**, **Anthropic Claude**, and **local Ollama** via secure backend environment variables (`backend/.env`). Returns explicit setup guidance (`503 AI_NOT_CONFIGURED`) instead of faking results when unconfigured.
- **Authentication & Security**: User registration and login, Argon2id password hashing, HS256 JWT tokens with server-side logout revocation, sliding-window rate limiting, and non-executing file upload validation (extension allowlist, UTF-8 check, null-byte rejection, 256 KB size cap).
- **Dashboard, Projects & History**: Real SQLAlchemy database persistence for projects, code sessions, analysis/refactoring reports, search/filter history, and recent activity logs.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS v4, `@monaco-editor/react` + `monaco-editor`, React Router, Lucide Icons |
| **Backend** | Python 3.13, FastAPI, Pydantic v2, Uvicorn, HTTPX, Argon2 (`argon2-cffi`), PyJWT |
| **Database** | SQLAlchemy 2.0 ORM — SQLite (local default) & PostgreSQL (`psycopg[binary]`) |
| **AI Providers** | Google Gemini, OpenAI / Compatible, Anthropic Claude, Local Ollama |
| **Testing** | Pytest + FastAPI TestClient + HTTPX MockTransport |

---

## Project Structure

```text
refactormate-ai-refactoring/
├── .env.example                 # Template environment variables
├── .gitignore                   # Excludes .env, node_modules, .venv, local DBs, logs
├── README.md                    # Project overview and quickstart
├── docs/
│   ├── ARCHITECTURE.md          # System architecture & security boundaries
│   ├── API.md                   # Complete REST endpoint reference
│   ├── DATABASE_SETUP.md        # SQLite & PostgreSQL setup + schema guide
│   ├── INSTALLATION.md          # Detailed local setup instructions
│   └── legacy-prototype.html    # Preserved initial hackathon HTML prototype
├── screenshots/                 # Application UI screenshots
├── backend/
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── .env.example
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, security headers, lifespan DB init
│   │   ├── config.py            # Environment-driven Pydantic settings
│   │   ├── database.py          # SQLAlchemy engine & session factory
│   │   ├── models.py            # ORM models (users, projects, sessions, results, logs)
│   │   ├── schemas.py           # Strict request/response validation schemas
│   │   ├── logging_config.py    # Structured application logging
│   │   ├── auth/                # Argon2id hashing, JWT creation/revocation, dependencies
│   │   ├── ai/                  # Prompts, multi-provider HTTP clients, orchestration
│   │   ├── routes/              # Auth, account, projects, code, history, dashboard, health
│   │   └── utils/               # Diff calculation, file validation, AST check, rate limiter
│   └── tests/                   # Automated pytest backend suite
└── frontend/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── index.html
    └── src/
        ├── App.tsx              # Router across all 12 pages
        ├── index.css            # Dark theme tokens & Tailwind v4 configuration
        ├── types/               # Shared TypeScript interfaces
        ├── services/            # Typed REST API client
        ├── context/             # AuthContext & theme management
        ├── utils/               # Supported language configs & file download helper
        ├── components/          # Navbar, Footer, AppShell, Monaco panels, Dialogs
        └── pages/               # Landing, Login, Register, Dashboard, Analyzer, Workspace,
                                 # Compare, History, Projects, Profile, Settings, Docs
```

---

## Quick Start

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item ..\.env.example .env
```

Edit `backend/.env` and configure `JWT_SECRET_KEY` plus at least one AI provider key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `OLLAMA_ENABLED=true`).

Run the backend server:

```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open **`http://127.0.0.1:5173`** in your browser.

---

## AI Configuration

All API keys live strictly in **`backend/.env`** (never in frontend code or Git).  
You can inspect provider status and run a live connectivity test from **Settings -> Backend AI Provider Status**.

See [docs/API.md](docs/API.md), [docs/DATABASE_SETUP.md](docs/DATABASE_SETUP.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and [docs/INSTALLATION.md](docs/INSTALLATION.md) for full details.

---

## Running Automated Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

Frontend type-checking and production build:

```powershell
cd frontend
npm run build
```

---

## Screenshots

Place captured screenshots in the [`screenshots/`](screenshots/) directory (e.g., landing page, refactoring workspace, side-by-side diff viewer, dashboard, and settings diagnostics) and link them here when finalizing deployment documentation.

---

## Future Enhancements

- GitHub OAuth sign-in and direct Pull Request diff creation.
- Multi-file repository archive analysis and cross-file dependency refactoring.
- Optional sandboxed unit-test runner containers for automated behavioral verification.
- Team shared workspaces and organization-level coding standard presets.
