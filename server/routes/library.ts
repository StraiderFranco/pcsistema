import { Hono } from 'hono';
import { sqlite } from '../db/client.ts';
import { mapLibraryRow, type LibraryRow } from '../db/mappers.ts';

export const libraryRoutes = new Hono();

libraryRoutes.get('/', (c) => {
  const slotKey = c.req.query('slotKey');
  const rows = (
    slotKey
      ? sqlite
          .prepare('SELECT * FROM component_library WHERE slot_key = ? ORDER BY created_at DESC')
          .all(slotKey)
      : sqlite
          .prepare('SELECT * FROM component_library ORDER BY created_at DESC')
          .all()
  ) as unknown as LibraryRow[];

  return c.json({ items: rows.map(mapLibraryRow) });
});

libraryRoutes.delete('/:id', (c) => {
  const id = c.req.param('id');
  sqlite.prepare('DELETE FROM component_library WHERE id = ?').run(id);
  return c.json({ ok: true });
});
