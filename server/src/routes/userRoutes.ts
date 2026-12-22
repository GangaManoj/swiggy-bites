import { Router } from 'express';
import crypto from 'crypto';
import { getDb } from '../database/db.js';
import { recordInteraction } from '../analytics/analyticsService.js';

export const userRoutes = Router();

userRoutes.get('/customers', (req, res) => {
  const db = getDb();
  const customers = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.customer_id AND o.is_demo = 0) AS historical_order_count,
        (SELECT ROUND(AVG(o.total_amount), 0) FROM orders o WHERE o.customer_id = c.customer_id AND o.is_demo = 0) AS derived_avg_spend
       FROM customers c
       ORDER BY c.customer_id ASC`
    )
    .all() as any[];

  const campuses = db.prepare(`SELECT * FROM campuses ORDER BY campus_id ASC`).all();

  const simHour = db.prepare(`SELECT value FROM app_state WHERE key = 'simulated_hour'`).get() as
    | { value: string }
    | undefined;
  const simOccasion = db.prepare(`SELECT value FROM app_state WHERE key = 'simulated_occasion'`).get() as
    | { value: string }
    | undefined;

  res.json({
    customers: customers.map((c) => ({
      customer_id: c.customer_id,
      campus_id: c.campus_id,
      anonymous_display_label: c.anonymous_display_label,
      customer_segment: c.customer_segment,
      dietary_preference: c.dietary_preference,
      budget_preference: c.budget_preference,
      preferred_cuisines: c.preferred_cuisines,
      preferred_order_time: c.preferred_order_time,
      student_reward_eligible: Boolean(c.student_reward_eligible),
      historical_order_count: c.historical_order_count,
      derived_avg_spend: c.derived_avg_spend,
    })),
    campuses,
    simulation: {
      simulatedHour: simHour ? parseInt(simHour.value, 10) : 23,
      occasion: simOccasion?.value || 'Late Night',
    },
  });
});

userRoutes.get('/saved', (req, res) => {
  const db = getDb();
  const customerId = typeof req.query.customerId === 'string' ? req.query.customerId : 'CUST_ARJUN';

  const saved = db
    .prepare(
      `SELECT sb.bite_id, sb.dish_id, sb.saved_at, d.dish_name, d.price, d.original_price,
              d.dietary_type, d.image_url, r.restaurant_id, r.restaurant_name, r.rating,
              b.poster_url, b.caption
       FROM saved_bites sb
       JOIN dishes d ON d.dish_id = sb.dish_id
       JOIN restaurants r ON r.restaurant_id = d.restaurant_id
       LEFT JOIN bites_media b ON b.bite_id = sb.bite_id
       WHERE sb.customer_id = ?
       ORDER BY sb.saved_at DESC`
    )
    .all(customerId);

  res.json({ saved });
});

userRoutes.post('/saved', (req, res) => {
  const db = getDb();
  const customerId = req.body?.customerId || 'CUST_ARJUN';
  const biteId = req.body?.biteId;
  const dishId = req.body?.dishId;
  const sessionId = req.body?.sessionId || 'default_session';
  const discoveryMode = req.body?.discoveryMode === 'traditional' ? 'traditional' : 'bites';

  if (!biteId || !dishId) {
    return res.status(400).json({ error: 'biteId and dishId are required' });
  }

  const existing = db
    .prepare(`SELECT 1 FROM saved_bites WHERE customer_id = ? AND bite_id = ?`)
    .get(customerId, biteId);

  let saved = false;
  if (existing) {
    db.prepare(`DELETE FROM saved_bites WHERE customer_id = ? AND bite_id = ?`).run(customerId, biteId);
    saved = false;
  } else {
    db.prepare(
      `INSERT INTO saved_bites (customer_id, bite_id, dish_id) VALUES (?, ?, ?)`
    ).run(customerId, biteId, dishId);
    saved = true;
    recordInteraction(db, {
      session_id: sessionId,
      customer_id: customerId,
      bite_id: biteId,
      dish_id: dishId,
      event_type: 'dish_saved',
      discovery_mode: discoveryMode,
    });
  }

  res.json({ saved, biteId });
});

userRoutes.delete('/saved/:biteId', (req, res) => {
  const db = getDb();
  const customerId = typeof req.query.customerId === 'string' ? req.query.customerId : 'CUST_ARJUN';
  db.prepare(`DELETE FROM saved_bites WHERE customer_id = ? AND bite_id = ?`).run(
    customerId,
    req.params.biteId
  );
  res.json({ removed: true });
});

userRoutes.post('/dismiss', (req, res) => {
  const db = getDb();
  const customerId = req.body?.customerId || 'CUST_ARJUN';
  const biteId = req.body?.biteId || null;
  const dishId = req.body?.dishId || null;
  const restaurantId = req.body?.restaurantId || null;
  const reason = req.body?.reason || 'not_interested';
  const sessionId = req.body?.sessionId || 'default_session';

  db.prepare(
    `INSERT INTO dismissed_items (customer_id, bite_id, dish_id, restaurant_id, reason)
     VALUES (?, ?, ?, ?, ?)`
  ).run(customerId, biteId, dishId, restaurantId, reason);

  if (reason === 'report' && biteId) {
    db.prepare(
      `INSERT INTO moderation_reports (report_id, bite_id, customer_id, reason) VALUES (?, ?, ?, ?)`
    ).run(`REP_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`, biteId, customerId, 'User reported content');
  }

  recordInteraction(db, {
    session_id: sessionId,
    customer_id: customerId,
    bite_id: biteId,
    dish_id: dishId,
    restaurant_id: restaurantId,
    event_type: 'dish_dismissed',
    discovery_mode: 'bites',
    metadata: { reason },
  });

  res.json({ dismissed: true, reason });
});
