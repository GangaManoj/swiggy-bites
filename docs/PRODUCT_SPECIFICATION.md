# Product Specification — Swiggy Bites V3.0

## Strategic Problem & Proposition
College students frequently open food delivery apps with **undirected hunger**—they know they are hungry, what their budget and time constraints are, and the social/campus context (e.g., 11:24 PM late-night studying), but do not know which restaurant or dish to pick.

Traditional restaurant-first discovery forces multi-step navigation (Open App → Search/Browse Restaurants → Open Menu → Scan Prices/ETAs → Backtrack → Add). **Swiggy Bites** introduces a **dish-first commerce surface** inspired by short-form vertical Reels:

- **Traditional Social Video**: Watch → Like → Share → Continue watching (optimises watch time).
- **Swiggy Bites**: Watch → Discover → Decide → Visit Restaurant or ADD → Order (optimises **decision compression** and satisfying food transactions).

## Implemented Capabilities
- **P0 Core**: Full-screen vertical scroll-snap Reels UI (`/bites`), HTML5 `<video>` playback + high-res food photo fallbacks, 1-tap `Direct Restaurant Access` with exact position restoration, instant `ADD` (plus mandatory customisation bottom sheet for complex items), persistent cart with single-restaurant conflict guard, simulated checkout (`DEMO-SB-*`), budget/ETA/dietary filters.
- **P1 Data & Intelligence**: Campus Taste Graph (hard constraints + 7-signal renormalised Bite Score + diversity + explainability), isolated SQL importer (`/admin/data`), Media Manager for `.mp4`/`.webm` uploads, measured TTFC/TTFR instrumentation, Judge BI Dashboard (`/judge`).
- **P2 Ecosystem**: Multi-product video tagging (`Products in this Bite`), deterministic rule-based intent search, Dineout Bites (`/dineout`), Group Bites (`/groups`), Campus Collections (`/api/collections`), truthful MCP status adapter.
