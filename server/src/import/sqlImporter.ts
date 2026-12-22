import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getWritableDataDir } from '../utils/paths.js';

export type DetectedDialect = 'SQLITE' | 'POSTGRESQL' | 'MYSQL' | 'UNKNOWN';

export interface StagedTableInfo {
  tableName: string;
  rowCount: number;
  columns: Array<{
    name: string;
    type: string;
    notnull: boolean;
    pk: boolean;
    nullCount: number;
  }>;
  suggestedCanonicalTable: string | null;
  suggestedColumnMap: Record<string, string>;
  warnings: string[];
}

export interface StageResult {
  stagingId: string;
  fileName: string;
  detectedDialect: DetectedDialect;
  tables: StagedTableInfo[];
  validationWarnings: string[];
  securityPassed: boolean;
  rejectedStatements: string[];
}

const DANGEROUS_SQL_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\bATTACH\s+DATABASE\b/i, reason: 'ATTACH DATABASE is forbidden in untrusted SQL imports' },
  { pattern: /\bDETACH\s+DATABASE\b/i, reason: 'DETACH DATABASE is forbidden' },
  { pattern: /\bload_extension\s*\(/i, reason: 'Extension loading (load_extension) is forbidden' },
  { pattern: /\bPRAGMA\s+/i, reason: 'PRAGMA statements are blocked in untrusted SQL uploads' },
  { pattern: /\bINTO\s+(?:OUTFILE|DUMPFILE)\b/i, reason: 'Filesystem write (INTO OUTFILE/DUMPFILE) is forbidden' },
  { pattern: /\bLOAD_FILE\s*\(/i, reason: 'Filesystem read (LOAD_FILE) is forbidden' },
  { pattern: /\bCOPY\b.*\bFROM\s+PROGRAM\b/i, reason: 'Shell execution (COPY FROM PROGRAM) is forbidden' },
  { pattern: /\bxp_cmdshell\b/i, reason: 'Shell execution (xp_cmdshell) is forbidden' },
  { pattern: /\b(?:CREATE|ALTER|DROP)\s+(?:USER|ROLE)\b/i, reason: 'User/role privilege statements are forbidden' },
  { pattern: /\b(?:GRANT|REVOKE)\s+/i, reason: 'Permission escalation (GRANT/REVOKE) is forbidden' },
  { pattern: /\bCREATE\s+EXTENSION\b/i, reason: 'Extension loading is forbidden' },
  { pattern: /\bDROP\s+DATABASE\b/i, reason: 'DROP DATABASE is forbidden' },
];

const TABLE_ALIASES: Record<string, string[]> = {
  customers: ['customers', 'users', 'customer_master', 'consumer_profiles', 'students'],
  campuses: ['campuses', 'campus', 'colleges', 'hostels'],
  restaurants: ['restaurants', 'vendors', 'outlets', 'merchants'],
  dishes: ['dishes', 'menu_items', 'food_items', 'products', 'menu'],
  orders: ['orders', 'transactions', 'order_history'],
  order_items: ['order_items', 'order_details', 'line_items'],
  delivery_estimates: ['delivery_estimates', 'deliveries', 'delivery_history', 'logistics'],
  bites_media: ['bites_media', 'media', 'videos', 'reels'],
  student_rewards: ['student_rewards', 'rewards', 'offers', 'coupons'],
};

const CANONICAL_COLUMNS: Record<string, string[]> = {
  customers: [
    'customer_id',
    'campus_id',
    'anonymous_display_label',
    'customer_segment',
    'dietary_preference',
    'budget_preference',
    'preferred_cuisines',
    'preferred_order_time',
    'student_reward_eligible',
  ],
  campuses: ['campus_id', 'campus_name', 'city', 'delivery_zone', 'student_population'],
  restaurants: [
    'restaurant_id',
    'restaurant_name',
    'cuisine',
    'rating',
    'delivery_zone',
    'opening_time',
    'closing_time',
    'is_open',
    'accepts_orders',
    'image_url',
    'cost_for_two',
    'distance_km',
    'dineout_available',
    'dineout_offer',
  ],
  dishes: [
    'dish_id',
    'restaurant_id',
    'dish_name',
    'description',
    'category',
    'cuisine',
    'price',
    'original_price',
    'image_url',
    'dietary_type',
    'availability',
    'spice_level',
    'protein_estimate',
    'serves',
    'requires_customisation',
    'is_sweet',
    'is_late_night',
    'rating',
  ],
  orders: [
    'order_id',
    'customer_id',
    'restaurant_id',
    'campus_id',
    'order_timestamp',
    'subtotal',
    'discount',
    'tax',
    'delivery_fee',
    'total_amount',
    'order_status',
    'actual_delivery_duration',
  ],
  order_items: ['order_item_id', 'order_id', 'dish_id', 'quantity', 'unit_price', 'final_price'],
  delivery_estimates: [
    'estimate_id',
    'restaurant_id',
    'campus_id',
    'estimated_delivery_minutes',
    'estimated_delivery_fee',
    'distance_km',
    'estimate_timestamp',
    'source',
  ],
  bites_media: [
    'bite_id',
    'dish_id',
    'restaurant_id',
    'media_type',
    'video_url',
    'poster_url',
    'caption',
    'active',
    'source',
  ],
  student_rewards: [
    'reward_id',
    'customer_id',
    'restaurant_id',
    'dish_id',
    'discount_type',
    'discount_value',
    'eligibility',
    'label',
  ],
};

const COLUMN_SYNONYMS: Record<string, string> = {
  id: 'id',
  user_id: 'customer_id',
  student_id: 'customer_id',
  consumer_id: 'customer_id',
  display_name: 'anonymous_display_label',
  label: 'anonymous_display_label',
  diet: 'dietary_preference',
  budget: 'budget_preference',
  vendor_id: 'restaurant_id',
  outlet_id: 'restaurant_id',
  merchant_id: 'restaurant_id',
  vendor_name: 'restaurant_name',
  outlet_name: 'restaurant_name',
  merchant_name: 'restaurant_name',
  name: 'dish_name',
  item_name: 'dish_name',
  product_name: 'dish_name',
  item_id: 'dish_id',
  menu_item_id: 'dish_id',
  product_id: 'dish_id',
  item_price: 'price',
  unit_price: 'unit_price',
  mrp: 'original_price',
  veg_flag: 'dietary_type',
  is_veg: 'dietary_type',
  in_stock: 'availability',
  is_available: 'availability',
  txn_id: 'order_id',
  transaction_id: 'order_id',
  ordered_at: 'order_timestamp',
  created_at: 'order_timestamp',
  order_total: 'total_amount',
  gmv: 'total_amount',
  delivery_minutes: 'actual_delivery_duration',
  delivery_time_mins: 'actual_delivery_duration',
  eta_minutes: 'estimated_delivery_minutes',
  zone: 'delivery_zone',
};

function getStagingDir(): string {
  return path.join(getWritableDataDir(), 'staging');
}

export function detectSqlDialect(sql: string): DetectedDialect {
  if (/\bAUTO_INCREMENT\b|\bENGINE\s*=\s*InnoDB\b|`[^`]+`/i.test(sql)) {
    return 'MYSQL';
  }
  if (/\bSERIAL\b|\bBIGSERIAL\b|\b::\w+|\bDOUBLE\s+PRECISION\b|\bTIMESTAMPTZ\b|\bON\s+CONFLICT\b/i.test(sql)) {
    return 'POSTGRESQL';
  }
  if (/\bCREATE\s+TABLE\b|\bINSERT\s+INTO\b/i.test(sql)) {
    return 'SQLITE';
  }
  return 'UNKNOWN';
}

export function validateSqlSecurity(sql: string): { safe: boolean; violations: string[] } {
  const violations: string[] = [];
  for (const rule of DANGEROUS_SQL_PATTERNS) {
    if (rule.pattern.test(sql)) {
      violations.push(rule.reason);
    }
  }
  return {
    safe: violations.length === 0,
    violations,
  };
}

function normaliseDialectToSqlite(sql: string, dialect: DetectedDialect): {
  sqliteSql: string;
  warnings: string[];
} {
  const warnings: string[] = [];
  let out = sql;

  // Remove line comments cleanly
  out = out.replace(/\/\*[\s\S]*?\*\//g, '');

  if (dialect === 'MYSQL') {
    warnings.push('Converted MySQL backticks, AUTO_INCREMENT, and ENGINE clauses for isolated SQLite staging.');
    out = out
      .replace(/`([^`]+)`/g, '"$1"')
      .replace(/\bINT\s+AUTO_INCREMENT\b/gi, 'INTEGER')
      .replace(/\bAUTO_INCREMENT\b/gi, '')
      .replace(/\bENGINE\s*=\s*\w+[^;]*/gi, '')
      .replace(/\bLOCK\s+TABLES\b[^;]*;/gi, '')
      .replace(/\bUNLOCK\s+TABLES\b[^;]*;/gi, '')
      .replace(/\bSET\s+[^;]*;/gi, '')
      .replace(/\bINSERT\s+IGNORE\s+INTO\b/gi, 'INSERT OR IGNORE INTO')
      .replace(/\bTINYINT\s*\(\s*1\s*\)/gi, 'INTEGER')
      .replace(/\bENUM\s*\([^)]+\)/gi, 'TEXT');
  } else if (dialect === 'POSTGRESQL') {
    warnings.push('Converted PostgreSQL SERIAL, type casts (::type), and TIMESTAMPTZ clauses for isolated SQLite staging.');
    out = out
      .replace(/\b(?:BIG)?SERIAL\b/gi, 'INTEGER')
      .replace(/::[a-zA-Z_][\w\s[\]]*/g, '')
      .replace(/\bTIMESTAMPTZ\b/gi, 'TEXT')
      .replace(/\bTIMESTAMP\s+WITH\s+TIME\s+ZONE\b/gi, 'TEXT')
      .replace(/\bDOUBLE\s+PRECISION\b/gi, 'REAL')
      .replace(/\bBOOLEAN\b/gi, 'INTEGER')
      .replace(/\bTRUE\b/gi, '1')
      .replace(/\bFALSE\b/gi, '0')
      .replace(/\bSET\s+[^;]*;/gi, '')
      .replace(/\bON\s+CONFLICT\s+DO\s+NOTHING\b/gi, '');
  }

  return { sqliteSql: out, warnings };
}

