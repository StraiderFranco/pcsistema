import { Hono } from 'hono';
import { z } from 'zod';
import { updateBuildItemSchema } from '../../shared/schemas.ts';
import { sqlite } from '../db/client.ts';
import {
  mapBuildItemRow,
  type BuildItemRow,
  type BuildRow,
  type LibraryRow,
} from '../db/mappers.ts';
import { newId } from '../utils/ids.ts';

export const itemsRoutes = new Hono();

itemsRoutes.patch('/:id', async (c) => {
  const id = c.req.param('id');
  const existing = sqlite
    .prepare('SELECT * FROM build_items WHERE id = ?')
    .get(id) as unknown as BuildItemRow | undefined;
  if (!existing) return c.json({ error: 'Componente no encontrado' }, 404);

  const body = await c.req.json();
  const parsed = updateBuildItemSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Datos inválidos', details: parsed.error.flatten() }, 400);
  }

  const { saveToLibrary, ...d } = parsed.data;
  const now = Date.now();

  sqlite
    .prepare(
      `UPDATE build_items SET
        label = ?,
        is_required = ?,
        status = ?,
        product_name = ?,
        brand = ?,
        specs_summary = ?,
        unit_price_cents = ?,
        quantity = ?,
        shipping_cents = ?,
        store_id = ?,
        store_custom_name = ?,
        product_url = ?,
        image_path = ?,
        notes = ?,
        updated_at = ?
       WHERE id = ?`
    )
    .run(
      d.label ?? existing.label,
      d.isRequired !== undefined ? (d.isRequired ? 1 : 0) : existing.is_required,
      d.status ?? existing.status,
      d.productName !== undefined ? d.productName : existing.product_name,
      d.brand !== undefined ? d.brand : existing.brand,
      d.specsSummary !== undefined ? d.specsSummary : existing.specs_summary,
      d.unitPriceCents !== undefined ? d.unitPriceCents : existing.unit_price_cents,
      d.quantity !== undefined ? d.quantity : existing.quantity,
      d.shippingCents !== undefined ? d.shippingCents : existing.shipping_cents,
      d.storeId !== undefined ? d.storeId : existing.store_id,
      d.storeCustomName !== undefined ? d.storeCustomName : existing.store_custom_name,
      d.productUrl !== undefined ? d.productUrl : existing.product_url,
      d.imagePath !== undefined ? d.imagePath : existing.image_path,
      d.notes !== undefined ? d.notes : existing.notes,
      now,
      id
    );

  sqlite
    .prepare('UPDATE builds SET updated_at = ? WHERE id = ?')
    .run(now, existing.build_id);

  const updated = sqlite
    .prepare('SELECT * FROM build_items WHERE id = ?')
    .get(id) as unknown as BuildItemRow;

  if (saveToLibrary && updated.product_name && updated.product_name.trim().length > 0) {
    const build = sqlite
      .prepare('SELECT tier FROM builds WHERE id = ?')
      .get(existing.build_id) as unknown as Pick<BuildRow, 'tier'> | undefined;

    sqlite
      .prepare(
        `INSERT INTO component_library (id, slot_key, default_tier, product_name, brand, specs_summary, last_price_cents, store_id, store_custom_name, product_url, image_path, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        newId(),
        updated.slot_key,
        build?.tier ?? 'mid',
        updated.product_name,
        updated.brand,
        updated.specs_summary,
        updated.unit_price_cents,
        updated.store_id,
        updated.store_custom_name,
        updated.product_url,
        updated.image_path,
        now
      );
  }

  return c.json({ item: mapBuildItemRow(updated) });
});

itemsRoutes.post('/:id/apply-library', async (c) => {
  const id = c.req.param('id');
  const existing = sqlite
    .prepare('SELECT * FROM build_items WHERE id = ?')
    .get(id) as unknown as BuildItemRow | undefined;
  if (!existing) return c.json({ error: 'Componente no encontrado' }, 404);

  const body = await c.req.json();
  const schema = z.object({ libraryId: z.string().min(1) });
  const parsed = schema.safeParse(body);
  if (!parsed.success) return c.json({ error: 'libraryId requerido' }, 400);

  const libItem = sqlite
    .prepare('SELECT * FROM component_library WHERE id = ?')
    .get(parsed.data.libraryId) as unknown as LibraryRow | undefined;
  if (!libItem) return c.json({ error: 'Pieza de biblioteca no encontrada' }, 404);

  const now = Date.now();
  sqlite
    .prepare(
      `UPDATE build_items SET
        status = 'quoted',
        product_name = ?,
        brand = ?,
        specs_summary = ?,
        unit_price_cents = ?,
        store_id = ?,
        store_custom_name = ?,
        product_url = ?,
        image_path = ?,
        updated_at = ?
       WHERE id = ?`
    )
    .run(
      libItem.product_name,
      libItem.brand,
      libItem.specs_summary,
      libItem.last_price_cents,
      libItem.store_id,
      libItem.store_custom_name,
      libItem.product_url,
      libItem.image_path,
      now,
      id
    );

  sqlite
    .prepare('UPDATE builds SET updated_at = ? WHERE id = ?')
    .run(now, existing.build_id);

  const updated = sqlite
    .prepare('SELECT * FROM build_items WHERE id = ?')
    .get(id) as unknown as BuildItemRow;
  return c.json({ item: mapBuildItemRow(updated) });
});

itemsRoutes.delete('/:id', (c) => {
  const id = c.req.param('id');
  const existing = sqlite
    .prepare('SELECT * FROM build_items WHERE id = ?')
    .get(id) as unknown as BuildItemRow | undefined;
  if (!existing) return c.json({ error: 'Componente no encontrado' }, 404);

  const now = Date.now();
  if (existing.slot_key.startsWith('custom_')) {
    sqlite.prepare('DELETE FROM build_items WHERE id = ?').run(id);
  } else {
    sqlite
      .prepare(
        `UPDATE build_items SET
          status = 'missing',
          product_name = NULL,
          brand = NULL,
          specs_summary = NULL,
          unit_price_cents = 0,
          quantity = 1,
          shipping_cents = 0,
          store_id = NULL,
          store_custom_name = NULL,
          product_url = NULL,
          image_path = NULL,
          notes = NULL,
          updated_at = ?
         WHERE id = ?`
      )
      .run(now, id);
  }

  sqlite
    .prepare('UPDATE builds SET updated_at = ? WHERE id = ?')
    .run(now, existing.build_id);

  return c.json({ ok: true });
});
