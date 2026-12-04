import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const DB_PATH = path.join(DATA_DIR, 'pcsistema.db');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const sqlite = new DatabaseSync(DB_PATH);
sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA foreign_keys = ON;');

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS stores (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'online',
    website_url TEXT,
    location_notes TEXT,
    color_hex TEXT NOT NULL DEFAULT '#0F766E',
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS builds (
    id TEXT PRIMARY KEY,
    quote_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    client_name TEXT,
    tier TEXT NOT NULL,
    scope TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    budget_cents INTEGER,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS build_items (
    id TEXT PRIMARY KEY,
    build_id TEXT NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
    store_id TEXT REFERENCES stores(id) ON DELETE SET NULL,
    slot_key TEXT NOT NULL,
    section TEXT NOT NULL,
    label TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    is_required INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'missing',
    product_name TEXT,
    brand TEXT,
    specs_summary TEXT,
    unit_price_cents INTEGER NOT NULL DEFAULT 0,
    quantity INTEGER NOT NULL DEFAULT 1,
    shipping_cents INTEGER NOT NULL DEFAULT 0,
    product_url TEXT,
    store_custom_name TEXT,
    image_path TEXT,
    notes TEXT,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS component_library (
    id TEXT PRIMARY KEY,
    slot_key TEXT NOT NULL,
    default_tier TEXT NOT NULL DEFAULT 'mid',
    product_name TEXT NOT NULL,
    brand TEXT,
    specs_summary TEXT,
    last_price_cents INTEGER NOT NULL DEFAULT 0,
    store_id TEXT REFERENCES stores(id) ON DELETE SET NULL,
    store_custom_name TEXT,
    product_url TEXT,
    image_path TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_build_items_build_id ON build_items(build_id);
  CREATE INDEX IF NOT EXISTS idx_component_library_slot_key ON component_library(slot_key);
`);

export function runInTransaction<T>(fn: () => T): T {
  sqlite.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    sqlite.exec('COMMIT;');
    return result;
  } catch (err) {
    sqlite.exec('ROLLBACK;');
    throw err;
  }
}
