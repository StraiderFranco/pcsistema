import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { CATALOG_SLOTS } from '../../shared/catalog.ts';
import {
  createBuildSchema,
  createCustomItemSchema,
  updateBuildSchema,
  type BuildDTO,
  type StoreDTO,
} from '../../shared/schemas.ts';
import { runInTransaction, sqlite, UPLOADS_DIR } from '../db/client.ts';
import {
  mapBuildItemRow,
  mapBuildRow,
  mapStoreRow,
  type BuildItemRow,
  type BuildRow,
  type StoreRow,
} from '../db/mappers.ts';
import { formatQuoteCode, newId } from '../utils/ids.ts';
import { computeBuildSummary } from '../utils/summary.ts';

export const buildsRoutes = new Hono();

function hydrateBuild(buildRow: BuildRow): BuildDTO {
  const storeRows = sqlite.prepare('SELECT * FROM stores').all() as unknown as StoreRow[];
  const storeById = new Map<string, StoreDTO>(
    storeRows.map((row) => [row.id, mapStoreRow(row)])
  );

  const itemRows = sqlite
    .prepare('SELECT * FROM build_items WHERE build_id = ? ORDER BY sort_order ASC')
    .all(buildRow.id) as unknown as BuildItemRow[];

  const items = itemRows.map((row) =>
    mapBuildItemRow(row, row.store_id ? storeById.get(row.store_id) ?? null : null)
  );

  return {
    ...mapBuildRow(buildRow),
    items,
    summary: computeBuildSummary(items, buildRow.scope),
  };
}

function generateNextQuoteCode(): string {
  const year = new Date().getFullYear();
  const prefix = `COT-${year}-`;
  const rows = sqlite
    .prepare('SELECT quote_code FROM builds WHERE quote_code LIKE ?')
    .all(`${prefix}%`) as Array<{ quote_code: string }>;

  let maxSeq = 0;
  for (const r of rows) {
    const seq = Number.parseInt(r.quote_code.slice(prefix.length), 10);
    if (!Number.isNaN(seq) && seq > maxSeq) maxSeq = seq;
  }
  return formatQuoteCode(year, maxSeq + 1);
}

buildsRoutes.get('/', (c) => {
  const rows = sqlite
    .prepare('SELECT * FROM builds ORDER BY updated_at DESC')
    .all() as unknown as BuildRow[];

  const result = rows.map((row) => {
    const hydrated = hydrateBuild(row);
    return {
      ...hydrated,
      items: undefined,
    };
  });

  return c.json({ builds: result });
});

buildsRoutes.get('/:id', (c) => {
  const id = c.req.param('id');
  const row = sqlite
    .prepare('SELECT * FROM builds WHERE id = ?')
    .get(id) as unknown as BuildRow | undefined;
  if (!row) return c.json({ error: 'Armado no encontrado' }, 404);
  return c.json({ build: hydrateBuild(row) });
});

buildsRoutes.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = createBuildSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Datos inválidos', details: parsed.error.flatten() }, 400);
  }

  const now = Date.now();
  const buildId = newId();
  const quoteCode = generateNextQuoteCode();
  const data = parsed.data;

  runInTransaction(() => {
    sqlite
      .prepare(
        `INSERT INTO builds (id, quote_code, name, client_name, tier, scope, currency, budget_cents, notes, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`
      )
      .run(
        buildId,
        quoteCode,
        data.name,
        data.clientName ?? null,
        data.tier,
        data.scope,
        data.currency,
        data.budgetCents ?? null,
        data.notes ?? null,
        now,
        now
      );

    const insertItem = sqlite.prepare(
      `INSERT INTO build_items (id, build_id, store_id, slot_key, section, label, sort_order, is_required, status, unit_price_cents, quantity, shipping_cents, updated_at)
       VALUES (?, ?, NULL, ?, ?, ?, ?, ?, 'missing', 0, 1, 0, ?)`
    );

    for (const slot of CATALOG_SLOTS) {
      insertItem.run(
        newId(),
        buildId,
        slot.slotKey,
        slot.section,
        slot.label,
        slot.sortOrder,
        slot.requiredByTier[data.tier] ? 1 : 0,
        now
      );
    }
  });

  const created = sqlite
    .prepare('SELECT * FROM builds WHERE id = ?')
    .get(buildId) as unknown as BuildRow;
  return c.json({ build: hydrateBuild(created) }, 201);
});

