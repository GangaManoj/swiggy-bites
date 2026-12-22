import Database from 'better-sqlite3';
import crypto from 'crypto';

export type DiscoveryMode = 'bites' | 'traditional';

export interface InteractionInput {
  session_id: string;
  customer_id?: string | null;
  dish_id?: string | null;
  bite_id?: string | null;
  restaurant_id?: string | null;
  event_type: string;
  event_timestamp?: string;
  discovery_mode: DiscoveryMode;
  active_filters?: string | null;
  metadata?: Record<string, any>;
}

const CLICK_EVENTS = new Set([
  'bites_opened',
  'filter_selected',
  'filter_removed',
  'dish_saved',
  'dish_shared',
  'dish_dismissed',
  'restaurant_opened',
  'restaurant_returned',
  'customisation_opened',
  'cart_add',
  'cart_remove',
  'cart_viewed',
  'checkout_started',
  'demo_order_completed',
  'dish_details_opened',
  'search_submitted',
]);

export function recordInteraction(db: Database.Database, input: InteractionInput) {
  const id = `EVT_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const ts = input.event_timestamp || new Date().toISOString();

  db.prepare(
    `INSERT INTO user_interactions (
      interaction_id, session_id, customer_id, dish_id, bite_id, restaurant_id,
      event_type, event_timestamp, discovery_mode, active_filters, metadata_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.session_id,
    input.customer_id ?? null,
    input.dish_id ?? null,
    input.bite_id ?? null,
    input.restaurant_id ?? null,
    input.event_type,
    ts,
    input.discovery_mode,
    input.active_filters ?? null,
    input.metadata ? JSON.stringify(input.metadata) : null
  );

  return { interaction_id: id, event_timestamp: ts };
}

export interface ModeMetrics {
  mode: DiscoveryMode;
  discovery_started_at: string | null;
  first_cart_add_at: string | null;
  first_restaurant_at: string | null;
  ttfc_seconds: number | null;
  ttfr_seconds: number | null;
  clicks: number;
  swipes: number;
  menu_scrolls: number;
  backtracks: number;
  total_deliberate_interactions: number;
  restaurant_opens: number;
  cart_additions: number;
  demo_orders: number;
  interactions_to_restaurant: number | null;
  interactions_to_cart: number | null;
}

export function computeModeMetrics(
  events: Array<{
    event_type: string;
    event_timestamp: string;
    discovery_mode: string;
  }>,
  mode: DiscoveryMode
): ModeMetrics {
  const modeEvents = events
    .filter((e) => e.discovery_mode === mode)
    .sort((a, b) => new Date(a.event_timestamp).getTime() - new Date(b.event_timestamp).getTime());

  const startEvent = modeEvents.find(
    (e) => e.event_type === 'discovery_entered' || e.event_type === 'bites_opened'
  );
  const firstCartEvent = modeEvents.find((e) => e.event_type === 'cart_add');
  const firstRestEvent = modeEvents.find((e) => e.event_type === 'restaurant_opened');

  const startMs = startEvent ? new Date(startEvent.event_timestamp).getTime() : null;
  const cartMs = firstCartEvent ? new Date(firstCartEvent.event_timestamp).getTime() : null;
  const restMs = firstRestEvent ? new Date(firstRestEvent.event_timestamp).getTime() : null;

  const ttfcSeconds =
    startMs !== null && cartMs !== null && cartMs >= startMs
      ? Number(((cartMs - startMs) / 1000).toFixed(2))
      : null;

  const ttfrSeconds =
    startMs !== null && restMs !== null && restMs >= startMs
      ? Number(((restMs - startMs) / 1000).toFixed(2))
      : null;

  let clicks = 0;
  let swipes = 0;
  let menuScrolls = 0;
  let backtracks = 0;
  let restaurantOpens = 0;
  let cartAdditions = 0;
  let demoOrders = 0;

  // Count deliberate interactions strictly (automatic playback/impressions are NOT counted)
  for (const ev of modeEvents) {
    if (ev.event_type === 'bite_swiped') swipes++;
    else if (ev.event_type === 'menu_scrolled') menuScrolls++;
    else if (ev.event_type === 'restaurant_returned' || ev.event_type === 'backtrack') backtracks++;
    else if (CLICK_EVENTS.has(ev.event_type)) clicks++;

    if (ev.event_type === 'restaurant_opened') restaurantOpens++;
    if (ev.event_type === 'cart_add') cartAdditions++;
    if (ev.event_type === 'demo_order_completed') demoOrders++;
  }

  const totalDeliberate = clicks + swipes + menuScrolls + backtracks;

  const countDeliberateUntil = (targetEvent: typeof firstCartEvent) => {
    if (!targetEvent) return null;
    const cutoff = new Date(targetEvent.event_timestamp).getTime();
    return modeEvents.filter((e) => {
      const t = new Date(e.event_timestamp).getTime();
      if (t > cutoff) return false;
      if (startMs !== null && t < startMs) return false;
      return (
        e.event_type === 'bite_swiped' ||
        e.event_type === 'menu_scrolled' ||
        e.event_type === 'restaurant_returned' ||
        e.event_type === 'backtrack' ||
        (CLICK_EVENTS.has(e.event_type) && e.event_type !== 'discovery_entered' && e.event_type !== 'bites_opened')
      );
    }).length;
  };

  return {
    mode,
    discovery_started_at: startEvent?.event_timestamp ?? null,
    first_cart_add_at: firstCartEvent?.event_timestamp ?? null,
    first_restaurant_at: firstRestEvent?.event_timestamp ?? null,
    ttfc_seconds: ttfcSeconds,
    ttfr_seconds: ttfrSeconds,
    clicks,
    swipes,
    menu_scrolls: menuScrolls,
    backtracks,
    total_deliberate_interactions: totalDeliberate,
    restaurant_opens: restaurantOpens,
    cart_additions: cartAdditions,
    demo_orders: demoOrders,
    interactions_to_restaurant: countDeliberateUntil(firstRestEvent),
    interactions_to_cart: countDeliberateUntil(firstCartEvent),
  };
}

