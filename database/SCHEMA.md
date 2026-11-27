# HabitHub database

MongoDB, three collections. Database name: `habithub`.

```
┌────────────┐ 1      n ┌────────────┐ 1      n ┌────────────┐
│    User    │──────────│   Habit    │──────────│  CheckIn   │
└────────────┘          └────────────┘          └────────────┘
       └─────────────────────────────────────────────▲
                    (CheckIn also stores `user` for fast reports)
```

## users
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `name` | String | max 60 chars |
| `email` | String | lower-cased, **unique index** |
| `password` | String | bcrypt hash, never returned by the API |
| `role` | `"user"` \| `"admin"` | default `user` |
| `refreshTokens` | [String] | SHA-256 hashes of active refresh tokens (max 5 sessions) |
| `createdAt`, `updatedAt` | Date | |

## habits
| Field | Type | Notes |
|---|---|---|
| `user` | ObjectId → users | owner |
| `name` | String | required, max 60 |
| `description` | String | max 200 |
| `emoji`, `color` | String | purely visual (`#rrggbb`) |
| `frequency` | `"daily"` \| `"weekly"` | |
| `target` | Number 1–7 | check-ins per week when `frequency = weekly`, otherwise 1 |
| `archived` | Boolean | hidden from the dashboard but history is kept |

Index: `{ user: 1, createdAt: -1 }`

## checkins
| Field | Type | Notes |
|---|---|---|
| `user` | ObjectId → users | denormalised for reports |
| `habit` | ObjectId → habits | |
| `date` | String `YYYY-MM-DD` | the user's **local** calendar day |
| `note` | String | optional, max 200 |

Indexes
* `{ habit: 1, date: 1 }` **unique** – duplicate prevention. Two clicks, two tabs or two devices can never create two check-ins for the same habit on the same day; the second insert fails with `E11000` and the API answers `409`.
* `{ user: 1, date: 1 }` – range scans for weekly/monthly reports and admin activity.

> Dates are stored as strings (not `Date`) on purpose: a streak is about *calendar days as the user lives them*, so we avoid timezone and daylight-saving off-by-one bugs altogether.

## Aggregations used
| Where | What it does |
|---|---|
| `GET /api/reports/weekly` and `/monthly` | `$match` the user's check-ins in the period, then one `$facet` that groups by habit **and** by day |
| `GET /api/admin/overview` | `$group` by day (with `$addToSet` for distinct active users), top users via `$group` + `$lookup`, habits by frequency |
| `GET /api/admin/users` | `$lookup` with sub-pipelines to count habits and check-ins per user |

## Getting a database
```bash
docker compose up -d        # Mongo 7 + indexes + validators (database/mongo-init.js)
cd backend && npm run seed  # optional demo data
```
Or point `MONGO_URI` at MongoDB Atlas / any local `mongod`.
