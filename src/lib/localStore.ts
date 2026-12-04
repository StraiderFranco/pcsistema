import { uuidv7 } from 'uuidv7';
import { CATALOG_SLOTS } from '@shared/catalog';
import { computeBuildSummary } from '@shared/summary';
import type {
  BuildDTO,
  BuildItemDTO,
  LibraryComponentDTO,
  StoreDTO,
} from '@shared/schemas';

const DB_NAME = 'pcsistema_local_db';
const DB_VERSION = 1;

interface StoredBuildRecord {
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
}

type StoredItemRecord = Omit<BuildItemDTO, 'store'>;

export interface BackupPayload {
  version: 1;
  exportedAt: number;
  stores: StoreDTO[];
  builds: Array<StoredBuildRecord & { items: StoredItemRecord[] }>;
  library: LibraryComponentDTO[];
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('stores')) {
        db.createObjectStore('stores', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('builds')) {
        db.createObjectStore('builds', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('build_items')) {
        const os = db.createObjectStore('build_items', { keyPath: 'id' });
        os.createIndex('buildId', 'buildId', { unique: false });
      }
      if (!db.objectStoreNames.contains('component_library')) {
        db.createObjectStore('component_library', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Error abriendo IndexedDB'));
  });
}

function txReq<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

let seedPromise: Promise<void> | null = null;

async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const db = await openDb();
    const tx = db.transaction('stores', 'readwrite');
    const storeOs = tx.objectStore('stores');
    const count = await txReq(storeOs.count());
    if (count === 0) {
      const now = Date.now();
      const defaults: StoreDTO[] = [
        {
          id: uuidv7(),
          name: 'Amazon',
          type: 'online',
          websiteUrl: 'https://www.amazon.com',
          locationNotes: 'Envío a domicilio',
          colorHex: '#D97706',
          createdAt: now,
        },
        {
          id: uuidv7(),
          name: 'Mercado Libre',
          type: 'online',
          websiteUrl: 'https://www.mercadolibre.com',
          locationNotes: 'Verificar vendedor oficial / Full',
          colorHex: '#CA8A04',
          createdAt: now + 1,
        },
        {
          id: uuidv7(),
          name: 'Tienda Local / Plaza Tech',
          type: 'physical',
          websiteUrl: null,
          locationNotes: 'Compra presencial y garantía directa',
          colorHex: '#0F766E',
          createdAt: now + 2,
        },
      ];
      for (const s of defaults) {
        storeOs.put(s);
      }
    }
    await txDone(tx);
  })();
  return seedPromise;
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  await ensureSeeded();
  const db = await openDb();
  const tx = db.transaction(storeName, 'readonly');
  const res = await txReq<T[]>(tx.objectStore(storeName).getAll());
  return res;
}

async function hydrateBuild(build: StoredBuildRecord): Promise<BuildDTO> {
  const [stores, allItems] = await Promise.all([
    getAllFromStore<StoreDTO>('stores'),
    getAllFromStore<StoredItemRecord>('build_items'),
  ]);
  const storeById = new Map(stores.map((s) => [s.id, s]));
  const items: BuildItemDTO[] = allItems
    .filter((i) => i.buildId === build.id)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item) => ({
      ...item,
      store: item.storeId ? storeById.get(item.storeId) ?? null : null,
    }));

  return {
    ...build,
    items,
    summary: computeBuildSummary(items, build.scope),
  };
}