export function getAnalyticsSummary(db: Database.Database, sessionId?: string) {
  const rows = sessionId
    ? (db
        .prepare(`SELECT * FROM user_interactions WHERE session_id = ? ORDER BY event_timestamp ASC`)
        .all(sessionId) as any[])
    : (db.prepare(`SELECT * FROM user_interactions ORDER BY event_timestamp ASC`).all() as any[]);

  const bites = computeModeMetrics(rows, 'bites');
  const traditional = computeModeMetrics(rows, 'traditional');

  const bothReadyForCart =
    bites.ttfc_seconds !== null && traditional.ttfc_seconds !== null && traditional.ttfc_seconds > 0;
  const bothReadyForRest =
    bites.ttfr_seconds !== null && traditional.ttfr_seconds !== null && traditional.ttfr_seconds > 0;
  const bothHaveInteractions =
    bites.interactions_to_cart !== null &&
    traditional.interactions_to_cart !== null &&
    traditional.interactions_to_cart > 0;

  const ttfcReductionPct = bothReadyForCart
    ? Number((((traditional.ttfc_seconds! - bites.ttfc_seconds!) / traditional.ttfc_seconds!) * 100).toFixed(1))
    : null;

  const ttfrReductionPct = bothReadyForRest
    ? Number((((traditional.ttfr_seconds! - bites.ttfr_seconds!) / traditional.ttfr_seconds!) * 100).toFixed(1))
    : null;

  const interactionReductionPct = bothHaveInteractions
    ? Number(
        (
          ((traditional.interactions_to_cart! - bites.interactions_to_cart!) /
            traditional.interactions_to_cart!) *
          100
        ).toFixed(1)
      )
    : null;

  return {
    session_id: sessionId || 'ALL_SESSIONS',
    total_events: rows.length,
    bites,
    traditional,
    comparison: {
      ttfc_reduction_pct: ttfcReductionPct,
      ttfr_reduction_pct: ttfrReductionPct,
      interaction_reduction_pct: interactionReductionPct,
      status_label:
        bothReadyForCart || bothReadyForRest
          ? 'Measured session comparison active'
          : 'Complete both journeys to compare',
      methodology_note:
        'TTFC = first cart_add minus discovery_entered/bites_opened in the same mode. TTFR = first restaurant_opened minus discovery start. Swipes, clicks, menu scrolls, and backtracks are tracked separately; automatic video playback and passive impressions are excluded.',
    },
    recent_events: rows.slice(-25).reverse(),
  };
}

