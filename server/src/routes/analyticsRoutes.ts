import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../database/db.js';
import { seedDatabase } from '../database/seed.js';
import {
  recordInteraction,
  getAnalyticsSummary,
  getHistoricalBusinessAnalytics,
} from '../analytics/analyticsService.js';

export const analyticsRoutes = Router();

const EventSchema = z.object({
  session_id: z.string().min(1),
  customer_id: z.string().nullable().optional(),
  dish_id: z.string().nullable().optional(),
  bite_id: z.string().nullable().optional(),
  restaurant_id: z.string().nullable().optional(),
  event_type: z.string().min(1),
  event_timestamp: z.string().optional(),
  discovery_mode: z.enum(['bites', 'traditional']),
  active_filters: z.string().nullable().optional(),
  metadata: z.record(z.any()).optional(),
});

analyticsRoutes.post('/events', (req, res) => {
  const parsed = EventSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid event payload', details: parsed.error.flatten() });
  }
  const db = getDb();
  const result = recordInteraction(db, parsed.data);
  res.json(result);
});

analyticsRoutes.get('/analytics/summary', (req, res) => {
  const db = getDb();
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined;
  res.json(getAnalyticsSummary(db, sessionId));
});

analyticsRoutes.get('/analytics/historical', (req, res) => {
  const db = getDb();
  res.json(getHistoricalBusinessAnalytics(db));
});

analyticsRoutes.get('/analytics/export', (req, res) => {
  const db = getDb();
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined;
  const format = req.query.format === 'csv' ? 'csv' : 'json';
  const summary = getAnalyticsSummary(db, sessionId);
  const historical = getHistoricalBusinessAnalytics(db);

  if (format === 'csv') {
    const rows = [
      ['Metric', 'Bites Mode', 'Traditional Mode', 'Comparison'],
      ['TTFC (seconds)', String(summary.bites.ttfc_seconds ?? 'N/A'), String(summary.traditional.ttfc_seconds ?? 'N/A'), String(summary.comparison.ttfc_reduction_pct ?? 'N/A')],
      ['TTFR (seconds)', String(summary.bites.ttfr_seconds ?? 'N/A'), String(summary.traditional.ttfr_seconds ?? 'N/A'), String(summary.comparison.ttfr_reduction_pct ?? 'N/A')],
      ['Clicks', String(summary.bites.clicks), String(summary.traditional.clicks), ''],
      ['Swipes', String(summary.bites.swipes), String(summary.traditional.swipes), ''],
      ['Backtracks', String(summary.bites.backtracks), String(summary.traditional.backtracks), ''],
      ['Total Interactions', String(summary.bites.total_deliberate_interactions), String(summary.traditional.total_deliberate_interactions), String(summary.comparison.interaction_reduction_pct ?? 'N/A')],
      ['Demo Orders', String(summary.bites.demo_orders), String(summary.traditional.demo_orders), ''],
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="swiggy-bites-analytics.csv"');
    return res.send(csv);
  }

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="swiggy-bites-analytics.json"');
  res.json({ exported_at: new Date().toISOString(), summary, historical });
});

analyticsRoutes.post('/demo/competition-preset', (req, res) => {
  const db = getDb();
  const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId : 'default_session';

  // Clear current session cart, dismissals, and interactions for a clean judge walkthrough
  db.prepare(`DELETE FROM cart_items WHERE session_id = ?`).run(sessionId);
  db.prepare(`DELETE FROM user_interactions WHERE session_id = ?`).run(sessionId);
  db.prepare(`DELETE FROM dismissed_items WHERE customer_id = 'CUST_ARJUN'`).run();
  db.prepare(`INSERT OR REPLACE INTO app_state (key, value) VALUES ('simulated_hour', '23')`).run();
  db.prepare(`INSERT OR REPLACE INTO app_state (key, value) VALUES ('simulated_occasion', 'Late Night')`).run();

  res.json({
    presetActive: true,
    customerId: 'CUST_ARJUN',
    campusId: 'CAMP01',
    simulatedHour: 23,
    simulatedTimeLabel: '11:24 PM',
    occasion: 'Late Night',
    maxBudget: 150,
    maxEta: 25,
    competitionPreset: true,
    expectedSequence: [
      { dish: 'Veg Hakka Noodles', price: 119, eta: 22 },
      { dish: 'Chicken Tikka Roll', price: 139, eta: 18 },
      { dish: 'Steamed Momos', price: 129, eta: 21 },
    ],
  });
});

analyticsRoutes.post('/demo/reset', (req, res) => {
  const db = getDb();
  seedDatabase(db, true);
  res.json({ reset: true, message: 'Database reset to pristine synthetic campus seed dataset.' });
});

analyticsRoutes.post('/demo/simulation', (req, res) => {
  const db = getDb();
  const hour = Number(req.body?.simulatedHour);
  const occasion = typeof req.body?.occasion === 'string' ? req.body.occasion : 'Late Night';
  if (!Number.isNaN(hour) && hour >= 0 && hour <= 23) {
    db.prepare(`INSERT OR REPLACE INTO app_state (key, value) VALUES ('simulated_hour', ?)`).run(String(hour));
  }
  db.prepare(`INSERT OR REPLACE INTO app_state (key, value) VALUES ('simulated_occasion', ?)`).run(occasion);
  res.json({ simulatedHour: hour, occasion });
});
