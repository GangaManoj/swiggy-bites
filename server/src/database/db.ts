import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { getWritableDataDir, isServerlessRuntime } from '../utils/paths.js';

let dbInstance: Database.Database | null = null;

export function getDbPath(): string {
  if (process.env.DATABASE_PATH) {
    return process.env.DATABASE_PATH === ':memory:'
      ? ':memory:'
      : path.resolve(process.env.DATABASE_PATH);
  }
  return path.join(getWritableDataDir(), 'swiggy_bites.db');
}

export function getDb(): Database.Database {
  if (!dbInstance) {
    const dbPath = getDbPath();
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    dbInstance = new Database(dbPath);
    dbInstance.pragma(isServerlessRuntime() ? 'journal_mode = DELETE' : 'journal_mode = WAL');
    dbInstance.pragma('foreign_keys = ON');
    initializeSchema(dbInstance);
  }
  return dbInstance;
}

export function createTestDb(filePath = ':memory:'): Database.Database {
  const db = new Database(filePath);
  db.pragma('foreign_keys = ON');
  initializeSchema(db);
  return db;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function initializeSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS campuses (
      campus_id TEXT PRIMARY KEY,
      campus_name TEXT NOT NULL,
      city TEXT NOT NULL,
      delivery_zone TEXT NOT NULL,
      student_population INTEGER
    );

    CREATE TABLE IF NOT EXISTS customers (
      customer_id TEXT PRIMARY KEY,
      campus_id TEXT NOT NULL,
      anonymous_display_label TEXT NOT NULL,
      customer_segment TEXT,
      dietary_preference TEXT,
      budget_preference REAL,
      preferred_cuisines TEXT,
      preferred_order_time TEXT,
      student_reward_eligible INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (campus_id) REFERENCES campuses(campus_id)
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      restaurant_id TEXT PRIMARY KEY,
      restaurant_name TEXT NOT NULL,
      cuisine TEXT NOT NULL,
      rating REAL,
      delivery_zone TEXT NOT NULL,
      opening_time TEXT,
      closing_time TEXT,
      is_open INTEGER NOT NULL DEFAULT 1,
      accepts_orders INTEGER NOT NULL DEFAULT 1,
      image_url TEXT,
      cost_for_two INTEGER,
      distance_km REAL,
      dineout_available INTEGER NOT NULL DEFAULT 0,
      dineout_offer TEXT
    );

    CREATE TABLE IF NOT EXISTS dishes (
      dish_id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL,
      dish_name TEXT NOT NULL,
      description TEXT,
      category TEXT,
      cuisine TEXT NOT NULL,
      price REAL NOT NULL,
      original_price REAL,
      image_url TEXT,
      dietary_type TEXT NOT NULL DEFAULT 'veg',
      availability INTEGER NOT NULL DEFAULT 1,
      spice_level TEXT,
      protein_estimate REAL,
      serves INTEGER DEFAULT 1,
      requires_customisation INTEGER NOT NULL DEFAULT 0,
      customisation_schema TEXT,
      is_sweet INTEGER NOT NULL DEFAULT 0,
      is_late_night INTEGER NOT NULL DEFAULT 0,
      rating REAL,
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id)
    );

    CREATE TABLE IF NOT EXISTS bites_media (
      bite_id TEXT PRIMARY KEY,
      dish_id TEXT NOT NULL,
      restaurant_id TEXT NOT NULL,
      media_type TEXT NOT NULL CHECK(media_type IN ('video', 'image')),
      video_url TEXT,
      poster_url TEXT,
      duration_seconds INTEGER,
      aspect_ratio TEXT DEFAULT '9:16',
      caption TEXT,
      source TEXT,
      content_owner TEXT,
      rights_status TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      is_dineout INTEGER NOT NULL DEFAULT 0,
      tagged_dish_ids TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (dish_id) REFERENCES dishes(dish_id),
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id)
    );

    CREATE TABLE IF NOT EXISTS delivery_estimates (
      estimate_id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL,
      campus_id TEXT NOT NULL,
      estimated_delivery_minutes INTEGER,
      estimated_delivery_fee REAL,
      distance_km REAL,
      estimate_timestamp TEXT NOT NULL,
      source TEXT NOT NULL,
      sample_size INTEGER DEFAULT 0,
      time_segment TEXT DEFAULT 'ALL',
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id),
      FOREIGN KEY (campus_id) REFERENCES campuses(campus_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      order_id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      restaurant_id TEXT NOT NULL,
      campus_id TEXT NOT NULL,
      order_timestamp TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount REAL NOT NULL DEFAULT 0,
      tax REAL NOT NULL DEFAULT 0,
      delivery_fee REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      order_status TEXT NOT NULL,
      actual_delivery_duration INTEGER,
      is_demo INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id),
      FOREIGN KEY (campus_id) REFERENCES campuses(campus_id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      order_item_id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      dish_id TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      final_price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(order_id),
      FOREIGN KEY (dish_id) REFERENCES dishes(dish_id)
    );

    CREATE TABLE IF NOT EXISTS customer_preferences (
      customer_id TEXT NOT NULL,
      cuisine TEXT NOT NULL,
      preference_score REAL NOT NULL,
      average_spend REAL,
      preferred_order_time TEXT,
      PRIMARY KEY (customer_id, cuisine),
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
    );

    CREATE TABLE IF NOT EXISTS campus_trends (
      campus_id TEXT NOT NULL,
      dish_id TEXT NOT NULL,
      restaurant_id TEXT NOT NULL,
      time_window TEXT NOT NULL DEFAULT 'LAST_30D_HISTORICAL',
      order_count INTEGER NOT NULL DEFAULT 0,
      unique_customer_count INTEGER NOT NULL DEFAULT 0,
      repeat_order_count INTEGER NOT NULL DEFAULT 0,
      trend_score REAL NOT NULL DEFAULT 0,
      PRIMARY KEY (campus_id, dish_id, time_window),
      FOREIGN KEY (campus_id) REFERENCES campuses(campus_id),
      FOREIGN KEY (dish_id) REFERENCES dishes(dish_id),
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id)
    );

    CREATE TABLE IF NOT EXISTS student_rewards (
      reward_id TEXT PRIMARY KEY,
      customer_id TEXT,
      restaurant_id TEXT,
      dish_id TEXT,
      discount_type TEXT NOT NULL CHECK(discount_type IN ('FLAT', 'PERCENT')),
      discount_value REAL NOT NULL,
      eligibility TEXT NOT NULL,
      valid_from TEXT,
      valid_until TEXT,
      label TEXT
    );

    CREATE TABLE IF NOT EXISTS user_interactions (
      interaction_id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      customer_id TEXT,
      dish_id TEXT,
      bite_id TEXT,
      restaurant_id TEXT,
      event_type TEXT NOT NULL,
      event_timestamp TEXT NOT NULL,
      discovery_mode TEXT NOT NULL,
      active_filters TEXT,
      metadata_json TEXT
    );

    CREATE TABLE IF NOT EXISTS import_history (
      import_id TEXT PRIMARY KEY,
      file_name TEXT NOT NULL,
      detected_dialect TEXT NOT NULL,
      import_timestamp TEXT NOT NULL,
      import_status TEXT NOT NULL,
      records_imported INTEGER NOT NULL DEFAULT 0,
      validation_errors TEXT,
      mapping_summary TEXT
    );

    CREATE TABLE IF NOT EXISTS saved_bites (
      customer_id TEXT NOT NULL,
      bite_id TEXT NOT NULL,
      dish_id TEXT NOT NULL,
      saved_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (customer_id, bite_id)
    );

    CREATE TABLE IF NOT EXISTS dismissed_items (
      customer_id TEXT NOT NULL,
      bite_id TEXT,
      dish_id TEXT,
      restaurant_id TEXT,
      reason TEXT NOT NULL,
      dismissed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      cart_item_id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      dish_id TEXT NOT NULL,
      restaurant_id TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      selected_options_json TEXT,
      unit_price REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (dish_id) REFERENCES dishes(dish_id),
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id)
    );

    CREATE TABLE IF NOT EXISTS moderation_reports (
      report_id TEXT PRIMARY KEY,
      bite_id TEXT NOT NULL,
      customer_id TEXT,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_state (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_dishes_restaurant ON dishes(restaurant_id);
    CREATE INDEX IF NOT EXISTS idx_bites_dish ON bites_media(dish_id);
    CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_orders_campus ON orders(campus_id);
    CREATE INDEX IF NOT EXISTS idx_interactions_session ON user_interactions(session_id);
  `);
}
