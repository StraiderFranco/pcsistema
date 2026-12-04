import type { BuildDTO, BuildItemDTO, LibraryComponentDTO, StoreDTO } from '../../shared/schemas.ts';

export interface StoreRow {
  id: string;
  name: string;
  type: 'online' | 'physical' | 'both';
  website_url: string | null;
  location_notes: string | null;
  color_hex: string;
  created_at: number;
}

export interface BuildRow {
  id: string;
  quote_code: string;
  name: string;
  client_name: string | null;
  tier: 'low' | 'mid' | 'high';
  scope: 'tower_only' | 'full_setup';
  currency: string;
  budget_cents: number | null;
  notes: string | null;
  status: 'draft' | 'complete' | 'archived';
  created_at: number;
  updated_at: number;
}

export interface BuildItemRow {
  id: string;
  build_id: string;
  store_id: string | null;
  slot_key: string;
  section: 'tower' | 'peripheral';
  label: string;
  sort_order: number;
  is_required: number;
  status: 'missing' | 'quoted' | 'purchased' | 'skipped';
  product_name: string | null;
  brand: string | null;
  specs_summary: string | null;
  unit_price_cents: number;
  quantity: number;
  shipping_cents: number;
  product_url: string | null;
  store_custom_name: string | null;
  image_path: string | null;
  notes: string | null;
  updated_at: number;
}

export interface LibraryRow {
  id: string;
  slot_key: string;
  default_tier: 'low' | 'mid' | 'high';
  product_name: string;
  brand: string | null;
  specs_summary: string | null;
  last_price_cents: number;
  store_id: string | null;
  store_custom_name: string | null;
  product_url: string | null;
  image_path: string | null;
  created_at: number;
}

export function mapStoreRow(row: StoreRow): StoreDTO {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    websiteUrl: row.website_url,
    locationNotes: row.location_notes,
    colorHex: row.color_hex,
    createdAt: row.created_at,
  };
}

export function mapBuildItemRow(
  row: BuildItemRow,
  store?: StoreDTO | null
): BuildItemDTO {
  return {
    id: row.id,
    buildId: row.build_id,
    storeId: row.store_id,
    slotKey: row.slot_key,
    section: row.section,
    label: row.label,
    sortOrder: row.sort_order,
    isRequired: Boolean(row.is_required),
    status: row.status,
    productName: row.product_name,
    brand: row.brand,
    specsSummary: row.specs_summary,
    unitPriceCents: row.unit_price_cents,
    quantity: row.quantity,
    shippingCents: row.shipping_cents,
    productUrl: row.product_url,
    storeCustomName: row.store_custom_name,
    imagePath: row.image_path,
    notes: row.notes,
    updatedAt: row.updated_at,
    store: store ?? null,
  };
}

export function mapBuildRow(row: BuildRow): Omit<BuildDTO, 'summary'> {
  return {
    id: row.id,
    quoteCode: row.quote_code,
    name: row.name,
    clientName: row.client_name,
    tier: row.tier,
    scope: row.scope,
    currency: row.currency,
    budgetCents: row.budget_cents,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapLibraryRow(row: LibraryRow): LibraryComponentDTO {
  return {
    id: row.id,
    slotKey: row.slot_key,
    defaultTier: row.default_tier,
    productName: row.product_name,
    brand: row.brand,
    specsSummary: row.specs_summary,
    lastPriceCents: row.last_price_cents,
    storeId: row.store_id,
    storeCustomName: row.store_custom_name,
    productUrl: row.product_url,
    imagePath: row.image_path,
    createdAt: row.created_at,
  };
}
