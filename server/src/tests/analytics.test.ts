import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '../database/db.js';
import { seedDatabase } from '../database/seed.js';
import { getDeliveryEstimate } from '../delivery/deliveryService.js';
import { computeModeMetrics, recordInteraction, getAnalyticsSummary } from '../analytics/analyticsService.js';
import Database from 'better-sqlite3';

describe('Delivery Intelligence & Real TTFC / TTFR Analytics', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb(':memory:');
    seedDatabase(db, true);
  });

  it('computes historical median delivery ETA cleanly and labels its source honestly', () => {
    const eta = getDeliveryEstimate(db, 'REST_01', 'CAMP01', 23);
    expect(eta.source).toBe('HISTORICAL_MEDIAN');
    expect(eta.estimated_delivery_minutes).toBeGreaterThanOrEqual(17);
    expect(eta.estimated_delivery_minutes).toBeLessThanOrEqual(19);
    expect(eta.sample_size).toBeGreaterThanOrEqual(3);

    const missing = getDeliveryEstimate(db, 'REST_UNKNOWN', 'CAMP01', 23);
    expect(missing.source).toBe('UNAVAILABLE');
    expect(missing.estimated_delivery_minutes).toBeNull();
  });

  it('measures TTFC, TTFR, and deliberate interactions without counting automatic impressions', () => {
    const t0 = new Date('2026-12-14T18:00:00.000Z');
    const tRest = new Date('2026-12-14T18:00:05.000Z'); // +5s
    const tCart = new Date('2026-12-14T18:00:09.000Z'); // +9s

    recordInteraction(db, {
      session_id: 'S_TEST',
      customer_id: 'CUST_ARJUN',
      event_type: 'bites_opened',
      event_timestamp: t0.toISOString(),
      discovery_mode: 'bites',
    });
    // Passive video impression must NOT count toward clicks/swipes
    recordInteraction(db, {
      session_id: 'S_TEST',
      customer_id: 'CUST_ARJUN',
      event_type: 'bite_impression',
      event_timestamp: new Date('2026-12-14T18:00:01.000Z').toISOString(),
      discovery_mode: 'bites',
    });
    recordInteraction(db, {
      session_id: 'S_TEST',
      customer_id: 'CUST_ARJUN',
      event_type: 'bite_swiped',
      event_timestamp: new Date('2026-12-14T18:00:03.000Z').toISOString(),
      discovery_mode: 'bites',
    });
    recordInteraction(db, {
      session_id: 'S_TEST',
      customer_id: 'CUST_ARJUN',
      event_type: 'restaurant_opened',
      event_timestamp: tRest.toISOString(),
      discovery_mode: 'bites',
    });
    recordInteraction(db, {
      session_id: 'S_TEST',
      customer_id: 'CUST_ARJUN',
      event_type: 'cart_add',
      event_timestamp: tCart.toISOString(),
      discovery_mode: 'bites',
    });

    const summary = getAnalyticsSummary(db, 'S_TEST');
    expect(summary.bites.ttfr_seconds).toBe(5);
    expect(summary.bites.ttfc_seconds).toBe(9);
    expect(summary.bites.swipes).toBe(1);
    expect(summary.bites.clicks).toBe(3); // bites_opened + restaurant_opened + cart_add (impression excluded!)
    expect(summary.comparison.status_label).toBe('Complete both journeys to compare');
  });
});
