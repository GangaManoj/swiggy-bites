import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '../database/db.js';
import { seedDatabase } from '../database/seed.js';
import Database from 'better-sqlite3';

describe('Cart Customisation & Database Constraints', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb(':memory:');
    seedDatabase(db, true);
  });

  it('stores customisation schemas for complex dishes like Paneer Pizza and Chicken Biryani', () => {
    const pizza = db.prepare(`SELECT * FROM dishes WHERE dish_id = 'DISH_10'`).get() as any;
    expect(pizza.requires_customisation).toBe(1);
    const schema = JSON.parse(pizza.customisation_schema);
    expect(schema.groups[0].required).toBe(true);
    expect(schema.groups[0].options.length).toBe(3);

    const roll = db.prepare(`SELECT * FROM dishes WHERE dish_id = 'DISH_01'`).get() as any;
    expect(roll.requires_customisation).toBe(0);
  });

  it('includes all 15 required demonstration dishes in the seeded database', () => {
    const requiredNames = [
      'Chicken Tikka Roll',
      'Veg Hakka Noodles',
      'Steamed Momos',
      'Chicken Biryani',
      'Paneer Tikka Wrap',
      'Cold Coffee',
      'Masala Maggi',
      'Grilled Chicken Bowl',
      'Veg Burger',
      'Paneer Pizza',
      'Match Night Combo',
      'Brownie',
      'Egg Fried Rice',
      'Dal Rice Bowl',
      'Chocolate Waffle',
    ];
    const rows = db.prepare(`SELECT dish_name FROM dishes`).all() as Array<{ dish_name: string }>;
    const names = new Set(rows.map((r) => r.dish_name));
    for (const reqName of requiredNames) {
      expect(names.has(reqName)).toBe(true);
    }
    expect(rows.length).toBeGreaterThanOrEqual(30);
  });
});
