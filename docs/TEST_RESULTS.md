# Test Results & Known Limitations

## Automated Backend & API Verification (`vitest run`)
Executed after final code edits:
- **Test Suites:** 5 passed (`deliveryAndCart.test.ts`, `sqlImporter.test.ts`, `tasteGraph.test.ts`, `analytics.test.ts`, `e2eApi.test.ts`)
- **Total Tests:** 16 passed, 0 failed
- **Verified Behaviours:**
  - Hard constraints (budget `<= ₹150`, ETA `<= 25 min`, strict vegetarian) enforced before ranking.
  - Cold-start weight renormalisation sums effective weights to `1.0` without fabricating preferences.
  - Customer switching updates top-ranked Bites; Competition Preset yields deterministic top-3 sequence (`Veg Hakka Noodles`, `Chicken Tikka Roll`, `Steamed Momos`).
  - Deterministic rule-based intent parser extracts budget, ETA, spice, group size, and cuisine.
  - Dangerous SQL statements (`ATTACH DATABASE`, `load_extension`, `PRAGMA`, `DROP DATABASE`) rejected before execution; PostgreSQL/MySQL dialect detection & staging promotion surfaces new dishes in Bites feed immediately.
  - Historical median ETA calculation and `UNAVAILABLE` fallback behave accurately.
  - TTFC, TTFR, and interaction counting exclude passive `bite_impression` events.
  - HTTP E2E checks confirm `/api/health`, `/api/demo/competition-preset`, `/api/restaurants/:id`, `/api/cart/add` (including required customisation 400 and single-restaurant conflict 409), `/api/checkout` (`DEMO-SB-*`), `/api/saved`, and `/api/admin/status`.

## Production Build Verification (`npm run build`)
- `server`: `tsc` exited with code `0`.
- `client`: `tsc -b && vite build` exited with code `0` (`dist/index.html`, `dist/assets/index-C__vbJ70.css`, `dist/assets/index-CtaKjd4W.js`).

## Known Limitations
1. **Browser Visual Inspection Subagent Unavailable:** Launching the `browser` subagent failed with server capacity error (`UNAVAILABLE 503`) in this environment, so live visual browser screenshot inspection at `390×844`, `430×932`, and `1280×800` could not be completed by the browser subagent.
2. **Media Assets:** 4 core showcase dishes (`Chicken Biryani`, `Chicken Tikka Roll`, `Veg Hakka Noodles`, `Steamed Momos`) use generated photorealistic `.jpg` food photos; the remaining 13 dish asset templates use local `.svg` culinary posters due to image-generation quota exhaustion. No `.mp4` food video files are bundled in the default seed (honestly typed as `media_type: 'image'`), though full HTML5 `<video>` playback and `.mp4`/`.webm` admin upload are implemented.
3. **Swiggy MCP:** No live Swiggy MCP tools or OAuth credentials exist in this environment (`DEMO_MODE` reported truthfully).
