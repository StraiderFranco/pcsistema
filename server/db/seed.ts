import { sqlite } from './client.ts';
import { newId } from '../utils/ids.ts';

export function ensureInitialSeed(): void {
  const row = sqlite.prepare('SELECT COUNT(*) as total FROM stores').get() as {
    total: number;
  };
  if (row.total > 0) return;

  const now = Date.now();
  const insert = sqlite.prepare(`
    INSERT INTO stores (id, name, type, website_url, location_notes, color_hex, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insert.run(
    newId(),
    'Amazon',
    'online',
    'https://www.amazon.com',
    'Envío a domicilio',
    '#D97706',
    now
  );
  insert.run(
    newId(),
    'Mercado Libre',
    'online',
    'https://www.mercadolibre.com',
    'Verificar vendedor oficial / Full',
    '#CA8A04',
    now + 1
  );
  insert.run(
    newId(),
    'Tienda Local / Plaza Tech',
    'physical',
    null,
    'Compra presencial y garantía directa',
    '#0F766E',
    now + 2
  );
}
