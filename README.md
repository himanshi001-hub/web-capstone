# 🌱 HabitHub – Habit Tracker with Streaks

Define daily or weekly habits, check them off, and watch your streaks and completion rates grow.

| Layer | Stack |
|---|---|
| **Frontend** | React 18, React Router, Context API, Fetch API, Vite (hand-written CSS, no UI kit) |
| **Backend** | Node.js, Express, Mongoose, dotenv, bcrypt, jsonwebtoken |
| **Database** | MongoDB – collections `users`, `habits`, `checkins` |

## Features

* **Auth** – register, login, short-lived access tokens (15 min) plus **rotating refresh tokens** (7 days). Refresh tokens are stored hashed; reuse of an old token revokes all sessions. The frontend refreshes silently and retries on `401`.
* **Habit CRUD** – name, description, icon, colour, **frequency** (`daily` / `weekly`) and **target** (times per week). Archive instead of delete if you want to keep history.
* **Daily check-in with duplicate prevention** – a **unique compound index** `{ habit, date }` guarantees one check-in per habit per day, even under race conditions (API answers `409`). Undo and 30-day backfill supported.
* **Current & longest streak** – pure functions in `backend/src/utils/streaks.js` (unit tested). Daily habits count consecutive days; weekly habits count consecutive weeks that hit the target. A streak stays alive until the end of the day.
* **Weekly & monthly reports** – MongoDB aggregation (`$match` → `$facet` → `$group`) with per-day chart, per-habit completion and period navigation.
* **Admin view** – platform totals, active users, 14-day activity, leaderboard, user table with role changes and deletion (aggregations with `$lookup`).
* **Roles** – `user` and `admin`, enforced by middleware on the API and by route guards in the UI.

## Project structure

```
habithub/
├── backend/            Express API
│   ├── server.js
│   ├── src/
│   │   ├── models/       User, Habit, CheckIn
│   │   ├── controllers/  auth, habits, checkins, reports, admin
│   │   ├── middleware/   auth (JWT + roles), error handler
│   │   ├── services/     habitStats (streaks + progress)
│   │   ├── utils/        dates, streaks, tokens, http helpers
│   │   ├── routes/
│   │   └── seed.js       demo data
│   └── test/           streak unit tests (node:test)
├── database/           mongo-init.js (indexes + validators) and SCHEMA.md
├── frontend/           React app (Vite)
│   └── src/ api/ context/ components/ pages/ styles/
└── docker-compose.yml  local MongoDB
```

## Quick start

Requirements: **Node 18+** and **MongoDB** (Docker, a local install, or Atlas).

```bash
# 1. database (skip if you already have MongoDB / Atlas)
docker compose up -d
# 2. backend
cd backend
cp .env.example .env        # then set the two JWT secrets
npm install
npm run seed                # optional: demo users, habits and 90 days of history
npm run dev                 # → http://localhost:5000

# 3. frontend (new terminal)
cd frontend
npm install
npm run dev                 # → http://localhost:5173
```

Open **http://localhost:5173**. After seeding you can sign in with:

| Role | Email | Password |
|---|---|---|
| User | `demo@habithub.dev` | `Demo@1234` |
| Admin | `admin@habithub.dev` | `Admin@1234` |

To make your own account an admin, set `ADMIN_EMAIL` in `backend/.env` before registering, or change the role from the admin panel.

### Production
```bash
cd frontend && npm run build   # creates frontend/dist
cd ../backend && NODE_ENV=production npm start
```
The API automatically serves `frontend/dist`, so one process serves everything.

### Tests
```bash
cd backend && npm test
```

## API reference

All routes are prefixed with `/api`. Protected routes need `Authorization: Bearer <accessToken>`.
The client also sends `X-Client-Date: YYYY-MM-DD` (its local day) so "today" always matches what the user sees.

| Method | Route | Description |
|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` → tokens + user |
| POST | `/auth/login` | `{ email, password }` → tokens + user |
| POST | `/auth/refresh` | `{ refreshToken }` → **new** token pair (old one is invalidated) |
| POST | `/auth/logout` | `{ refreshToken }` |
| GET | `/auth/me` | current user |
| GET | `/habits` | list habits with streaks, last 7 days, 30-day rate (`?includeArchived=1`) |
| POST | `/habits` | create `{ name, description?, emoji?, color?, frequency?, target? }` |
| GET | `/habits/:id` | one habit + ~6 months of check-ins |
| PUT | `/habits/:id` | update (partial allowed, also `archived`) |
| DELETE | `/habits/:id` | delete habit and its check-ins |
| POST | `/habits/:id/checkins` | `{ date?, note? }` – `409` if already checked in |
| DELETE | `/habits/:id/checkins/:date` | undo a check-in |
| GET | `/reports/weekly?date=YYYY-MM-DD` | Mon–Sun week containing `date` (default: this week) |
| GET | `/reports/monthly?month=YYYY-MM` | calendar month (default: this month) |
| GET | `/admin/overview` | 🔒 admin – totals, activity, leaderboard |
| GET | `/admin/users` | 🔒 admin – all users with counts |
| PATCH | `/admin/users/:id/role` | 🔒 admin – `{ role }` |
| DELETE | `/admin/users/:id` | 🔒 admin – removes user, habits, check-ins |

## Design notes

* **Dates are `YYYY-MM-DD` strings**, not timestamps. A streak is about calendar days as the user lives them, so this avoids timezone / DST off-by-one bugs.
* **Tokens** – access token is short-lived JWT; refresh token is a separate JWT whose SHA-256 hash is stored per session (max 5 devices). Tokens live in `localStorage` for simplicity; for a hardened deployment move the refresh token to an `httpOnly` cookie.
* **Security basics** – bcrypt (cost 10), generic login error message, ownership checks on every habit query, JSON body limit, no stack traces in production. For a public deployment add rate limiting (e.g. `express-rate-limit`) and `helmet`.

Happy habit building! 🌿
