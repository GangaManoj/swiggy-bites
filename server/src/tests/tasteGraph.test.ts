import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '../database/db.js';
import { seedDatabase } from '../database/seed.js';
import { getRankedBitesFeed } from '../recommendation/tasteGraph.js';
import { parseFoodIntent } from '../recommendation/intentParser.js';
import Database from 'better-sqlite3';

describe('Campus Taste Graph & Intent Parser', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb(':memory:');
    seedDatabase(db, true);
  });

  it('enforces hard budget and ETA constraints before ranking', () => {
    const res = getRankedBitesFeed(db, {
      customerId: 'CUST_ARJUN',
      campusId: 'CAMP01',
      maxBudget: 150,
      maxEta: 25,
    });
    expect(res.items.length).toBeGreaterThan(0);
    for (const item of res.items) {
      expect(item.dish.price).toBeLessThanOrEqual(150);
      expect(item.delivery.estimated_delivery_minutes).not.toBeNull();
      expect(item.delivery.estimated_delivery_minutes!).toBeLessThanOrEqual(25);
    }
    // Chicken Biryani (₹199, 27m) must be excluded
    expect(res.items.some((i) => i.dish_id === 'DISH_04')).toBe(false);
  });

  it('enforces strict vegetarian filter for Profile B', () => {
    const res = getRankedBitesFeed(db, {
      customerId: 'CUST_B',
      campusId: 'CAMP01',
    });
    expect(res.items.length).toBeGreaterThan(0);
    for (const item of res.items) {
      expect(item.dish.dietary_type).toBe('veg');
    }
  });

  it('renormalises weights for cold-start customer without fabricating preferences', () => {
    const res = getRankedBitesFeed(db, {
      customerId: 'CUST_COLD',
      campusId: 'CAMP01',
    });
    expect(res.customer?.has_history).toBe(false);
    expect(res.items.length).toBeGreaterThan(0);
    const first = res.items[0];
    const tasteSignal = first.score_breakdown.find((s) => s.key === 'taste');
    expect(tasteSignal?.available).toBe(false);
    expect(tasteSignal?.effectiveWeight).toBe(0);
    const totalEffectiveWeight = first.score_breakdown.reduce((s, c) => s + c.effectiveWeight, 0);
    expect(totalEffectiveWeight).toBeCloseTo(1.0, 2);
  });

  it('changes rankings when switching between customer profiles', () => {
    const arjunFeed = getRankedBitesFeed(db, { customerId: 'CUST_ARJUN', campusId: 'CAMP01' });
    const proteinFeed = getRankedBitesFeed(db, { customerId: 'CUST_C', campusId: 'CAMP01' });
    expect(arjunFeed.items[0].dish_id).not.toBe(proteinFeed.items[0].dish_id);
  });

  it('returns deterministic top 3 sequence in competitionPreset mode', () => {
    const res = getRankedBitesFeed(db, {
      customerId: 'CUST_ARJUN',
      campusId: 'CAMP01',
      maxBudget: 150,
      maxEta: 25,
      competitionPreset: true,
    });
    expect(res.items.slice(0, 3).map((i) => i.dish_id)).toEqual(['DISH_02', 'DISH_01', 'DISH_03']);
  });

  it('parses natural-language student food intents deterministically', () => {
    const intent = parseFoodIntent('Something spicy under ₹150 in 20 minutes');
    expect(intent.parserType).toBe('DETERMINISTIC_RULE_BASED');
    expect(intent.maxBudget).toBe(150);
    expect(intent.maxEta).toBe(20);
    expect(intent.spiceLevel).toBe('hot');

    const groupIntent = parseFoodIntent('Biryani for four people');
    expect(groupIntent.groupSize).toBe(4);
    expect(groupIntent.cuisines).toContain('Biryani');
  });
});
