import type {
  BuildDTO,
  BuildItemDTO,
  LibraryComponentDTO,
  StoreDTO,
} from '@shared/schemas';
import {
  fileToCompressedDataUrl,
  localStore,
  type BackupPayload,
} from '@/lib/localStore';

export const IS_BROWSER_ONLY_MODE =
  import.meta.env.VITE_STORAGE_MODE === 'indexeddb' ||
  (typeof window !== 'undefined' &&
    window.location.hostname.endsWith('github.io'));

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers:
      init?.body instanceof FormData
        ? undefined
        : {
            'Content-Type': 'application/json',
          },
    ...init,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  // Builds
  listBuilds: () =>
    IS_BROWSER_ONLY_MODE
      ? localStore.listBuilds()
      : request<{ builds: BuildDTO[] }>('/api/builds'),

  getBuild: (id: string) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.getBuild(id)
      : request<{ build: BuildDTO }>(`/api/builds/${id}`),

  createBuild: (payload: {
    name: string;
    clientName?: string | null;
    tier: 'low' | 'mid' | 'high';
    scope: 'tower_only' | 'full_setup';
    currency: string;
    budgetCents?: number | null;
    notes?: string | null;
  }) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.createBuild(payload)
      : request<{ build: BuildDTO }>('/api/builds', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  updateBuild: (
    id: string,
    payload: Partial<{
      name: string;
      clientName: string | null;
      tier: 'low' | 'mid' | 'high';
      scope: 'tower_only' | 'full_setup';
      currency: string;
      budgetCents: number | null;
      notes: string | null;
      status: 'draft' | 'complete' | 'archived';
    }>
  ) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.updateBuild(id, payload)
      : request<{ build: BuildDTO }>(`/api/builds/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }),

  duplicateBuild: (id: string) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.duplicateBuild(id)
      : request<{ build: BuildDTO }>(`/api/builds/${id}/duplicate`, {
          method: 'POST',
        }),

  deleteBuild: (id: string) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.deleteBuild(id)
      : request<{ ok: boolean }>(`/api/builds/${id}`, {
          method: 'DELETE',
        }),

  addCustomItem: (
    buildId: string,
    payload: { section: 'tower' | 'peripheral'; label: string; isRequired: boolean }
  ) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.addCustomItem(buildId, payload)
      : request<{ build: BuildDTO; createdItemId: string }>(
          `/api/builds/${buildId}/items`,
          {
            method: 'POST',
            body: JSON.stringify(payload),
          }
        ),

  // Items
  updateItem: (
    id: string,
    payload: Partial<{
      label: string;
      isRequired: boolean;
      status: 'missing' | 'quoted' | 'purchased' | 'skipped';
      productName: string | null;
      brand: string | null;
      specsSummary: string | null;
      unitPriceCents: number;
      quantity: number;
      shippingCents: number;
      storeId: string | null;
      storeCustomName: string | null;
      productUrl: string | null;
      imagePath: string | null;
      notes: string | null;
      saveToLibrary: boolean;
    }>
  ) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.updateItem(id, payload)
      : request<{ item: BuildItemDTO }>(`/api/items/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }),

  applyLibraryItem: (itemId: string, libraryId: string) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.applyLibraryItem(itemId, libraryId)
      : request<{ item: BuildItemDTO }>(`/api/items/${itemId}/apply-library`, {
          method: 'POST',
          body: JSON.stringify({ libraryId }),
        }),

  deleteOrResetItem: (id: string) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.deleteOrResetItem(id)
      : request<{ ok: boolean }>(`/api/items/${id}`, {
          method: 'DELETE',
        }),

  // Stores
  listStores: () =>
    IS_BROWSER_ONLY_MODE
      ? localStore.listStores()
      : request<{ stores: StoreDTO[] }>('/api/stores'),

  createStore: (payload: {
    name: string;
    type: 'online' | 'physical' | 'both';
    websiteUrl?: string | null;
    locationNotes?: string | null;
    colorHex?: string;
  }) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.createStore(payload)
      : request<{ store: StoreDTO }>('/api/stores', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  deleteStore: (id: string) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.deleteStore(id)
      : request<{ ok: boolean }>(`/api/stores/${id}`, {
          method: 'DELETE',
        }),

  // Library
  listLibrary: (slotKey?: string) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.listLibrary(slotKey)
      : request<{ items: LibraryComponentDTO[] }>(
          slotKey ? `/api/library?slotKey=${encodeURIComponent(slotKey)}` : '/api/library'
        ),

  deleteLibraryItem: (id: string) =>
    IS_BROWSER_ONLY_MODE
      ? localStore.deleteLibraryItem(id)
      : request<{ ok: boolean }>(`/api/library/${id}`, {
          method: 'DELETE',
        }),

  // Uploads
  uploadImageFile: async (file: File, buildId: string, itemId: string) => {
    if (IS_BROWSER_ONLY_MODE) {
      const dataUrl = await fileToCompressedDataUrl(file);
      return { imagePath: dataUrl };
    }
    const form = new FormData();
    form.append('file', file);
    form.append('buildId', buildId);
    form.append('itemId', itemId);
    return request<{ imagePath: string }>('/api/uploads', {
      method: 'POST',
      body: form,
    });
  },

  uploadImageFromUrl: async (imageUrl: string, buildId: string, itemId: string) => {
    if (IS_BROWSER_ONLY_MODE) {
      try {
        const res = await fetch(imageUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const file = new File([blob], 'remote.png', {
          type: blob.type || 'image/png',
        });
        return { imagePath: await fileToCompressedDataUrl(file) };
      } catch {
        throw new Error(
          'Este sitio bloquea la descarga directa por CORS. Haz clic derecho en la foto -> "Copiar imagen" y pégala aquí con Ctrl+V.'
        );
      }
    }
    return request<{ imagePath: string }>('/api/uploads', {
      method: 'POST',
      body: JSON.stringify({ imageUrl, buildId, itemId }),
    });
  },

  // Backup export/import (great for sharing builds between GitHub Pages and local PC)
  exportBackup: async (): Promise<BackupPayload> => {
    if (IS_BROWSER_ONLY_MODE) {
      return localStore.exportBackup();
    }
    const [{ builds }, { stores }, { items: library }] = await Promise.all([
      request<{ builds: BuildDTO[] }>('/api/builds'),
      request<{ stores: StoreDTO[] }>('/api/stores'),
      request<{ items: LibraryComponentDTO[] }>('/api/library'),
    ]);
    const fullBuilds = await Promise.all(
      builds.map(async (b) => (await request<{ build: BuildDTO }>(`/api/builds/${b.id}`)).build)
    );
    return {
      version: 1,
      exportedAt: Date.now(),
      stores,
      builds: fullBuilds.map((b) => ({
        id: b.id,
        quoteCode: b.quoteCode,
        name: b.name,
        clientName: b.clientName,
        tier: b.tier,
        scope: b.scope,
        currency: b.currency,
        budgetCents: b.budgetCents,
        notes: b.notes,
        status: b.status,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt,
        items: (b.items ?? []).map(({ store: _s, ...rest }) => rest),
      })),
      library,
    };
  },

  importBackup: async (backup: BackupPayload): Promise<{ importedBuilds: number }> => {
    if (IS_BROWSER_ONLY_MODE) {
      return localStore.importBackup(backup);
    }
    // Import into local SQLite via standard endpoints
    const existingStores = (await request<{ stores: StoreDTO[] }>('/api/stores')).stores;
    const storeNameMap = new Map(existingStores.map((s) => [s.name.toLowerCase(), s.id]));

    for (const s of backup.stores || []) {
      if (!storeNameMap.has(s.name.toLowerCase())) {
        const created = await request<{ store: StoreDTO }>('/api/stores', {
          method: 'POST',
          body: JSON.stringify({
            name: s.name,
            type: s.type,
            websiteUrl: s.websiteUrl,
            locationNotes: s.locationNotes,
            colorHex: s.colorHex,
          }),
        });
        storeNameMap.set(s.name.toLowerCase(), created.store.id);
      }
    }

    let importedBuilds = 0;
    for (const b of backup.builds || []) {
      const created = await request<{ build: BuildDTO }>('/api/builds', {
        method: 'POST',
        body: JSON.stringify({
          name: b.name,
          clientName: b.clientName,
          tier: b.tier,
          scope: b.scope,
          currency: b.currency,
          budgetCents: b.budgetCents,
          notes: b.notes,
        }),
      });
      const createdItems = created.build.items ?? [];
      for (const srcItem of b.items || []) {
        let target = createdItems.find((i) => i.slotKey === srcItem.slotKey);
        if (!target && srcItem.slotKey.startsWith('custom_')) {
          const added = await request<{ build: BuildDTO; createdItemId: string }>(
            `/api/builds/${created.build.id}/items`,
            {
              method: 'POST',
              body: JSON.stringify({
                section: srcItem.section,
                label: srcItem.label,
                isRequired: srcItem.isRequired,
              }),
            }
          );
          target = (added.build.items ?? []).find((i) => i.id === added.createdItemId);
        }
        if (target && srcItem.status !== 'missing') {
          const origStore = (backup.stores || []).find((s) => s.id === srcItem.storeId);
          const mappedStoreId = origStore
            ? storeNameMap.get(origStore.name.toLowerCase()) ?? null
            : null;
          await request(`/api/items/${target.id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              status: srcItem.status,
              productName: srcItem.productName,
              brand: srcItem.brand,
              specsSummary: srcItem.specsSummary,
              unitPriceCents: srcItem.unitPriceCents,
              quantity: srcItem.quantity,
              shippingCents: srcItem.shippingCents,
              storeId: mappedStoreId,
              storeCustomName: mappedStoreId ? null : srcItem.storeCustomName || origStore?.name || null,
              productUrl: srcItem.productUrl,
              imagePath: srcItem.imagePath,
              notes: srcItem.notes,
            }),
          });
        }
      }
      importedBuilds += 1;
    }

    return { importedBuilds };
  },
};
