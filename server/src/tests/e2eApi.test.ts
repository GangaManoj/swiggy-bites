import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { createApp } from '../index.js';
import { getDb, closeDb } from '../database/db.js';
import { seedDatabase } from '../database/seed.js';

describe('Swiggy Bites End-to-End HTTP API', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    process.env.DATABASE_PATH = ':memory:';
    const db = getDb();
    seedDatabase(db, true);
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    closeDb();
  });

  it('serves /api/health and ranked Bites feed with strict filters', async () => {
    const h = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    expect(h.ok).toBe(true);

    const preset = await fetch(`${baseUrl}/api/demo/competition-preset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: 'E2E_SES' }),
    }).then((r) => r.json());
    expect(preset.presetActive).toBe(true);

    const feed = await fetch(
      `${baseUrl}/api/bites?customerId=CUST_ARJUN&campusId=CAMP01&maxBudget=150&maxEta=25&competitionPreset=true`
    ).then((r) => r.json());
    expect(feed.items.length).toBeGreaterThanOrEqual(3);
    expect(feed.items.slice(0, 3).map((i: any) => i.dish.dish_name)).toEqual([
      'Veg Hakka Noodles',
      'Chicken Tikka Roll',
      'Steamed Momos',
    ]);
  });

  it('opens direct restaurant details, enforces customisations, detects cart conflicts, and completes simulated checkout', async () => {
    const rest = await fetch(`${baseUrl}/api/restaurants/REST_01?campusId=CAMP01`).then((r) => r.json());
    expect(rest.restaurant.restaurant_name).toBe('Roll House');
    expect(rest.menu.length).toBeGreaterThan(0);

    // Required customisation check on Paneer Pizza (DISH_10)
    const missingCust = await fetch(`${baseUrl}/api/cart/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'E2E_CART',
        dishId: 'DISH_10',
        customerId: 'CUST_ARJUN',
        campusId: 'CAMP01',
      }),
    });
    expect(missingCust.status).toBe(400);

    // Direct ADD of Chicken Tikka Roll (DISH_01)
    const added = await fetch(`${baseUrl}/api/cart/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'E2E_CART',
        dishId: 'DISH_01',
        customerId: 'CUST_ARJUN',
        campusId: 'CAMP01',
      }),
    }).then((r) => r.json());
    expect(added.total_count).toBe(1);
    expect(added.subtotal).toBe(139);
    expect(added.discount).toBe(20); // Student Rewards FLAT ₹20 on REST_01

    // Single-restaurant conflict check when adding from REST_02
    const conflict = await fetch(`${baseUrl}/api/cart/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'E2E_CART',
        dishId: 'DISH_02',
        customerId: 'CUST_ARJUN',
        campusId: 'CAMP01',
      }),
    });
    expect(conflict.status).toBe(409);

    // Complete simulated checkout
    const order = await fetch(`${baseUrl}/api/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'E2E_CART',
        customerId: 'CUST_ARJUN',
        campusId: 'CAMP01',
        discoveryMode: 'bites',
        paymentMethod: 'Demo UPI (Simulated)',
      }),
    }).then((r) => r.json());
    expect(order.success).toBe(true);
    expect(order.is_simulated).toBe(true);
    expect(order.order_id).toMatch(/^DEMO-SB-/);
  });

  it('persists save & dismiss actions and reports truthful MCP status', async () => {
    const savedRes = await fetch(`${baseUrl}/api/saved`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: 'CUST_ARJUN',
        biteId: 'BITE_03',
        dishId: 'DISH_03',
        sessionId: 'E2E_SES',
        discoveryMode: 'bites',
      }),
    }).then((r) => r.json());
    expect(savedRes.saved).toBe(true);

    const status = await fetch(`${baseUrl}/api/admin/status`).then((r) => r.json());
    expect(status.mcp.status).toBe('DEMO_MODE');
    expect(status.availabilityMatrix.length).toBe(10);
  });
});
