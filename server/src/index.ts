import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { getDb } from './database/db.js';
import { seedDatabase } from './database/seed.js';
import { feedRoutes } from './routes/feedRoutes.js';
import { catalogRoutes } from './routes/catalogRoutes.js';
import { cartRoutes } from './routes/cartRoutes.js';
import { userRoutes } from './routes/userRoutes.js';
import { analyticsRoutes } from './routes/analyticsRoutes.js';
import { adminRoutes, getUploadsDir } from './routes/adminRoutes.js';
import { getProjectRoot, isServerlessRuntime } from './utils/paths.js';

let cachedApp: express.Express | null = null;

export function createApp() {
  if (cachedApp && isServerlessRuntime()) {
    return cachedApp;
  }

  const rootDir = getProjectRoot();
  const publicMediaDir = path.join(rootDir, 'public', 'media');
  const clientDistDir = path.join(rootDir, 'client', 'dist');

  const db = getDb();
  seedDatabase(db, false);

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  if (isServerlessRuntime()) {
    app.use('/media/uploads', express.static(getUploadsDir()));
  }
  app.use('/media', express.static(publicMediaDir));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'swiggy-bites-server',
      version: '3.0.0',
      runtime: isServerlessRuntime() ? 'vercel-serverless' : 'node-server',
    });
  });

  app.use('/api', feedRoutes);
  app.use('/api', catalogRoutes);
  app.use('/api', cartRoutes);
  app.use('/api', userRoutes);
  app.use('/api', analyticsRoutes);
  app.use('/api/admin', adminRoutes);

  if (!isServerlessRuntime() && fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/media')) return next();
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[Server Error]', err);
    res.status(500).json({ error: err?.message || 'Internal Server Error' });
  });

  if (isServerlessRuntime()) {
    cachedApp = app;
  }

  return app;
}

if (process.env.NODE_ENV !== 'test' && !isServerlessRuntime()) {
  const port = Number(process.env.PORT || 4000);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Swiggy Bites API running on http://localhost:${port}`);
  });
}
