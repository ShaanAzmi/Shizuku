# Shizuku 🌸 — Consistency Optimization System

> Not a productivity app. A system that learns how much you can sustainably do — then gradually expands your capacity without burnout.

## Quick Start

### 1. Start the Database

```bash
docker compose up -d
```

Or use your existing PostgreSQL — update `backend/.env` with your `DATABASE_URL`.

### 2. Backend

```bash
cd backend
npm run db:push        # Push schema to database
npm run db:generate    # Generate Prisma client
npm run dev            # Start on http://localhost:3001
```

### 3. Frontend

```bash
cd frontend
npm run dev            # Start on http://localhost:5173
```

## Architecture

```
frontend/          ← Vite + React + TypeScript + Tailwind + Framer Motion
backend/           ← Node.js + Express + Prisma + PostgreSQL
  src/
    routes/        ← auth, goals, reports, sessions, stats, ai
    engine/        ← consistencyEngine.ts (pure math, no AI)
    middleware/    ← JWT auth, error handler
    lib/           ← Prisma singleton
docker-compose.yml ← PostgreSQL 16
```

## Consistency Engine

The brain of the system — pure mathematics, no LLM involved:

| Metric | Formula |
|--------|---------|
| Consistency Score | % days where actual ≥ 80% of planned (14-day window) |
| Sustainable Capacity | Rolling 7-day average of actual minutes |
| Adapted Target | score < 60% → reduce 20%, score > 80% → increase 10% |

## Tech Stack

- **Frontend**: React 19 + TypeScript + Tailwind CSS 3 + Framer Motion + Recharts
- **Backend**: Node.js + Express 5 + Prisma 7 + PostgreSQL 16
- **Auth**: JWT (bcryptjs)
- **AI**: Smart mock (reads real data) → Ollama integration in Phase 7

## Phases

- ✅ **Phase 1–6**: Full MVP (goals, daily review, focus sessions, consistency engine, stats, AI chat)
- 🔜 **Phase 7**: Ollama local LLM integration
- 🔜 **Phase 8**: 3D anime avatar (React Three Fiber + VRM)
- 🔜 **Phase 9**: Cosmetics, achievements, room customization
