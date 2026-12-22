# API Documentation (`server/src/routes/`)

All endpoints are served under `/api` on port `4000` (proxied from Vite `:5173` during development).

- `GET /api/health` — Service health check.
- `GET /api/bites` — Ranked Bites feed (`customerId`, `campusId`, `maxBudget`, `maxEta`, `dietary`, `proteinMode`, `lateNight`, `examNight`, `matchNight`, `sweetMode`, `trendingOnly`, `dineoutOnly`, `q`, `simulatedHour`, `occasion`, `competitionPreset`).
- `GET /api/bites/:biteId` — Fetch single Bite (supports shared deep links).
- `POST /api/intent/parse` — Deterministic rule-based intent parser preview.
- `GET /api/collections` — Dynamic campus collections from SQLite.
- `GET /api/restaurants` — Open restaurants in active campus zone (used by Traditional Mode A).
- `GET /api/restaurants/:id` — Full restaurant details, ETA estimate, student rewards, menu, and related Bites.
- `GET /api/groups` — Group Bites combos with per-person cost estimate.
- `GET /api/cart`, `POST /api/cart/add`, `PATCH /api/cart/:cartItemId`, `DELETE /api/cart` — Server-validated cart operations with customisation & single-restaurant conflict checks.
- `POST /api/checkout`, `GET /api/orders` — Simulated checkout (`DEMO-SB-*`) and demo order history.
- `GET /api/customers`, `GET/POST/DELETE /api/saved`, `POST /api/dismiss` — Profile directory, saved Bites, and feed dismissal/moderation.
- `POST /api/events`, `GET /api/analytics/summary`, `GET /api/analytics/historical`, `GET /api/analytics/export` — Interaction instrumentation, TTFC/TTFR comparison, and JSON/CSV export.
- `POST /api/demo/competition-preset`, `POST /api/demo/reset`, `POST /api/demo/simulation` — Competition demo controls.
- `GET /api/admin/status`, `GET /api/admin/schema`, `POST /api/admin/sql/stage`, `POST /api/admin/sql/confirm`, `GET /api/admin/media`, `POST /api/admin/media/upload`, `PATCH /api/admin/media/:biteId` — Data Control Centre endpoints.