function suggestCanonicalTable(tableName: string): string | null {
  const lower = tableName.toLowerCase();
  for (const [canonical, aliases] of Object.entries(TABLE_ALIASES)) {
    if (aliases.includes(lower)) return canonical;
  }
  return null;
}

function suggestColumnMap(canonicalTable: string | null, columns: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  if (!canonicalTable || !CANONICAL_COLUMNS[canonicalTable]) return map;
  const targets = CANONICAL_COLUMNS[canonicalTable];

  for (const col of columns) {
    const lower = col.toLowerCase();
    if (targets.includes(lower)) {
      map[col] = lower;
    } else if (COLUMN_SYNONYMS[lower] && targets.includes(COLUMN_SYNONYMS[lower])) {
      map[col] = COLUMN_SYNONYMS[lower];
    } else if (lower === 'name' && canonicalTable === 'restaurants') {
      map[col] = 'restaurant_name';
    } else if (lower === 'name' && canonicalTable === 'campuses') {
      map[col] = 'campus_name';
    }
  }
  return map;
}

export function stageSqlImport(rawSql: string, fileName: string): StageResult {
  const security = validateSqlSecurity(rawSql);
  const dialect = detectSqlDialect(rawSql);

  if (!security.safe) {
    return {
      stagingId: '',
      fileName,
      detectedDialect: dialect,
      tables: [],
      validationWarnings: security.violations,
      securityPassed: false,
      rejectedStatements: security.violations,
    };
  }

  const stagingDir = getStagingDir();
  fs.mkdirSync(stagingDir, { recursive: true });
  const stagingId = `stage_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const stagingDbPath = path.join(stagingDir, `${stagingId}.db`);

  const { sqliteSql, warnings } = normaliseDialectToSqlite(rawSql, dialect);
  const stageDb = new Database(stagingDbPath);

  try {
    stageDb.exec(sqliteSql);
  } catch (err: any) {
    stageDb.close();
    if (fs.existsSync(stagingDbPath)) fs.unlinkSync(stagingDbPath);
    throw new Error(`SQL staging failed (${dialect}): ${err.message}`);
  }

  const tableRows = stageDb
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)
    .all() as Array<{ name: string }>;

  const tables: StagedTableInfo[] = [];

  for (const { name } of tableRows) {
    const cols = stageDb.prepare(`PRAGMA table_info("${name.replace(/"/g, '""')}")`).all() as Array<{
      name: string;
      type: string;
      notnull: number;
      pk: number;
    }>;
    const countRow = stageDb
      .prepare(`SELECT COUNT(*) as c FROM "${name.replace(/"/g, '""')}"`)
      .get() as { c: number };

    const colInfos = cols.map((c) => {
      const nullRow = stageDb
        .prepare(
          `SELECT COUNT(*) as n FROM "${name.replace(/"/g, '""')}" WHERE "${c.name.replace(/"/g, '""')}" IS NULL`
        )
        .get() as { n: number };
      return {
        name: c.name,
        type: c.type || 'TEXT',
        notnull: Boolean(c.notnull),
        pk: Boolean(c.pk),
        nullCount: nullRow.n,
      };
    });

    const suggestedTable = suggestCanonicalTable(name);
    const suggestedColMap = suggestColumnMap(
      suggestedTable,
      colInfos.map((c) => c.name)
    );
    const tableWarnings: string[] = [];

    // Ambiguous semantic checks
    if (colInfos.some((c) => c.name.toLowerCase().includes('delivery_duration'))) {
      tableWarnings.push('Historical delivery duration detected — will NOT be presented as verified live ETA.');
    }
    if (colInfos.some((c) => c.name.toLowerCase() === 'total_amount') && suggestedTable === 'dishes') {
      tableWarnings.push('Column total_amount detected on dish-like table — verify it is item price, not order total.');
    }

    tables.push({
      tableName: name,
      rowCount: countRow.c,
      columns: colInfos,
      suggestedCanonicalTable: suggestedTable,
      suggestedColumnMap: suggestedColMap,
      warnings: tableWarnings,
    });
  }

  stageDb.close();

  return {
    stagingId,
    fileName,
    detectedDialect: dialect,
    tables,
    validationWarnings: warnings,
    securityPassed: true,
    rejectedStatements: [],
  };
}

