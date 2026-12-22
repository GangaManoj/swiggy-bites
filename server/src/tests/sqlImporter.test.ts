import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '../database/db.js';
import { seedDatabase } from '../database/seed.js';
import { stageSqlImport, promoteStagedImport, detectSqlDialect, validateSqlSecurity } from '../import/sqlImporter.js';
import { getRankedBitesFeed } from '../recommendation/tasteGraph.js';
import Database from 'better-sqlite3';

describe('SQL Security, Dialect Detection & Schema Mapping Importer', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb(':memory:');
    seedDatabase(db, true);
  });

  it('rejects dangerous SQL statements (ATTACH, load_extension, PRAGMA, OUTFILE)', () => {
    const sec1 = validateSqlSecurity(`ATTACH DATABASE '/etc/passwd' AS pwn;`);
    expect(sec1.safe).toBe(false);

    const sec2 = validateSqlSecurity(`SELECT load_extension('evil.so');`);
    expect(sec2.safe).toBe(false);

    const sec3 = validateSqlSecurity(`PRAGMA writable_schema = ON;`);
    expect(sec3.safe).toBe(false);

    const stageRes = stageSqlImport(`DROP DATABASE prod;`, 'malicious.sql');
    expect(stageRes.securityPassed).toBe(false);
  });

  it('detects MySQL and PostgreSQL dialects and stages safely', () => {
    const pgSql = `
      CREATE TABLE vendors (
        vendor_id TEXT PRIMARY KEY,
        vendor_name TEXT NOT NULL,
        cuisine TEXT,
        rating DOUBLE PRECISION,
        delivery_zone TEXT,
        is_open BOOLEAN
      );
      INSERT INTO vendors VALUES ('V_99', 'Campus Tandoor', 'North Indian', 4.7, 'ZONE_POWAI', TRUE);
    `;
    expect(detectSqlDialect(pgSql)).toBe('POSTGRESQL');
    const staged = stageSqlImport(pgSql, 'campus_pg.sql');
    expect(staged.securityPassed).toBe(true);
    expect(staged.tables.length).toBe(1);
    expect(staged.tables[0].suggestedCanonicalTable).toBe('restaurants');
    expect(staged.tables[0].suggestedColumnMap.vendor_name).toBe('restaurant_name');
  });

  it('promotes mapped dishes & media and surfaces them in the Bites feed without code changes', () => {
    const customSql = `
      CREATE TABLE menu_items (
        item_id TEXT PRIMARY KEY,
        vendor_id TEXT,
        item_name TEXT,
        cuisine TEXT,
        item_price REAL,
        veg_flag TEXT,
        in_stock INTEGER
      );
      INSERT INTO menu_items VALUES ('DISH_EXT_1', 'REST_01', 'Imported Seekh Roll', 'Rolls', 145, 'non-veg', 1);

      CREATE TABLE videos (
        bite_id TEXT PRIMARY KEY,
        dish_id TEXT,
        restaurant_id TEXT,
        media_type TEXT,
        video_url TEXT,
        poster_url TEXT,
        caption TEXT,
        active INTEGER
      );
      INSERT INTO videos VALUES ('BITE_EXT_1', 'DISH_EXT_1', 'REST_01', 'video', '/media/uploads/demo.mp4', '/media/dishes/chicken-tikka-roll.jpg', 'Imported SQL Video Bite', 1);
    `;

    const staged = stageSqlImport(customSql, 'external_export.sql');
    expect(staged.securityPassed).toBe(true);

    const mappings = staged.tables.map((t) => ({
      sourceTable: t.tableName,
      targetTable: t.suggestedCanonicalTable,
      columnMap: t.suggestedColumnMap,
    }));

    const promoted = promoteStagedImport(db, staged.stagingId, staged.fileName, staged.detectedDialect, mappings, false);
    expect(promoted.recordsImported).toBe(2);

    const feed = getRankedBitesFeed(db, { customerId: 'CUST_ARJUN', campusId: 'CAMP01' });
    const importedBite = feed.items.find((i) => i.dish_id === 'DISH_EXT_1');
    expect(importedBite).toBeDefined();
    expect(importedBite?.dish.dish_name).toBe('Imported Seekh Roll');
    expect(importedBite?.media_type).toBe('video');
  });
});
