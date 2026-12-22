import Database from 'better-sqlite3';
import { isServerlessRuntime } from '../utils/paths.js';

export type McpStatusState =
  | 'NOT_CONFIGURED'
  | 'SQL_DATA_IMPORTED'
  | 'LIVE_MCP_CONNECTED'
  | 'LIVE_MCP_UNAVAILABLE'
  | 'DEMO_MODE';

export interface McpAdapterCapabilities {
  searchRestaurants: boolean;
  getRestaurantDetails: boolean;
  getMenu: boolean;
  searchDishes: boolean;
  getOffers: boolean;
  getDeliveryEstimate: boolean;
}

export interface McpStatusReport {
  status: McpStatusState;
  endpointConfigured: boolean;
  truthfulNote: string;
  capabilities: McpAdapterCapabilities;
  dataSourceMode: string;
  dataSourceLabel: string;
}

/**
 * Internal Swiggy Integration Adapter.
 * Strictly inspects whether a genuine, authorised Swiggy MCP endpoint or local SQL dataset is configured.
 * Never fabricates a live MCP connection.
 */
export class SwiggyIntegrationAdapter {
  constructor(private db: Database.Database) {}

  getStatus(): McpStatusReport {
    const endpoint = process.env.SWIGGY_MCP_ENDPOINT?.trim();
    const modeRow = this.db
      .prepare(`SELECT value FROM app_state WHERE key = 'data_source_mode'`)
      .get() as { value: string } | undefined;
    const labelRow = this.db
      .prepare(`SELECT value FROM app_state WHERE key = 'data_source_label'`)
      .get() as { value: string } | undefined;

    const dataSourceMode = modeRow?.value ?? 'DEMO_MODE';
    const dataSourceLabel = labelRow?.value ?? 'Synthetic Campus Seed Dataset';

    let status: McpStatusState = 'DEMO_MODE';
    let truthfulNote = isServerlessRuntime()
      ? 'No Swiggy MCP server or OAuth credentials are configured. Running on Vercel serverless ephemeral SQLite (/tmp) seeded automatically from the bundled synthetic campus dataset.'
      : 'No Swiggy MCP server or OAuth credentials are configured in this environment. Running on local SQLite synthetic campus seed data.';

    if (endpoint) {
      // Live MCP calls would require verified credentials & schema handshake;
      // until verified at runtime, report unavailable rather than faking connectivity.
      status = 'LIVE_MCP_UNAVAILABLE';
      truthfulNote =
        'SWIGGY_MCP_ENDPOINT is set, but verified Swiggy MCP runtime handshake/tools are not active in this local prototype. Falling back to local SQL database.';
    } else if (dataSourceMode === 'SQL_IMPORTED') {
      status = 'SQL_DATA_IMPORTED';
      truthfulNote =
        'Powered by an imported SQL dataset (static export). Not a live Swiggy MCP API connection.';
    }

    return {
      status,
      endpointConfigured: Boolean(endpoint),
      truthfulNote,
      capabilities: {
        searchRestaurants: false,
        getRestaurantDetails: false,
        getMenu: false,
        searchDishes: false,
        getOffers: false,
        getDeliveryEstimate: false,
      },
      dataSourceMode,
      dataSourceLabel,
    };
  }

  searchRestaurants(zone: string, query?: string) {
    const sql = query
      ? `SELECT * FROM restaurants WHERE delivery_zone = ? AND (restaurant_name LIKE ? OR cuisine LIKE ?) AND is_open = 1`
      : `SELECT * FROM restaurants WHERE delivery_zone = ? AND is_open = 1`;
    const rows = query
      ? this.db.prepare(sql).all(zone, `%${query}%`, `%${query}%`)
      : this.db.prepare(sql).all(zone);
    return { source: 'LOCAL_SQL', rows };
  }

  getRestaurantDetails(restaurantId: string) {
    const row = this.db
      .prepare(`SELECT * FROM restaurants WHERE restaurant_id = ?`)
      .get(restaurantId);
    return { source: 'LOCAL_SQL', row };
  }

  getMenu(restaurantId: string) {
    const rows = this.db
      .prepare(`SELECT * FROM dishes WHERE restaurant_id = ? ORDER BY availability DESC, price ASC`)
      .all(restaurantId);
    return { source: 'LOCAL_SQL', rows };
  }

  searchDishes(query: string) {
    const rows = this.db
      .prepare(
        `SELECT d.*, r.restaurant_name FROM dishes d JOIN restaurants r ON r.restaurant_id = d.restaurant_id WHERE d.dish_name LIKE ? OR d.cuisine LIKE ? OR d.description LIKE ?`
      )
      .all(`%${query}%`, `%${query}%`, `%${query}%`);
    return { source: 'LOCAL_SQL', rows };
  }

  getOffers(restaurantId: string, customerId?: string) {
    const rows = this.db
      .prepare(
        `SELECT * FROM student_rewards WHERE (restaurant_id = ? OR restaurant_id IS NULL) AND (customer_id = ? OR customer_id IS NULL)`
      )
      .all(restaurantId, customerId ?? null);
    return { source: 'SIMULATED_OR_SQL_REWARDS', rows };
  }
}