export interface TableMappingInput {
  sourceTable: string;
  targetTable: string | null;
  columnMap: Record<string, string>; // sourceCol -> canonicalCol
}

export function promoteStagedImport(
  mainDb: Database.Database,
  stagingId: string,
  fileName: string,
  detectedDialect: DetectedDialect,
  mappings: TableMappingInput[],
  replaceExisting = false
): { importId: string; recordsImported: number; summary: Record<string, number> } {
  const safeId = stagingId.replace(/[^a-zA-Z0-9_]/g, '');
  const stagingDbPath = path.join(getStagingDir(), `${safeId}.db`);
  if (!fs.existsSync(stagingDbPath)) {
    throw new Error('Staging session expired or not found. Please re-upload the SQL file.');
  }

  const stageDb = new Database(stagingDbPath, { readonly: true });
  const summary: Record<string, number> = {};
  let totalImported = 0;

  // Order matters for FK integrity
  const promotionOrder = [
    'campuses',
    'customers',
    'restaurants',
    'dishes',
    'bites_media',
    'delivery_estimates',
    'orders',
    'order_items',
    'student_rewards',
  ];

  const orderedMappings = [...mappings]
    .filter((m) => m.targetTable && CANONICAL_COLUMNS[m.targetTable])
    .sort((a, b) => promotionOrder.indexOf(a.targetTable!) - promotionOrder.indexOf(b.targetTable!));

  const promoteTx = mainDb.transaction(() => {
    if (replaceExisting) {
      mainDb.pragma('foreign_keys = OFF');
      const clearTables = [
        'cart_items',
        'student_rewards',
        'campus_trends',
        'customer_preferences',
        'order_items',
        'orders',
        'delivery_estimates',
        'bites_media',
        'dishes',
        'restaurants',
        'customers',
        'campuses',
      ];
      for (const t of clearTables) {
        mainDb.prepare(`DELETE FROM ${t}`).run();
      }
      mainDb.pragma('foreign_keys = ON');
    }

    for (const map of orderedMappings) {
      const target = map.targetTable!;
      const allowedCols = new Set(CANONICAL_COLUMNS[target]);
      const validPairs = Object.entries(map.columnMap).filter(
        ([, targetCol]) => targetCol && allowedCols.has(targetCol)
      );
      if (validPairs.length === 0) continue;

      const sourceRows = stageDb
        .prepare(`SELECT * FROM "${map.sourceTable.replace(/"/g, '""')}"`)
        .all() as Record<string, any>[];

      const targetCols = validPairs.map(([, tc]) => tc);
      const placeholders = targetCols.map(() => '?').join(', ');
      const stmt = mainDb.prepare(
        `INSERT OR REPLACE INTO ${target} (${targetCols.join(', ')}) VALUES (${placeholders})`
      );

      let count = 0;
      for (const row of sourceRows) {
        const values = validPairs.map(([sc, tc]) => {
          let val = row[sc];
          // Normalise dietary values if mapped from boolean or string
          if (tc === 'dietary_type') {
            if (val === 1 || val === true || String(val).toLowerCase() === 'true') val = 'veg';
            else if (val === 0 || val === false || String(val).toLowerCase() === 'false') val = 'non-veg';
          }
          return val ?? null;
        });
        stmt.run(...values);
        count++;
      }

      summary[target] = (summary[target] ?? 0) + count;
      totalImported += count;
    }

    // Recompute derived tables (customer_preferences & campus_trends) if orders exist
    mainDb.prepare(`DELETE FROM customer_preferences`).run();
    mainDb.exec(`
      INSERT OR REPLACE INTO customer_preferences (customer_id, cuisine, preference_score, average_spend, preferred_order_time)
      SELECT
        o.customer_id,
        d.cuisine,
        ROUND(CAST(COUNT(*) AS REAL) / MAX(1, (SELECT COUNT(*) FROM orders o2 WHERE o2.customer_id = o.customer_id)), 3),
        ROUND(AVG(o.total_amount), 0),
        MAX(c.preferred_order_time)
      FROM orders o
      JOIN order_items oi ON oi.order_id = o.order_id
      JOIN dishes d ON d.dish_id = oi.dish_id
      LEFT JOIN customers c ON c.customer_id = o.customer_id
      GROUP BY o.customer_id, d.cuisine
    `);

    mainDb.prepare(`DELETE FROM campus_trends`).run();
    mainDb.exec(`
      INSERT OR REPLACE INTO campus_trends (campus_id, dish_id, restaurant_id, time_window, order_count, unique_customer_count, repeat_order_count, trend_score)
      SELECT
        o.campus_id,
        oi.dish_id,
        o.restaurant_id,
        'IMPORTED_HISTORICAL',
        SUM(oi.quantity),
        COUNT(DISTINCT o.customer_id),
        MAX(0, COUNT(*) - COUNT(DISTINCT o.customer_id)),
        ROUND(MIN(1.0, (SUM(oi.quantity) * 0.6 + COUNT(DISTINCT o.customer_id) * 1.5) / 25.0), 3)
      FROM orders o
      JOIN order_items oi ON oi.order_id = o.order_id
      GROUP BY o.campus_id, oi.dish_id, o.restaurant_id
    `);

    mainDb
      .prepare(`INSERT OR REPLACE INTO app_state (key, value) VALUES ('data_source_mode', 'SQL_IMPORTED')`)
      .run();
    mainDb
      .prepare(`INSERT OR REPLACE INTO app_state (key, value) VALUES ('data_source_label', ?)`)
      .run(`Imported SQL: ${fileName} (${detectedDialect})`);

    const importId = `IMP_${Date.now()}`;
    mainDb
      .prepare(
        `INSERT INTO import_history (import_id, file_name, detected_dialect, import_timestamp, import_status, records_imported, validation_errors, mapping_summary)
         VALUES (?, ?, ?, ?, 'PROMOTED', ?, '[]', ?)`
      )
      .run(importId, fileName, detectedDialect, new Date().toISOString(), totalImported, JSON.stringify(summary));

    return importId;
  });

  const importId = promoteTx();
  stageDb.close();
  if (fs.existsSync(stagingDbPath)) {
    fs.unlinkSync(stagingDbPath);
  }

  return { importId, recordsImported: totalImported, summary };
}