function nextQuoteCode(existing: StoredBuildRecord[]): string {
  const year = new Date().getFullYear();
  const prefix = `COT-${year}-`;
  let maxSeq = 0;
  for (const b of existing) {
    if (b.quoteCode.startsWith(prefix)) {
      const seq = Number.parseInt(b.quoteCode.slice(prefix.length), 10);
      if (!Number.isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

export async function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        // Keep PNG if source might have alpha, otherwise JPEG for compact IndexedDB size
        const isPng = file.type === 'image/png';
        resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.86));
      };
      img.onerror = () => reject(new Error('Archivo de imagen inválido'));
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export const localStore = {
  async listBuilds(): Promise<{ builds: BuildDTO[] }> {
    const builds = await getAllFromStore<StoredBuildRecord>('builds');
    const hydrated = await Promise.all(
      builds
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map(async (b) => {
          const full = await hydrateBuild(b);
          return { ...full, items: undefined };
        })
    );
    return { builds: hydrated };
  },

  async getBuild(id: string): Promise<{ build: BuildDTO }> {
    const db = await openDb();
    const tx = db.transaction('builds', 'readonly');
    const build = await txReq<StoredBuildRecord | undefined>(
      tx.objectStore('builds').get(id)
    );
    if (!build) throw new Error('Armado no encontrado');
    return { build: await hydrateBuild(build) };
  },

  async createBuild(payload: {
    name: string;
    clientName?: string | null;
    tier: 'low' | 'mid' | 'high';
    scope: 'tower_only' | 'full_setup';
    currency: string;
    budgetCents?: number | null;
    notes?: string | null;
  }): Promise<{ build: BuildDTO }> {
    await ensureSeeded();
    const existing = await getAllFromStore<StoredBuildRecord>('builds');
    const now = Date.now();
    const buildId = uuidv7();
    const record: StoredBuildRecord = {
      id: buildId,
      quoteCode: nextQuoteCode(existing),
      name: payload.name,
      clientName: payload.clientName ?? null,
      tier: payload.tier,
      scope: payload.scope,
      currency: payload.currency || 'USD',
      budgetCents: payload.budgetCents ?? null,
      notes: payload.notes ?? null,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };

    const db = await openDb();
    const tx = db.transaction(['builds', 'build_items'], 'readwrite');
    tx.objectStore('builds').put(record);
    const itemOs = tx.objectStore('build_items');
    for (const slot of CATALOG_SLOTS) {
      const item: StoredItemRecord = {
        id: uuidv7(),
        buildId,
        storeId: null,
        slotKey: slot.slotKey,
        section: slot.section,
        label: slot.label,
        sortOrder: slot.sortOrder,
        isRequired: slot.requiredByTier[payload.tier],
        status: 'missing',
        productName: null,
        brand: null,
        specsSummary: null,
        unitPriceCents: 0,
        quantity: 1,
        shippingCents: 0,
        productUrl: null,
        storeCustomName: null,
        imagePath: null,
        notes: null,
        updatedAt: now,
      };
      itemOs.put(item);
    }
    await txDone(tx);
    return { build: await hydrateBuild(record) };
  },

  async updateBuild(
    id: string,
    payload: Partial<Omit<StoredBuildRecord, 'id' | 'quoteCode' | 'createdAt'>>
  ): Promise<{ build: BuildDTO }> {
    const db = await openDb();
    const tx = db.transaction(['builds', 'build_items'], 'readwrite');
    const buildOs = tx.objectStore('builds');
    const existing = await txReq<StoredBuildRecord | undefined>(buildOs.get(id));
    if (!existing) throw new Error('Armado no encontrado');

    const now = Date.now();
    const updated: StoredBuildRecord = {
      ...existing,
      ...payload,
      updatedAt: now,
    };
    buildOs.put(updated);

    if (payload.tier && payload.tier !== existing.tier) {
      const slotMap = new Map(CATALOG_SLOTS.map((s) => [s.slotKey, s]));
      const itemOs = tx.objectStore('build_items');
      const items = await txReq<StoredItemRecord[]>(
        itemOs.index('buildId').getAll(id)
      );
      for (const item of items) {
        const def = slotMap.get(item.slotKey);
        if (def) {
          itemOs.put({ ...item, isRequired: def.requiredByTier[payload.tier] });
        }
      }
    }

    await txDone(tx);
    return { build: await hydrateBuild(updated) };
  },

  async duplicateBuild(id: string): Promise<{ build: BuildDTO }> {
    const existingList = await getAllFromStore<StoredBuildRecord>('builds');
    const source = existingList.find((b) => b.id === id);
    if (!source) throw new Error('Armado no encontrado');

    const allItems = await getAllFromStore<StoredItemRecord>('build_items');
    const sourceItems = allItems.filter((i) => i.buildId === id);

    const now = Date.now();
    const newId = uuidv7();
    const copy: StoredBuildRecord = {
      ...source,
      id: newId,
      quoteCode: nextQuoteCode(existingList),
      name: `${source.name} (Copia)`,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };

    const db = await openDb();
    const tx = db.transaction(['builds', 'build_items'], 'readwrite');
    tx.objectStore('builds').put(copy);
    const itemOs = tx.objectStore('build_items');
    for (const item of sourceItems) {
      itemOs.put({
        ...item,
        id: uuidv7(),
        buildId: newId,
        updatedAt: now,
      });
    }
    await txDone(tx);
    return { build: await hydrateBuild(copy) };
  },

  async deleteBuild(id: string): Promise<{ ok: boolean }> {
    const db = await openDb();
    const tx = db.transaction(['builds', 'build_items'], 'readwrite');
    tx.objectStore('builds').delete(id);
    const itemOs = tx.objectStore('build_items');
    const items = await txReq<StoredItemRecord[]>(itemOs.index('buildId').getAll(id));
    for (const item of items) {
      itemOs.delete(item.id);
    }
    await txDone(tx);
    return { ok: true };
  },

  async addCustomItem(
    buildId: string,
    payload: { section: 'tower' | 'peripheral'; label: string; isRequired: boolean }
  ): Promise<{ build: BuildDTO; createdItemId: string }> {
    const db = await openDb();
    const tx = db.transaction(['builds', 'build_items'], 'readwrite');
    const buildOs = tx.objectStore('builds');
    const build = await txReq<StoredBuildRecord | undefined>(buildOs.get(buildId));
    if (!build) throw new Error('Armado no encontrado');

    const itemOs = tx.objectStore('build_items');
    const items = await txReq<StoredItemRecord[]>(
      itemOs.index('buildId').getAll(buildId)
    );
    const maxSort = items.reduce((m, i) => Math.max(m, i.sortOrder), 20);
    const now = Date.now();
    const itemId = uuidv7();

    const newItem: StoredItemRecord = {
      id: itemId,
      buildId,
      storeId: null,
      slotKey: `custom_${itemId.slice(0, 8)}`,
      section: payload.section,
      label: payload.label,
      sortOrder: maxSort + 1,
      isRequired: payload.isRequired,
      status: 'missing',
      productName: null,
      brand: null,
      specsSummary: null,
      unitPriceCents: 0,
      quantity: 1,
      shippingCents: 0,
      productUrl: null,
      storeCustomName: null,
      imagePath: null,
      notes: null,
      updatedAt: now,
    };
    itemOs.put(newItem);
    buildOs.put({ ...build, updatedAt: now });
    await txDone(tx);
    return { build: await hydrateBuild({ ...build, updatedAt: now }), createdItemId: itemId };
  },

  async updateItem(
    id: string,
    payload: Partial<StoredItemRecord> & { saveToLibrary?: boolean }
  ): Promise<{ item: BuildItemDTO }> {
    const db = await openDb();
    const tx = db.transaction(
      ['builds', 'build_items', 'component_library'],
      'readwrite'
    );
    const itemOs = tx.objectStore('build_items');
    const existing = await txReq<StoredItemRecord | undefined>(itemOs.get(id));
    if (!existing) throw new Error('Componente no encontrado');

    const { saveToLibrary, ...fields } = payload;
    const now = Date.now();
    const updated: StoredItemRecord = {
      ...existing,
      ...fields,
      updatedAt: now,
    };
    itemOs.put(updated);

    const buildOs = tx.objectStore('builds');
    const build = await txReq<StoredBuildRecord | undefined>(
      buildOs.get(existing.buildId)
    );
    if (build) {
      buildOs.put({ ...build, updatedAt: now });
    }

    if (saveToLibrary && updated.productName && updated.productName.trim().length > 0) {
      const libEntry: LibraryComponentDTO = {
        id: uuidv7(),
        slotKey: updated.slotKey,
        defaultTier: build?.tier ?? 'mid',
        productName: updated.productName,
        brand: updated.brand,
        specsSummary: updated.specsSummary,
        lastPriceCents: updated.unitPriceCents,
        storeId: updated.storeId,
        storeCustomName: updated.storeCustomName,
        productUrl: updated.productUrl,
        imagePath: updated.imagePath,
        createdAt: now,
      };
      tx.objectStore('component_library').put(libEntry);
    }

    await txDone(tx);
    return { item: updated };
  },

  async applyLibraryItem(
    itemId: string,
    libraryId: string
  ): Promise<{ item: BuildItemDTO }> {
    const db = await openDb();
    const tx = db.transaction(['builds', 'build_items', 'component_library'], 'readwrite');
    const itemOs = tx.objectStore('build_items');
    const existing = await txReq<StoredItemRecord | undefined>(itemOs.get(itemId));
    if (!existing) throw new Error('Componente no encontrado');

    const lib = await txReq<LibraryComponentDTO | undefined>(
      tx.objectStore('component_library').get(libraryId)
    );
    if (!lib) throw new Error('Pieza de biblioteca no encontrada');

    const now = Date.now();
    const updated: StoredItemRecord = {
      ...existing,
      status: 'quoted',
      productName: lib.productName,
      brand: lib.brand,
      specsSummary: lib.specsSummary,
      unitPriceCents: lib.lastPriceCents,
      storeId: lib.storeId,
      storeCustomName: lib.storeCustomName,
      productUrl: lib.productUrl,
      imagePath: lib.imagePath,
      updatedAt: now,
    };
    itemOs.put(updated);

    const buildOs = tx.objectStore('builds');
    const build = await txReq<StoredBuildRecord | undefined>(
      buildOs.get(existing.buildId)
    );
    if (build) buildOs.put({ ...build, updatedAt: now });

    await txDone(tx);
    return { item: updated };
  },

  async deleteOrResetItem(id: string): Promise<{ ok: boolean }> {
    const db = await openDb();
    const tx = db.transaction(['builds', 'build_items'], 'readwrite');
    const itemOs = tx.objectStore('build_items');
    const existing = await txReq<StoredItemRecord | undefined>(itemOs.get(id));
    if (!existing) return { ok: true };

    const now = Date.now();
    if (existing.slotKey.startsWith('custom_')) {
      itemOs.delete(id);
    } else {
      itemOs.put({
        ...existing,
        status: 'missing',
        productName: null,
        brand: null,
        specsSummary: null,
        unitPriceCents: 0,
        quantity: 1,
        shippingCents: 0,
        storeId: null,
        storeCustomName: null,
        productUrl: null,
        imagePath: null,
        notes: null,
        updatedAt: now,
      });
    }

    const buildOs = tx.objectStore('builds');
    const build = await txReq<StoredBuildRecord | undefined>(
      buildOs.get(existing.buildId)
    );
    if (build) buildOs.put({ ...build, updatedAt: now });

    await txDone(tx);
    return { ok: true };
  },

  async listStores(): Promise<{ stores: StoreDTO[] }> {
    const stores = await getAllFromStore<StoreDTO>('stores');
    return { stores: stores.sort((a, b) => a.name.localeCompare(b.name)) };
  },

  async createStore(payload: {
    name: string;
    type: 'online' | 'physical' | 'both';
    websiteUrl?: string | null;
    locationNotes?: string | null;
    colorHex?: string;
  }): Promise<{ store: StoreDTO }> {
    await ensureSeeded();
    const store: StoreDTO = {
      id: uuidv7(),
      name: payload.name,
      type: payload.type,
      websiteUrl: payload.websiteUrl ?? null,
      locationNotes: payload.locationNotes ?? null,
      colorHex: payload.colorHex || '#0F766E',
      createdAt: Date.now(),
    };
    const db = await openDb();
    const tx = db.transaction('stores', 'readwrite');
    tx.objectStore('stores').put(store);
    await txDone(tx);
    return { store };
  },

  async deleteStore(id: string): Promise<{ ok: boolean }> {
    const db = await openDb();
    const tx = db.transaction('stores', 'readwrite');
    tx.objectStore('stores').delete(id);
    await txDone(tx);
    return { ok: true };
  },

  async listLibrary(slotKey?: string): Promise<{ items: LibraryComponentDTO[] }> {
    const items = await getAllFromStore<LibraryComponentDTO>('component_library');
    const filtered = slotKey ? items.filter((i) => i.slotKey === slotKey) : items;
    return { items: filtered.sort((a, b) => b.createdAt - a.createdAt) };
  },

  async deleteLibraryItem(id: string): Promise<{ ok: boolean }> {
    const db = await openDb();
    const tx = db.transaction('component_library', 'readwrite');
    tx.objectStore('component_library').delete(id);
    await txDone(tx);
    return { ok: true };
  },

  async exportBackup(): Promise<BackupPayload> {
    const [stores, builds, items, library] = await Promise.all([
      getAllFromStore<StoreDTO>('stores'),
      getAllFromStore<StoredBuildRecord>('builds'),
      getAllFromStore<StoredItemRecord>('build_items'),
      getAllFromStore<LibraryComponentDTO>('component_library'),
    ]);
    return {
      version: 1,
      exportedAt: Date.now(),
      stores,
      builds: builds.map((b) => ({
        ...b,
        items: items.filter((i) => i.buildId === b.id),
      })),
      library,
    };
  },

  async importBackup(backup: BackupPayload): Promise<{ importedBuilds: number }> {
    await ensureSeeded();
    const db = await openDb();
    const tx = db.transaction(
      ['stores', 'builds', 'build_items', 'component_library'],
      'readwrite'
    );
    const storeOs = tx.objectStore('stores');
    const buildOs = tx.objectStore('builds');
    const itemOs = tx.objectStore('build_items');
    const libOs = tx.objectStore('component_library');

    for (const s of backup.stores || []) storeOs.put(s);
    for (const l of backup.library || []) libOs.put(l);
    for (const b of backup.builds || []) {
      const { items, ...buildRecord } = b;
      buildOs.put(buildRecord);
      for (const item of items || []) {
        itemOs.put(item);
      }
    }
    await txDone(tx);
    return { importedBuilds: (backup.builds || []).length };
  },
};
