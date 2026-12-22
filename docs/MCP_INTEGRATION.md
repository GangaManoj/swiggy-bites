# MCP Integration Status (`server/src/mcp/mcpAdapter.ts`)

## Current Environment Status
- **Status Reported:** `DEMO_MODE` (or `SQL_DATA_IMPORTED` after importing an external `.sql` file; `LIVE_MCP_UNAVAILABLE` if `SWIGGY_MCP_ENDPOINT` is configured without a verified runtime handshake).
- **Verified Swiggy MCP Tools Found:** None in this local environment (`list_plugin_accounts` returned no connected Swiggy plugin accounts and no Swiggy MCP server configuration exists in `~/.gemini/antigravity`).

## Adapter Design
`SwiggyIntegrationAdapter` provides a clean backend interface (`searchRestaurants`, `getRestaurantDetails`, `getMenu`, `searchDishes`, `getOffers`, `getDeliveryEstimate`) that currently executes parameterised SQLite queries against the unified local database and truthfully labels all data sources (`DEMO_MODE` / `SQL_DATA_IMPORTED`) rather than fabricating a live Swiggy MCP connection.
