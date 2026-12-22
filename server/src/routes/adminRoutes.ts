import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { getDb } from '../database/db.js';
import { SwiggyIntegrationAdapter } from '../mcp/mcpAdapter.js';
import { stageSqlImport, promoteStagedImport, DetectedDialect } from '../import/sqlImporter.js';
import { getProjectRoot, getWritableDataDir, isServerlessRuntime } from '../utils/paths.js';

export const adminRoutes = Router();

export function getUploadsDir(): string {
  if (isServerlessRuntime()) {
    return path.join(getWritableDataDir(), 'uploads');
  }
  return path.join(getProjectRoot(), 'public', 'media', 'uploads');
}

const mediaStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = getUploadsDir();
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    const safeName = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
    cb(null, safeName);
  },
});

const uploadMedia = multer({
  storage: mediaStorage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

const uploadSql = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

adminRoutes.get('/status', (req, res) => {
  const db = getDb();
  const adapter = new SwiggyIntegrationAdapter(db);
  const mcpReport = adapter.getStatus();

  const count = (table: string) =>
    (db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get() as { c: number }).c;

  const videoBitesCount = (
    db.prepare(`SELECT COUNT(*) as c FROM bites_media WHERE media_type = 'video' AND active = 1`).get() as { c: number }
  ).c;
  const imageBitesCount = (
    db.prepare(`SELECT COUNT(*) as c FROM bites_media WHERE media_type = 'image' AND active = 1`).get() as { c: number }
  ).c;
  const liveEtaCount = (
    db.prepare(`SELECT COUNT(*) as c FROM delivery_estimates WHERE source = 'LIVE_ETA'`).get() as { c: number }
  ).c;
  const histOrderCount = (
    db.prepare(`SELECT COUNT(*) as c FROM orders WHERE is_demo = 0`).get() as { c: number }
  ).c;

  const isSeedMode = mcpReport.dataSourceMode === 'DEMO_MODE';

  const availabilityMatrix = [
    {
      domain: 'Customer Profiles',
      status: count('customers') > 0 ? (isSeedMode ? 'Simulated' : 'Available') : 'Missing',
      details: `${count('customers')} anonymised student profiles`,
    },
    {
      domain: 'Order History',
      status: histOrderCount > 0 ? (isSeedMode ? 'Simulated' : 'Available') : 'Missing',
      details: `${histOrderCount} historical orders`,
    },
    {
      domain: 'Restaurant Data',
      status: count('restaurants') > 0 ? (isSeedMode ? 'Simulated' : 'Available') : 'Missing',
      details: `${count('restaurants')} restaurant records`,
    },
    {
      domain: 'Menu & Dish Prices',
      status: count('dishes') > 0 ? (isSeedMode ? 'Simulated' : 'Available') : 'Missing',
      details: `${count('dishes')} dishes with prices`,
    },
    {
      domain: 'Video Assets (.mp4/.webm)',
      status: videoBitesCount > 0 ? 'Available' : 'Missing',
      details:
        videoBitesCount > 0
          ? `${videoBitesCount} uploaded video asset(s) active`
          : '0 video files yet — using food photo fallbacks (upload .mp4 in Media Manager)',
    },
    {
      domain: 'Food Images',
      status: imageBitesCount > 0 ? 'Available' : 'Missing',
      details: `${imageBitesCount} food image/poster assets mapped`,
    },
    {
      domain: 'Historical Delivery',
      status: count('delivery_estimates') > 0 ? 'Derivable' : 'Missing',
      details: 'Median delivery duration derived from historical orders',
    },
    {
      domain: 'Live Swiggy ETA',
      status: liveEtaCount > 0 ? 'Available' : 'Missing',
      details: 'Live Swiggy logistics API/MCP not connected',
    },
    {
      domain: 'Campus Trends',
      status: count('campus_trends') > 0 ? 'Derivable' : 'Missing',
      details: `${count('campus_trends')} aggregated dish-campus trends`,
    },
    {
      domain: 'Student Rewards',
      status: count('student_rewards') > 0 ? (isSeedMode ? 'Simulated' : 'Available') : 'Missing',
      details: `${count('student_rewards')} reward rules (clearly labelled simulated in demo)`,
    },
  ];

  const importHistory = db
    .prepare(`SELECT * FROM import_history ORDER BY import_timestamp DESC LIMIT 20`)
    .all();

  res.json({
    mcp: mcpReport,
    availabilityMatrix,
    importHistory,
  });
});

adminRoutes.get('/schema', (req, res) => {
  const db = getDb();
  const tables = db
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`)
    .all() as Array<{ name: string }>;

  const schema = tables.map(({ name }) => {
    const cols = db.prepare(`PRAGMA table_info("${name}")`).all() as any[];
    const countRow = db.prepare(`SELECT COUNT(*) as c FROM "${name}"`).get() as { c: number };
    return {
      tableName: name,
      rowCount: countRow.c,
      columns: cols.map((c) => ({ name: c.name, type: c.type, pk: Boolean(c.pk) })),
    };
  });

  res.json({ tables: schema });
});

adminRoutes.post('/sql/stage', uploadSql.single('sqlFile'), (req, res) => {
  try {
    const rawSql = req.file ? req.file.buffer.toString('utf-8') : String(req.body?.sqlText || '');
    const fileName = req.file?.originalname || req.body?.fileName || 'pasted_query.sql';

    if (!rawSql.trim()) {
      return res.status(400).json({ error: 'No SQL content provided.' });
    }

    const result = stageSqlImport(rawSql, fileName);
    if (!result.securityPassed) {
      return res.status(400).json({
        error: 'SQL rejected by security filter',
        ...result,
      });
    }
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to stage SQL file' });
  }
});

adminRoutes.post('/sql/confirm', (req, res) => {
  try {
    const { stagingId, fileName, detectedDialect, mappings, replaceExisting } = req.body;
    if (!stagingId || !Array.isArray(mappings)) {
      return res.status(400).json({ error: 'stagingId and mappings array are required' });
    }
    const db = getDb();
    const result = promoteStagedImport(
      db,
      stagingId,
      fileName || 'uploaded.sql',
      (detectedDialect || 'SQLITE') as DetectedDialect,
      mappings,
      Boolean(replaceExisting)
    );
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to promote staged import' });
  }
});

adminRoutes.get('/media', (req, res) => {
  const db = getDb();
  const bites = db
    .prepare(
      `SELECT b.*, d.dish_name, d.price, r.restaurant_name
       FROM bites_media b
       JOIN dishes d ON d.dish_id = b.dish_id
       JOIN restaurants r ON r.restaurant_id = b.restaurant_id
       ORDER BY b.created_at DESC`
    )
    .all();

  const dishes = db
    .prepare(
      `SELECT d.dish_id, d.dish_name, d.restaurant_id, d.price, r.restaurant_name
       FROM dishes d JOIN restaurants r ON r.restaurant_id = d.restaurant_id
       ORDER BY d.dish_name ASC`
    )
    .all();

  const restaurants = db
    .prepare(`SELECT restaurant_id, restaurant_name FROM restaurants ORDER BY restaurant_name ASC`)
    .all();

  res.json({ bites, dishes, restaurants });
});

adminRoutes.post(
  '/media/upload',
  uploadMedia.fields([
    { name: 'video', maxCount: 1 },
    { name: 'poster', maxCount: 1 },
  ]),
  (req, res) => {
    const db = getDb();
    const files = req.files as Record<string, Express.Multer.File[]> | undefined;
    const videoFile = files?.video?.[0];
    const posterFile = files?.poster?.[0];

    const dishId = req.body?.dishId;
    const restaurantId = req.body?.restaurantId;
    const caption = req.body?.caption || '';
    const remoteVideoUrl = req.body?.remoteVideoUrl?.trim() || null;
    const remotePosterUrl = req.body?.remotePosterUrl?.trim() || null;

    if (!dishId || !restaurantId) {
      return res.status(400).json({ error: 'dishId and restaurantId are required' });
    }

    const videoUrl = videoFile ? `/media/uploads/${videoFile.filename}` : remoteVideoUrl;
    const posterUrl = posterFile ? `/media/uploads/${posterFile.filename}` : remotePosterUrl;

    if (!videoUrl && !posterUrl) {
      return res.status(400).json({ error: 'Upload a video file, poster image, or provide an authorised media URL.' });
    }

    const mediaType = videoUrl ? 'video' : 'image';
    const biteId = `BITE_ADM_${Date.now()}`;

    db.prepare(
      `INSERT INTO bites_media (
        bite_id, dish_id, restaurant_id, media_type, video_url, poster_url,
        duration_seconds, aspect_ratio, caption, source, content_owner, rights_status,
        active, is_dineout, tagged_dish_ids
      ) VALUES (?, ?, ?, ?, ?, ?, 10, '9:16', ?, 'admin_media_manager', 'Administrator Upload', 'authorised', 1, 0, ?)`
    ).run(biteId, dishId, restaurantId, mediaType, videoUrl, posterUrl || '/media/dishes/chicken-tikka-roll.jpg', caption, JSON.stringify([dishId]));

    const created = db.prepare(`SELECT * FROM bites_media WHERE bite_id = ?`).get(biteId);
    res.json({ success: true, bite: created });
  }
);

adminRoutes.patch('/media/:biteId', (req, res) => {
  const db = getDb();
  const { active, caption } = req.body;
  if (typeof active === 'boolean') {
    db.prepare(`UPDATE bites_media SET active = ? WHERE bite_id = ?`).run(active ? 1 : 0, req.params.biteId);
  }
  if (typeof caption === 'string') {
    db.prepare(`UPDATE bites_media SET caption = ? WHERE bite_id = ?`).run(caption, req.params.biteId);
  }
  const updated = db.prepare(`SELECT * FROM bites_media WHERE bite_id = ?`).get(req.params.biteId);
  res.json({ bite: updated });
});