buildsRoutes.patch('/:id', async (c) => {
  const id = c.req.param('id');
  const existing = sqlite
    .prepare('SELECT * FROM builds WHERE id = ?')
    .get(id) as unknown as BuildRow | undefined;
  if (!existing) return c.json({ error: 'Armado no encontrado' }, 404);

  const body = await c.req.json();
  const parsed = updateBuildSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Datos inválidos', details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const now = Date.now();

  runInTransaction(() => {
    sqlite
      .prepare(
        `UPDATE builds SET
          name = ?,
          client_name = ?,
          tier = ?,
          scope = ?,
          currency = ?,
          budget_cents = ?,
          notes = ?,
          status = ?,
          updated_at = ?
         WHERE id = ?`
      )
      .run(
        d.name ?? existing.name,
        d.clientName !== undefined ? d.clientName : existing.client_name,
        d.tier ?? existing.tier,
        d.scope ?? existing.scope,
        d.currency ?? existing.currency,
        d.budgetCents !== undefined ? d.budgetCents : existing.budget_cents,
        d.notes !== undefined ? d.notes : existing.notes,
        d.status ?? existing.status,
        now,
        id
      );

    if (d.tier && d.tier !== existing.tier) {
      const slotMap = new Map(CATALOG_SLOTS.map((s) => [s.slotKey, s]));
      const currentItems = sqlite
        .prepare('SELECT id, slot_key FROM build_items WHERE build_id = ?')
        .all(id) as Array<{ id: string; slot_key: string }>;

      const updateReq = sqlite.prepare(
        'UPDATE build_items SET is_required = ? WHERE id = ?'
      );
      for (const item of currentItems) {
        const def = slotMap.get(item.slot_key);
        if (def) {
          updateReq.run(def.requiredByTier[d.tier] ? 1 : 0, item.id);
        }
      }
    }
  });

  const updated = sqlite
    .prepare('SELECT * FROM builds WHERE id = ?')
    .get(id) as unknown as BuildRow;
  return c.json({ build: hydrateBuild(updated) });
});

buildsRoutes.post('/:id/duplicate', (c) => {
  const id = c.req.param('id');
  const existing = sqlite
    .prepare('SELECT * FROM builds WHERE id = ?')
    .get(id) as unknown as BuildRow | undefined;
  if (!existing) return c.json({ error: 'Armado no encontrado' }, 404);

  const now = Date.now();
  const newBuildId = newId();
  const quoteCode = generateNextQuoteCode();
  const oldItems = sqlite
    .prepare('SELECT * FROM build_items WHERE build_id = ? ORDER BY sort_order ASC')
    .all(id) as unknown as BuildItemRow[];

  runInTransaction(() => {
    sqlite
      .prepare(
        `INSERT INTO builds (id, quote_code, name, client_name, tier, scope, currency, budget_cents, notes, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`
      )
      .run(
        newBuildId,
        quoteCode,
        `${existing.name} (Copia)`,
        existing.client_name,
        existing.tier,
        existing.scope,
        existing.currency,
        existing.budget_cents,
        existing.notes,
        now,
        now
      );

    const insertItem = sqlite.prepare(
      `INSERT INTO build_items (id, build_id, store_id, slot_key, section, label, sort_order, is_required, status, product_name, brand, specs_summary, unit_price_cents, quantity, shipping_cents, product_url, store_custom_name, image_path, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const item of oldItems) {
      insertItem.run(
        newId(),
        newBuildId,
        item.store_id,
        item.slot_key,
        item.section,
        item.label,
        item.sort_order,
        item.is_required,
        item.status,
        item.product_name,
        item.brand,
        item.specs_summary,
        item.unit_price_cents,
        item.quantity,
        item.shipping_cents,
        item.product_url,
        item.store_custom_name,
        item.image_path,
        item.notes,
        now
      );
    }
  });

  const created = sqlite
    .prepare('SELECT * FROM builds WHERE id = ?')
    .get(newBuildId) as unknown as BuildRow;
  return c.json({ build: hydrateBuild(created) }, 201);
});

buildsRoutes.post('/:id/items', async (c) => {
  const buildId = c.req.param('id');
  const existing = sqlite
    .prepare('SELECT id FROM builds WHERE id = ?')
    .get(buildId) as { id: string } | undefined;
  if (!existing) return c.json({ error: 'Armado no encontrado' }, 404);

  const body = await c.req.json();
  const parsed = createCustomItemSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Datos inválidos', details: parsed.error.flatten() }, 400);
  }

  const maxRow = sqlite
    .prepare('SELECT COALESCE(MAX(sort_order), 20) as maxSort FROM build_items WHERE build_id = ?')
    .get(buildId) as { maxSort: number };

  const now = Date.now();
  const itemId = newId();

  sqlite
    .prepare(
      `INSERT INTO build_items (id, build_id, store_id, slot_key, section, label, sort_order, is_required, status, unit_price_cents, quantity, shipping_cents, updated_at)
       VALUES (?, ?, NULL, ?, ?, ?, ?, ?, 'missing', 0, 1, 0, ?)`
    )
    .run(
      itemId,
      buildId,
      `custom_${itemId.slice(0, 8)}`,
      parsed.data.section,
      parsed.data.label,
      maxRow.maxSort + 1,
      parsed.data.isRequired ? 1 : 0,
      now
    );

  sqlite.prepare('UPDATE builds SET updated_at = ? WHERE id = ?').run(now, buildId);

  const updated = sqlite
    .prepare('SELECT * FROM builds WHERE id = ?')
    .get(buildId) as unknown as BuildRow;
  return c.json({ build: hydrateBuild(updated), createdItemId: itemId }, 201);
});

buildsRoutes.delete('/:id', (c) => {
  const id = c.req.param('id');
  const existing = sqlite
    .prepare('SELECT id FROM builds WHERE id = ?')
    .get(id) as { id: string } | undefined;
  if (!existing) return c.json({ error: 'Armado no encontrado' }, 404);

  sqlite.prepare('DELETE FROM builds WHERE id = ?').run(id);

  const buildUploadsDir = path.join(UPLOADS_DIR, id);
  if (fs.existsSync(buildUploadsDir)) {
    fs.rmSync(buildUploadsDir, { recursive: true, force: true });
  }

  return c.json({ ok: true });
});
