# Installation Guide — RefactorMate

## Prerequisites

- **Python** 3.11+ (tested on Python 3.13.9)
- **Node.js** 20+ and npm (tested on Node v24.19.0 / npm 11.17.0)
- **Git**
- Optional: **PostgreSQL 15+** for production database storage (SQLite works out of the box for local development)
- Optional: **Ollama** if running local open-weights models instead of a cloud API key

## 1. Clone the Repository

```bash
git clone https://github.com/shaiksuhail-18/refactormate-ai-refactoring.git
cd refactormate-ai-refactoring
```

## 2. Backend Setup (FastAPI + SQLAlchemy)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create your local environment file from `.env.example`:

```powershell
Copy-Item ..\.env.example .env
```

Edit `backend/.env` and configure at least one AI provider credential:
- `GEMINI_API_KEY=...`
- or `OPENAI_API_KEY=...`
- or `ANTHROPIC_API_KEY=...`
- or `OLLAMA_ENABLED=true`

Start the FastAPI server:

```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Interactive OpenAPI docs will be available at `http://127.0.0.1:8000/docs`.

## 3. Frontend Setup (React + TypeScript + Vite + Monaco)

```powershell
cd ..\frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173` in your browser—it opens straight to the RefactorMate Dashboard with no login required. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.