export function getHistoricalBusinessAnalytics(db: Database.Database) {
  const counts = {
    customers: (db.prepare(`SELECT COUNT(*) as c FROM customers`).get() as { c: number }).c,
    restaurants: (db.prepare(`SELECT COUNT(*) as c FROM restaurants`).get() as { c: number }).c,
    dishes: (db.prepare(`SELECT COUNT(*) as c FROM dishes`).get() as { c: number }).c,
    total_orders: (db.prepare(`SELECT COUNT(*) as c FROM orders WHERE is_demo = 0`).get() as { c: number }).c,
  };

  const orderAgg = db
    .prepare(
      `SELECT
        ROUND(AVG(total_amount), 2) AS aov,
        ROUND(SUM(total_amount), 2) AS gov,
        ROUND(SUM(CASE WHEN discount > 0 THEN 1 ELSE 0 END) * 100.0 / MAX(1, COUNT(*)), 1) AS reward_usage_pct
       FROM orders WHERE is_demo = 0`
    )
    .get() as { aov: number | null; gov: number | null; reward_usage_pct: number | null };

  const custOrderStats = db
    .prepare(
      `SELECT customer_id, COUNT(*) as cnt FROM orders WHERE is_demo = 0 GROUP BY customer_id`
    )
    .all() as Array<{ customer_id: string; cnt: number }>;

  const ordersPerCustomer =
    custOrderStats.length > 0
      ? Number(
          (
            custOrderStats.reduce((s, r) => s + r.cnt, 0) / custOrderStats.length
          ).toFixed(2)
        )
      : null;

  const repeatCustomerCount = custOrderStats.filter((c) => c.cnt >= 2).length;
  const repeatOrderRatePct =
    custOrderStats.length > 0
      ? Number(((repeatCustomerCount / custOrderStats.length) * 100).toFixed(1))
      : null;

  const durations = (
    db
      .prepare(
        `SELECT actual_delivery_duration FROM orders WHERE is_demo = 0 AND actual_delivery_duration IS NOT NULL ORDER BY actual_delivery_duration`
      )
      .all() as Array<{ actual_delivery_duration: number }>
  ).map((d) => d.actual_delivery_duration);

  const medianDeliveryDuration =
    durations.length > 0 ? durations[Math.floor(durations.length / 2)] : null;

  const cuisineDistribution = db
    .prepare(
      `SELECT d.cuisine, COUNT(*) as orders, ROUND(SUM(oi.final_price), 0) as revenue
       FROM order_items oi
       JOIN orders o ON o.order_id = oi.order_id
       JOIN dishes d ON d.dish_id = oi.dish_id
       WHERE o.is_demo = 0
       GROUP BY d.cuisine
       ORDER BY orders DESC`
    )
    .all();

  const budgetDistribution = db
    .prepare(
      `SELECT
         CASE
           WHEN total_amount <= 150 THEN 'Under ₹150'
           WHEN total_amount <= 250 THEN '₹151–₹250'
           WHEN total_amount <= 450 THEN '₹251–₹450'
           ELSE 'Above ₹450'
         END AS bucket,
         COUNT(*) as orders
       FROM orders
       WHERE is_demo = 0
       GROUP BY bucket`
    )
    .all();

  const peakHours = db
    .prepare(
      `SELECT
         CAST(strftime('%H', order_timestamp) AS INTEGER) AS hour,
         COUNT(*) as orders
       FROM orders
       WHERE is_demo = 0
       GROUP BY hour
       ORDER BY hour ASC`
    )
    .all();

  const campusDemand = db
    .prepare(
      `SELECT c.campus_name, COUNT(o.order_id) as orders, ROUND(SUM(o.total_amount), 0) as gov
       FROM orders o
       JOIN campuses c ON c.campus_id = o.campus_id
       WHERE o.is_demo = 0
       GROUP BY c.campus_id`
    )
    .all();

  const restaurantConcentration = db
    .prepare(
      `SELECT r.restaurant_name, COUNT(o.order_id) as orders, ROUND(SUM(o.total_amount), 0) as gov
       FROM orders o
       JOIN restaurants r ON r.restaurant_id = o.restaurant_id
       WHERE o.is_demo = 0
       GROUP BY r.restaurant_id
       ORDER BY orders DESC`
    )
    .all();

  return {
    counts,
    metrics: {
      aov: orderAgg?.aov ?? null,
      gov: orderAgg?.gov ?? null,
      orders_per_customer: ordersPerCustomer,
      repeat_order_rate_pct: repeatOrderRatePct,
      median_delivery_duration: medianDeliveryDuration,
      reward_usage_pct: orderAgg?.reward_usage_pct ?? null,
    },
    cuisine_distribution: cuisineDistribution,
    budget_distribution: budgetDistribution,
    peak_hours: peakHours,
    campus_demand: campusDemand,
    restaurant_concentration: restaurantConcentration,
  };
}
