import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { UPLOADS_DIR } from './db/client.ts';
import { ensureInitialSeed } from './db/seed.ts';
import { buildsRoutes } from './routes/builds.ts';
import { itemsRoutes } from './routes/items.ts';
import { libraryRoutes } from './routes/library.ts';
import { storesRoutes } from './routes/stores.ts';
import { uploadsRoutes } from './routes/uploads.ts';

ensureInitialSeed();

const app = new Hono();

app.get('/api/health', (c) => c.json({ ok: true, service: 'pcsistema-api' }));

app.route('/api/builds', buildsRoutes);
app.route('/api/items', itemsRoutes);
app.route('/api/stores', storesRoutes);
app.route('/api/library', libraryRoutes);
app.route('/api/uploads', uploadsRoutes);

// Serve locally saved component images
app.get('/uploads/:buildId/:filename', (c) => {
  const buildId = c.req.param('buildId').replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = path.basename(c.req.param('filename'));
  const filePath = path.join(UPLOADS_DIR, buildId, filename);

  if (!fs.existsSync(filePath)) {
    return c.json({ error: 'Imagen no encontrada' }, 404);
  }

  const ext = path.extname(filename).toLowerCase();
  const mime =
    ext === '.png'
      ? 'image/png'
      : ext === '.webp'
        ? 'image/webp'
        : 'image/jpeg';

  const data = fs.readFileSync(filePath);
  return new Response(data, {
    headers: {
      'Content-Type': mime,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
});

const port = Number(process.env.PORT || 3001);

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`[pcsistema-api] listening on http://localhost:${info.port}`);
  }
);
