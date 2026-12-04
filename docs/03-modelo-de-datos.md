# 03 — Modelo de Datos e Identificadores

El almacenamiento local utilizará **SQLite** gestionado con **Drizzle ORM**, manteniendo integridad referencial real y almacenamiento de imágenes en disco (`data/uploads/`).

---

## 1. Estrategia de Identificadores

Para garantizar orden, trazabilidad y ausencia de colisiones:

1. **Claves Primarias (`id`):** `UUIDv7` (string de 36 caracteres, ej. `0193a8f2-4c1b-7d2a-9e01-8f3c21a0b412`).
   - Ventaja frente a autoincrementales (`1, 2, 3`): permite exportar/importar JSON entre máquinas sin chocar IDs.
   - Ventaja frente a `UUIDv4`: incluye timestamp inicial, por lo que los registros quedan ordenados cronológicamente en los índices B-Tree de SQLite.
2. **Códigos Legibles para Humanos:**
   - En `builds`: `quote_code` con formato `COT-YYYY-NNNN` (ej. `COT-2026-0001`).
   - En `stores`: `slug` único (ej. `amazon-mx`, `cyberpuerta`, `tienda-local`).

---

## 2. Diagrama Entidad-Relación (ER)

```mermaid
erDiagram
    BUILDS ||--o{ BUILD_ITEMS : "contiene"
    STORES ||--o{ BUILD_ITEMS : "donde comprar"
    COMPONENT_LIBRARY ||--o{ BUILD_ITEMS : "opcionalmente origina"

    BUILDS {
        text id PK "UUIDv7"
        text quote_code UK "COT-2026-0001"
        text name
        text client_name
        text tier "low | mid | high"
        text scope "tower_only | full_setup"
        text currency "USD | MXN | EUR | ..."
        integer budget_cents "Opcional"
        text notes
        text status "draft | complete | archived"
        integer created_at
        integer updated_at
    }

    STORES {
        text id PK "UUIDv7"
        text name
        text type "online | physical | both"
        text website_url
        text location_notes
        text color_hex
        integer created_at
    }

    BUILD_ITEMS {
        text id PK "UUIDv7"
        text build_id FK
        text store_id FK "Nullable"
        text slot_key "cpu | gpu | ram | ..."
        text section "tower | peripheral"
        text label "Nombre visible del slot"
        integer sort_order
        integer is_required "0 o 1"
        text status "missing | quoted | purchased | skipped"
        text product_name
        text brand
        text specs_summary
        integer unit_price_cents
        integer quantity
        integer shipping_cents
        text product_url
        text store_custom_name "Fallback rapido si no usa catalogo"
        text image_path "Ruta local en data/uploads/"
        text notes
        integer updated_at
    }

    COMPONENT_LIBRARY {
        text id PK "UUIDv7"
        text slot_key
        text default_tier "low | mid | high"
        text product_name
        text brand
        text specs_summary
        integer last_price_cents
        text store_id FK
        text product_url
        text image_path
        integer created_at
    }
```

---

## 3. Reglas Importantes de Datos

### A. Precios en Centavos (`INTEGER`)
Todos los montos monetarios (`unit_price_cents`, `shipping_cents`, `budget_cents`) se guardan como **enteros en la menor unidad monetaria** (centavos) para evitar errores clásicos de punto flotante en JavaScript (`0.1 + 0.2 = 0.30000000000000004`).
- Ejemplo: `$129.99` → `12999`.
- Cálculo de subtotal por ítem: `(unit_price_cents * quantity) + shipping_cents`.

### B. Almacenamiento de Imágenes Locales
En lugar de guardar imágenes en Base64 dentro de SQLite (lo cual inflaría la base de datos y la volvería lenta):
1. El usuario sube una imagen (drag & drop, selector o `Ctrl+V`) o pega una URL externa.
2. El backend local valida MIME (`image/png`, `image/jpeg`, `image/webp`), redimensiona si supera `1200px` de ancho (usando `sharp` o `jimp` ligero) para mantener nitidez en PDF sin pesar megas, y la guarda en:
   `./data/uploads/<build_id>/<item_id>.webp` (o `.png` / `.jpg`).
3. En la base de datos solo se guarda la ruta relativa: `uploads/<build_id>/<item_id>.webp`.
4. Ventaja para el PDF: `@react-pdf/renderer` lee JPG/PNG de forma nativa (si se usa `sharp`, conviene guardar en `.jpg` o `.png` para compatibilidad directa 100% con `@react-pdf/renderer` sin conversión en memoria al exportar). **Decisión:** guardar imágenes normalizadas en **`.png` (si tiene transparencia) o `.jpg` (calidad 88%)**.

### C. Resumen Calculado por Tienda
A partir de `BUILD_ITEMS` agrupados por `store_id` (o `store_custom_name`), el sistema calcula automáticamente un **Plan de Compras por Tienda**, por ejemplo:
- **Amazon:** 4 piezas — Subtotal `$520.00`
- **Tienda Local Centro:** 2 piezas — Subtotal `$310.00`
- **Cyberpuerta:** 2 piezas — Subtotal `$185.00`

Esto le sirve enormemente al usuario para saber **a qué tienda ir o en dónde hacer cada pedido**.

---

## 4. Esquema Inicial Drizzle (Referencia para Implementación)

```typescript
// server/db/schema.ts (referencia estructural)
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const stores = sqliteTable('stores', {
  id: text('id').primaryKey(), // UUIDv7
  name: text('name').notNull(),
  type: text('type', { enum: ['online', 'physical', 'both'] }).notNull().default('online'),
  websiteUrl: text('website_url'),
  locationNotes: text('location_notes'),
  colorHex: text('color_hex').default('#0ea5e9'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export const builds = sqliteTable('builds', {
  id: text('id').primaryKey(), // UUIDv7
  quoteCode: text('quote_code').notNull().unique(),
  name: text('name').notNull(),
  clientName: text('client_name'),
  tier: text('tier', { enum: ['low', 'mid', 'high'] }).notNull(),
  scope: text('scope', { enum: ['tower_only', 'full_setup'] }).notNull(),
  currency: text('currency').notNull().default('USD'),
  budgetCents: integer('budget_cents'),
  notes: text('notes'),
  status: text('status', { enum: ['draft', 'complete', 'archived'] }).notNull().default('draft'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
});

export const buildItems = sqliteTable('build_items', {
  id: text('id').primaryKey(), // UUIDv7
  buildId: text('build_id')
    .notNull()
    .references(() => builds.id, { onDelete: 'cascade' }),
  storeId: text('store_id').references(() => stores.id, { onDelete: 'set null' }),
  slotKey: text('slot_key').notNull(),
  section: text('section', { enum: ['tower', 'peripheral'] }).notNull(),
  label: text('label').notNull(),
  sortOrder: integer('sort_order').notNull(),
  isRequired: integer('is_required', { mode: 'boolean' }).notNull().default(true),
  status: text('status', { enum: ['missing', 'quoted', 'purchased', 'skipped'] })
    .notNull()
    .default('missing'),
  productName: text('product_name'),
  brand: text('brand'),
  specsSummary: text('specs_summary'),
  unitPriceCents: integer('unit_price_cents').notNull().default(0),
  quantity: integer('quantity').notNull().default(1),
  shippingCents: integer('shipping_cents').notNull().default(0),
  productUrl: text('product_url'),
  storeCustomName: text('store_custom_name'),
  imagePath: text('image_path'),
  notes: text('notes'),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
});
```
