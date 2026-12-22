-- Swiggy Bites V3.0 — Sample External Campus SQL Dataset (SQLite/PostgreSQL compatible)
-- Can be uploaded in /admin/data (Data Control Centre) to test SQL staging, schema mapping & promotion.

CREATE TABLE IF NOT EXISTS campuses (
  campus_id TEXT PRIMARY KEY,
  campus_name TEXT NOT NULL,
  city TEXT NOT NULL,
  delivery_zone TEXT NOT NULL,
  student_population INTEGER
);

INSERT OR IGNORE INTO campuses VALUES
  ('CAMP_EXT_01', 'IIT Powai South Hostel', 'Mumbai', 'ZONE_POWAI', 6400);

CREATE TABLE IF NOT EXISTS vendors (
  vendor_id TEXT PRIMARY KEY,
  vendor_name TEXT NOT NULL,
  cuisine TEXT NOT NULL,
  rating REAL,
  delivery_zone TEXT NOT NULL,
  is_open INTEGER,
  accepts_orders INTEGER,
  image_url TEXT
);

INSERT OR IGNORE INTO vendors VALUES
  ('REST_EXT_01', 'Midnight Shawarma & Kebabs', 'Lebanese & Rolls', 4.6, 'ZONE_POWAI', 1, 1, '/media/dishes/chicken-tikka-roll.jpg');

CREATE TABLE IF NOT EXISTS menu_items (
  item_id TEXT PRIMARY KEY,
  vendor_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  cuisine TEXT NOT NULL,
  item_price REAL NOT NULL,
  original_price REAL,
  image_url TEXT,
  veg_flag TEXT NOT NULL,
  in_stock INTEGER NOT NULL,
  spice_level TEXT,
  protein_estimate REAL,
  serves INTEGER,
  is_late_night INTEGER
);

INSERT OR IGNORE INTO menu_items VALUES
  ('DISH_EXT_01', 'REST_EXT_01', 'Imported Chicken Shawarma Roll', 'Garlic toum, pickled turnips & smoky rotisserie chicken wrapped in warm rumali roti.', 'Rolls', 'Rolls', 135, 165, '/media/dishes/chicken-tikka-roll.jpg', 'non-veg', 1, 'medium', 25, 1, 1);

CREATE TABLE IF NOT EXISTS videos (
  bite_id TEXT PRIMARY KEY,
  dish_id TEXT NOT NULL,
  restaurant_id TEXT NOT NULL,
  media_type TEXT NOT NULL,
  video_url TEXT,
  poster_url TEXT,
  caption TEXT,
  active INTEGER NOT NULL,
  source TEXT
);

INSERT OR IGNORE INTO videos VALUES
  ('BITE_EXT_01', 'DISH_EXT_01', 'REST_EXT_01', 'image', NULL, '/media/dishes/chicken-tikka-roll.jpg', 'Imported SQL Bite: Midnight Chicken Shawarma Roll', 1, 'external_sql_import');
