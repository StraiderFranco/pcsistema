import { z } from 'zod';

export const tierSchema = z.enum(['low', 'mid', 'high']);
export const scopeSchema = z.enum(['tower_only', 'full_setup']);
export const sectionSchema = z.enum(['tower', 'peripheral']);
export const itemStatusSchema = z.enum(['missing', 'quoted', 'purchased', 'skipped']);
export const buildStatusSchema = z.enum(['draft', 'complete', 'archived']);
export const storeTypeSchema = z.enum(['online', 'physical', 'both']);

export const createBuildSchema = z.object({
  name: z.string().trim().min(2, 'Ingresa un nombre para el armado').max(120),
  clientName: z.string().trim().max(120).optional().nullable(),
  tier: tierSchema,
  scope: scopeSchema,
  currency: z.string().trim().min(3).max(5).default('USD'),
  budgetCents: z.number().int().nonnegative().optional().nullable(),
  notes: z.string().trim().max(1500).optional().nullable(),
});

export const updateBuildSchema = createBuildSchema.partial().extend({
  status: buildStatusSchema.optional(),
});

export const updateBuildItemSchema = z.object({
  label: z.string().trim().min(2).max(120).optional(),
  isRequired: z.boolean().optional(),
  status: itemStatusSchema.optional(),
  productName: z.string().trim().max(180).optional().nullable(),
  brand: z.string().trim().max(80).optional().nullable(),
  specsSummary: z.string().trim().max(300).optional().nullable(),
  unitPriceCents: z.number().int().nonnegative().optional(),
  quantity: z.number().int().min(1).max(99).optional(),
  shippingCents: z.number().int().nonnegative().optional(),
  storeId: z.string().trim().optional().nullable(),
  storeCustomName: z.string().trim().max(120).optional().nullable(),
  productUrl: z.string().trim().max(600).optional().nullable(),
  imagePath: z.string().trim().max(400).optional().nullable(),
  notes: z.string().trim().max(800).optional().nullable(),
  saveToLibrary: z.boolean().optional(),
});

export const createCustomItemSchema = z.object({
  section: sectionSchema,
  label: z.string().trim().min(2, 'Nombre del componente requerido').max(120),
  isRequired: z.boolean().default(false),
});

export const createStoreSchema = z.object({
  name: z.string().trim().min(2, 'Nombre de tienda requerido').max(100),
  type: storeTypeSchema.default('online'),
  websiteUrl: z.string().trim().max(400).optional().nullable(),
  locationNotes: z.string().trim().max(300).optional().nullable(),
  colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default('#0F766E'),
});

export interface StoreDTO {
  id: string;
  name: string;
  type: 'online' | 'physical' | 'both';
  websiteUrl: string | null;
  locationNotes: string | null;
  colorHex: string;
  createdAt: number;
}

export interface BuildItemDTO {
  id: string;
  buildId: string;
  storeId: string | null;
  slotKey: string;
  section: 'tower' | 'peripheral';
  label: string;
  sortOrder: number;
  isRequired: boolean;
  status: 'missing' | 'quoted' | 'purchased' | 'skipped';
  productName: string | null;
  brand: string | null;
  specsSummary: string | null;
  unitPriceCents: number;
  quantity: number;
  shippingCents: number;
  productUrl: string | null;
  storeCustomName: string | null;
  imagePath: string | null;
  notes: string | null;
  updatedAt: number;
  store?: StoreDTO | null;
}

export interface BuildSummaryDTO {
  totalCents: number;
  shippingTotalCents: number;
  subtotalCents: number;
  purchasedCents: number;
  quotedCount: number;
  purchasedCount: number;
  missingRequiredCount: number;
  missingOptionalCount: number;
  totalActiveCount: number;
  completionPercent: number;
  byStore: Array<{
    storeKey: string;
    storeName: string;
    storeColor: string;
    storeType: string | null;
    locationNotes: string | null;
    itemsCount: number;
    totalCents: number;
  }>;
}

export interface BuildDTO {
  id: string;
  quoteCode: string;
  name: string;
  clientName: string | null;
  tier: 'low' | 'mid' | 'high';
  scope: 'tower_only' | 'full_setup';
  currency: string;
  budgetCents: number | null;
  notes: string | null;
  status: 'draft' | 'complete' | 'archived';
  createdAt: number;
  updatedAt: number;
  items?: BuildItemDTO[];
  summary: BuildSummaryDTO;
}

export interface LibraryComponentDTO {
  id: string;
  slotKey: string;
  defaultTier: 'low' | 'mid' | 'high';
  productName: string;
  brand: string | null;
  specsSummary: string | null;
  lastPriceCents: number;
  storeId: string | null;
  storeCustomName: string | null;
  productUrl: string | null;
  imagePath: string | null;
  createdAt: number;
}
