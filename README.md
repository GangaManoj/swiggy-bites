# Swiggy Bites — V3.0 (SQL-Powered Shoppable Food Reels)

**Craving to Cart in Seconds. Scroll to Decide.**

Swiggy Bites is a mobile-first, SQL-driven, Reels-style food discovery and immediate commerce prototype built for the **Swiggy Food for Thought Challenge 2.0**.

> **Competition & Prototype Notice:** Private competition material. All seed datasets, Student Rewards, checkout flows, and simulated order tracking are strictly local simulations. No real Swiggy credentials, payment gateways, or live orders are used.

---

## Architecture Overview

1. **Consumer Mobile Interface (`client/`)** — React + TypeScript + Vite + Tailwind CSS + Recharts.
   - **Bites (`/bites`)**: Full-bleed vertical scroll-snap Reels feed with HTML5 `<video>` playback (autoplay muted when active, pause on leave, mute toggle persisted, poster & Ken Burns image fallback when `.mp4` assets are absent), right-side action rail (Save, Share, Menu, Why?, More), bottom commerce overlay (clickable Restaurant, Dish, Price, ETA, Student Rewards, multi-product tray, dominant `ADD` CTA).
   - **Traditional Discovery (`/food`)**: Fair restaurant-first Mode A comparison using the exact same SQLite database, prices, constraints, and ETA estimates.
   - **Direct Restaurant Access (`/restaurant/:id`)**: Highlighted `FEATURED IN YOUR BITE` dish + full menu + `Back to Bites` restoring exact Bite index and active filters.
   - **Cart & Simulated Checkout (`/cart`, `/checkout`)**: Server-validated pricing, required customisation sheets, single-restaurant conflict confirmation, and `DEMO-SB-*` simulated order tracking.
   - **Dineout Bites (`/dineout`) & Group Bites (`/groups`)**: Secondary ambience discovery and Match Night per-person split combos.

2. **Campus Taste Graph (`server/src/recommendation/tasteGraph.ts`)**
   - Enforces hard constraints (availability, delivery zone, dietary restrictions, item-price budget, ETA, dismissed items) *before* ranking.
   - 7-signal **Bite Score** (`Taste 25%`, `Budget 20%`, `ETA 15%`, `Context 15%`, `Campus Momentum 10%`, `Quality 10%`, `Exploration 5%`) with **automatic weight renormalisation** when signals are missing (e.g., cold-start users).
   - Diversity re-ranking to prevent consecutive identical restaurants or cuisines.
   - Deterministic rule-based intent parser (`server/src/recommendation/intentParser.ts`).

3. **SQL Data Engine & Control Centre (`/admin/data`)**
   - Isolated SQLite staging importer (`server/src/import/sqlImporter.ts`) supporting SQLite, PostgreSQL, and MySQL dialect normalisation, untrusted SQL security checks, schema introspection, table/column mapping review, and atomic promotion.
   - Media Manager (`POST /api/admin/media/upload`) for uploading `.mp4`/`.webm` food videos and mapping them to dishes without code changes.

4. **Judge BI & Proof Dashboard (`/judge`)**
   - Real timestamped **TTFC** (Time to First Cart Add), **TTFR** (Time to First Restaurant), clicks/swipes/backtracks comparison, historical SQL analytics, synthetic research section (clearly labelled `n = 240`), and interactive Business Impact Simulator.

---

## Quick Start

```bash
# 1. Install dependencies (if not already installed)
npm install && npm --prefix server install && npm --prefix client install

# 2. Run automated tests (16 tests across 5 suites)
npm run test

# 3. Build backend & frontend production bundles
npm run build

# 4. Start development servers (API :4000 + Vite :5173)
npm run dev

# OR run unified production server on http://localhost:4000
PORT=4000 npm run start
```

Open `http://localhost:4000` (production) or `http://localhost:5173` (dev). On desktop viewports (`>=1280px`), the consumer mobile viewport (`412px`) appears alongside the **Judge Quick-Control & Telemetry Companion**.

---

## Documentation Index

- [Product Specification](docs/PRODUCT_SPECIFICATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [SQL Import Guide](docs/SQL_IMPORT_GUIDE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [MCP Integration Status](docs/MCP_INTEGRATION.md)
- [Judge Demo Script](docs/DEMO_SCRIPT.md)
- [Test Results & Known Limitations](docs/TEST_RESULTS.md)
