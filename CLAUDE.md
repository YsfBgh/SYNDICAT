# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

From the root directory:

```bash
# Install all dependencies (server + client)
npm run install:all

# Initialize the database schema and default admin account
npm run setup:db

# Run both frontend and backend concurrently
npm run dev

# Run backend only
npm run dev:backend

# Run frontend only
npm run dev:frontend
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Default admin: `admin@syndicat.com` / `admin123`

## Architecture

**SyndicPro** is a SaaS-style property syndicate (copropriété) management app with a monorepo structure:

```
/
├── server/   — Express.js REST API (CommonJS)
└── client/   — React + Vite SPA (ESM)
```

### Backend (`server/`)

- `index.js` — Express entry point; mounts all route modules under `/api/*`
- `db/pool.js` — Shared `pg` connection pool; configured via `server/.env`
- `db/setup.js` — Run once to create schema and seed the admin user
- `middleware/auth.js` — `authMiddleware` (JWT verification) and `roleMiddleware(...roles)` (role guard)
- `routes/` — One file per resource; all routes apply `authMiddleware`, mutating endpoints add `roleMiddleware`

### Frontend (`client/`)

- `src/services/api.js` — Central API client; all HTTP calls go through a single `request()` helper that attaches the JWT from `localStorage`
- `src/context/AuthContext.jsx` — Auth state (user + token) stored in `localStorage`; provides `useAuth()` hook
- `src/App.jsx` — Route definitions with a `PrivateRoute` component enforcing authentication and role-based access
- `src/pages/` — One page component per domain entity

Vite proxies all `/api` requests to `http://localhost:5000`, so `api.js` uses `/api` as the base URL without a hardcoded host.

### Roles & Access Control

Three roles: `ADMIN`, `SYNDIC`, `COPROPRIETAIRE`.

- **ADMIN**: Full access including multi-syndicat management
- **SYNDIC**: Scoped to their own `id_syndicat`
- **COPROPRIETAIRE**: Read-only access to lots/appels/paiements linked to their assigned lots

Role filtering is enforced in both the frontend (`PrivateRoute roles` prop) and each backend route (`req.user.role` / `req.user.id_syndicat`).

### Key Business Logic

- **Appels de fonds** (`routes/appels.js`): Creating an appel auto-generates `appel_fonds_detail` rows per lot using either `EGALITAIRE` (equal split) or `QUOTE_PART` (proportional) distribution from the cotisation's `mode_repartition`. Runs in a DB transaction.
- **Paiements** (`routes/paiements.js`): Recording a payment triggers automatic status updates on the linked `appel_fonds_detail`.
- **Finance** (`routes/finance.js`): Manages `banque` and `caisse` accounts with automatic `mouvement` entries.

### Database

PostgreSQL. Full schema is in `SYNDICAT_POSTGRES_SCHEMA.sql`, documented in `DATABASE_DOCUMENTATION.md`. DB credentials and `JWT_SECRET` live in `server/.env`.
