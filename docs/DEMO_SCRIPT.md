# Judge Demo Script (Competition Preset Walkthrough)

1. **Start on Swiggy Home (`/`)**: Show Campus Hostel location, `INTRODUCING BITES` hero card, and bottom navigation (`HOME`, `FOOD`, `BITES`, `DINEOUT`, `ACCOUNT`).
2. **Traditional Discovery Baseline (`/food`)**: Click **Browse Restaurants** (or `FOOD` tab) to demonstrate restaurant-first browsing, open a restaurant menu, scan items, and add one dish (records Traditional Mode TTFC, TTFR, and interaction count).
3. **Activate Competition Preset**: Click **Start Competition Demo** (header button or Desktop Companion Panel). Resets state to **Arjun**, **Campus Hostel**, **11:24 PM**, **Budget ₹150**, **ETA ≤ 25 min**, **Student Rewards enabled**.
4. **Immersive Bites Feed (`/bites`)**:
   - Bite 1: **Veg Hakka Noodles** (₹119 · 22 min).
   - Swipe up (or press `ArrowDown`) → Bite 2: **Chicken Tikka Roll** (₹139 · 18 min · Roll House).
   - Tap **Why?** to show the 7-signal Campus Taste Graph score breakdown.
5. **Shortcut A — Direct Restaurant Access**: Tap **Roll House** on Bite 2 → opens Roll House directly with `FEATURED IN YOUR BITE` highlighted. Tap **Back to Bites** → restores Bite 2 (`Chicken Tikka Roll`) and active filters.
6. **Shortcut B — Direct ADD & Simulated Checkout**: Tap **+ ADD ₹139** right on the Bite card → tap **View Cart** → **Proceed to Simulated Checkout** → **Place Demo Order** → `"Your Bite is on its way!"` (`DEMO-SB-...`).
7. **Judge Dashboard (`/judge`)**: Inspect real measured TTFC, TTFR, interaction reduction %, historical SQL analytics, synthetic survey model (`n=240`), and Business Impact Simulator.
8. **Data Control Centre (`/admin/data`)**: Switch customer profiles (e.g., Arjun → Profile B Vegetarian → Cold Start), inspect Data Availability Matrix, and test uploading `data/imports/sample_campus_import.sql`.
