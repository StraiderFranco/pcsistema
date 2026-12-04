import { Hono } from 'hono';
import { createStoreSchema } from '../../shared/schemas.ts';
import { sqlite } from '../db/client.ts';
import { mapStoreRow, type StoreRow } from '../db/mappers.ts';
import { newId } from '../utils/ids.ts';

export const storesRoutes = new Hono();

storesRoutes.get('/', (c) => {
  const rows = sqlite
    .prepare('SELECT * FROM stores ORDER BY name ASC')
    .all() as unknown as StoreRow[];
  return c.json({ stores: rows.map(mapStoreRow) });
});

storesRoutes.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = createStoreSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Datos inválidos', details: parsed.error.flatten() }, 400);
  }

  const now = Date.now();
  const id = newId();
  sqlite
    .prepare(
      `INSERT INTO stores (id, name, type, website_url, location_notes, color_hex, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      parsed.data.name,
      parsed.data.type,
      parsed.data.websiteUrl || null,
      parsed.data.locationNotes || null,
      parsed.data.colorHex,
      now
    );

  const created = sqlite
    .prepare('SELECT * FROM stores WHERE id = ?')
    .get(id) as unknown as StoreRow;
  return c.json({ store: mapStoreRow(created) }, 201);
});

storesRoutes.delete('/:id', (c) => {
  const id = c.req.param('id');
  const existing = sqlite.prepare('SELECT id FROM stores WHERE id = ?').get(id);
  if (!existing) return c.json({ error: 'Tienda no encontrada' }, 404);

  sqlite.prepare('DELETE FROM stores WHERE id = ?').run(id);
  return c.json({ ok: true });
});
