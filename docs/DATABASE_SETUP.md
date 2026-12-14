# Database Setup Guide — RefactorMate

RefactorMate uses **SQLAlchemy 2.0 ORM** and supports **SQLite** for instant local setup as well as **PostgreSQL** for production deployments.

## Option A: Local Development with SQLite (Default)

No external database server is required. By default in `.env`:

```env
DATABASE_URL=sqlite:///./data/refactormate.db
```

On FastAPI startup (`app/main.py` lifespan -> `init_db()`), SQLAlchemy creates `backend/data/refactormate.db` and initializes all tables with foreign key enforcement enabled (`PRAGMA foreign_keys=ON`).

## Option B: PostgreSQL Setup

1. Install PostgreSQL and create a database + user:

```sql
CREATE DATABASE refactormate;
CREATE USER refactormate_user WITH ENCRYPTED PASSWORD 'choose-a-strong-password';
GRANT ALL PRIVILEGES ON DATABASE refactormate TO refactormate_user;
```

2. Update `DATABASE_URL` in `backend/.env`:

```env
DATABASE_URL=postgresql+psycopg://refactormate_user:choose-a-strong-password@localhost:5432/refactormate
```

3. Restart the FastAPI server (`psycopg[binary]` is already included in `backend/requirements.txt`). Tables are created automatically via `Base.metadata.create_all(bind=engine)`.

## Data Models

| Table | Purpose |
| :--- | :--- |
| `users` | User accounts, Argon2id password hashes, role/bio, theme and AI preferences |
| `revoked_tokens` | Server-side JWT blacklist populated on `/api/auth/logout` |
| `projects` | Logical project containers owned by a user |
| `code_sessions` | Submitted code snapshots, language, optional filename, and status |
| `analysis_results` | Quality/readability/complexity/maintainability scores, issues, smells, security, performance, AST metrics |
| `refactoring_results` | Refactored code, before/after scores, structured explanations, expected benefits, diff statistics |
| `activity_logs` | Timestamped audit events powering the dashboard recent activity feed |
