import { useCallback, useEffect, useState } from 'react';
import type { BuildItemDTO, LibraryComponentDTO, StoreDTO } from '@shared/schemas';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/Sheet';
import { VoiceMicButton } from '@/components/ui/VoiceMicButton';
import { api } from '@/lib/api';
import { centsToInputString, formatMoney, parseMoneyToCents } from '@/lib/format';
import {
  BookmarkPlus,
  ClipboardPaste,
  ImagePlus,
  Library,
  Link2,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';

interface ItemEditorSheetProps {
  item: BuildItemDTO | null;
  currency: string;
  stores: StoreDTO[];
  libraryItems: LibraryComponentDTO[];
  onClose: () => void;
  onSave: (
    itemId: string,
    payload: Parameters<typeof api.updateItem>[1]
  ) => Promise<unknown>;
  onApplyLibrary: (itemId: string, libraryId: string) => Promise<unknown>;
  onDeleteOrReset: (itemId: string) => Promise<unknown>;
  onOpenStores: () => void;
}

/** Converts WebP (or oversized images) to PNG/JPG in browser so PDF rendering always succeeds. */
async function normalizeImageFileForPdf(file: File): Promise<File> {
  if (file.type === 'image/png' || file.type === 'image/jpeg') {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxW = 1200;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], 'component.png', { type: 'image/png' }));
        },
        'image/png',
        0.92
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export function ItemEditorSheet({
  item,
  currency,
  stores,
  libraryItems,
  onClose,
  onSave,
  onApplyLibrary,
  onDeleteOrReset,
  onOpenStores,
}: ItemEditorSheetProps) {
  const [status, setStatus] = useState<'missing' | 'quoted' | 'purchased' | 'skipped'>('quoted');
  const [productName, setProductName] = useState('');
  const [brand, setBrand] = useState('');
  const [specsSummary, setSpecsSummary] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [shippingInput, setShippingInput] = useState('');
  const [storeId, setStoreId] = useState('');
  const [storeCustomName, setStoreCustomName] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [notes, setNotes] = useState('');
  const [saveToLibrary, setSaveToLibrary] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    setStatus(item.status === 'missing' ? 'quoted' : item.status);
    setProductName(item.productName ?? '');
    setBrand(item.brand ?? '');
    setSpecsSummary(item.specsSummary ?? '');
    setPriceInput(centsToInputString(item.unitPriceCents));
    setQuantity(item.quantity || 1);
    setShippingInput(centsToInputString(item.shippingCents));
    setStoreId(item.storeId ?? '');
    setStoreCustomName(item.storeCustomName ?? '');
    setProductUrl(item.productUrl ?? '');
    setImagePath(item.imagePath ?? null);
    setImageUrlInput('');
    setNotes(item.notes ?? '');
    setSaveToLibrary(false);
    setError(null);
  }, [item]);

  const handleUploadFile = useCallback(
    async (rawFile: File) => {
      if (!item) return;
      setError(null);
      setUploading(true);
      try {
        const file = await normalizeImageFileForPdf(rawFile);
        const res = await api.uploadImageFile(file, item.buildId, item.id);
        setImagePath(res.imagePath);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo subir la imagen');
      } finally {
        setUploading(false);
      }
    },
    [item]
  );

  // Support Ctrl+V image paste anywhere inside the open sheet
  useEffect(() => {
    if (!item) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const clipItem of items) {
        if (clipItem.type.startsWith('image/')) {
          const file = clipItem.getAsFile();
          if (file) {
            e.preventDefault();
            handleUploadFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [item, handleUploadFile]);

  const handleImportImageUrl = async () => {
    if (!item || !imageUrlInput.trim()) return;
    setError(null);
    setUploading(true);
    try {
      const res = await api.uploadImageFromUrl(imageUrlInput.trim(), item.buildId, item.id);
      setImagePath(res.imagePath);
      setImageUrlInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al descargar imagen');
    } finally {
      setUploading(false);
    }
  };

  if (!item) return null;

  const matchingLibrary = libraryItems.filter((l) => l.slotKey === item.slotKey);
  const unitCents = parseMoneyToCents(priceInput);
  const shippingCents = parseMoneyToCents(shippingInput);
  const computedLineTotal = unitCents * Math.max(1, quantity) + shippingCents;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== 'skipped' && status !== 'missing' && productName.trim().length === 0) {
      setError('Ingresa el nombre o modelo del componente.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(item.id, {
        status,
        productName: productName.trim() || null,
        brand: brand.trim() || null,
        specsSummary: specsSummary.trim() || null,
        unitPriceCents: unitCents,
        quantity: Math.max(1, quantity),
        shippingCents,
        storeId: storeId || null,
        storeCustomName: storeId ? null : storeCustomName.trim() || null,
        productUrl: productUrl.trim() || null,
        imagePath,
        notes: notes.trim() || null,
        saveToLibrary,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{item.label}</SheetTitle>
          <SheetDescription>
            Ingresa precio, tienda donde comprarlo y su foto (puedes pegar con Ctrl+V).
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* Quick Library Picker */}
          {matchingLibrary.length > 0 && (
            <div className="rounded-lg border border-accent/30 bg-accent-soft/40 p-3">
              <div className="flex items-center gap-1.5 text-xs font-700 text-accent mb-2">
                <Library className="h-3.5 w-3.5" />
                Reutilizar desde tu Biblioteca ({matchingLibrary.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {matchingLibrary.slice(0, 5).map((lib) => (
                  <button
                    key={lib.id}
                    type="button"
                    onClick={async () => {
                      await onApplyLibrary(item.id, lib.id);
                      onClose();
                    }}
                    className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-600 text-ink hover:border-accent transition-colors cursor-pointer"
                  >
                    {lib.productName} ·{' '}
                    <span className="font-mono text-accent">
                      {formatMoney(lib.lastPriceCents, currency)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Status */}
          <div>
            <label className="block text-xs font-600 text-muted mb-1">Estado de la pieza</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'quoted', label: 'Cotizado' },
                  { id: 'purchased', label: 'Comprado' },
                  { id: 'missing', label: 'Faltante' },
                  { id: 'skipped', label: 'Omitido' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatus(opt.id)}
                  className={`rounded-lg border py-1.5 text-xs font-600 cursor-pointer transition-all ${
                    status === opt.id
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border bg-surface text-muted hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Product Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-600 text-muted mb-1">
                Nombre / Modelo *
              </label>
              <input
                type="text"
                className="input-workbench"
                placeholder="Ej. Ryzen 5 7600 / RTX 4060 Dual"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-600 text-muted mb-1">Marca</label>
              <input
                type="text"
                className="input-workbench"
                placeholder="Ej. AMD, ASUS"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-600 text-muted mb-1">
              Especificaciones clave (salen en el PDF)
            </label>
            <input
              type="text"
              className="input-workbench"
              placeholder="Ej. 6 Núcleos / AM5 / 65W / Incluye disipador"
              value={specsSummary}
              onChange={(e) => setSpecsSummary(e.target.value)}
            />
          </div>

          {/* Price / Qty / Shipping */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-600 text-muted mb-1">
                Precio unitario ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input-workbench font-mono"
                placeholder="0.00"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-600 text-muted mb-1">Cantidad</label>
              <input
                type="number"
                min="1"
                max="99"
                className="input-workbench font-mono"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            <div>
              <label className="block text-xs font-600 text-muted mb-1">Envío</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input-workbench font-mono"
                placeholder="0.00"
                value={shippingInput}
                onChange={(e) => setShippingInput(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-surface-alt/70 px-3 py-2 text-xs">
            <span className="font-600 text-muted">Subtotal de esta línea:</span>
            <span className="font-mono text-sm font-700 text-ink tabular-nums">
              {formatMoney(computedLineTotal, currency)}
            </span>
          </div>

          {/* Store / Where to buy */}
          <div className="space-y-2.5 rounded-xl border border-border bg-surface-alt/40 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-700 text-ink">¿Dónde se comprará?</span>
              <button
                type="button"
                onClick={onOpenStores}
                className="text-xs font-600 text-accent hover:underline cursor-pointer"
              >
                + Gestionar tiendas
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-600 text-muted mb-1">
                  Tienda guardada
                </label>
                <select
                  className="input-workbench"
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                >
                  <option value="">-- Otra / Escribir manual --</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              {!storeId && (
                <div>
                  <label className="block text-[11px] font-600 text-muted mb-1">
                    Nombre de tienda / lugar
                  </label>
                  <input
                    type="text"
                    className="input-workbench"
                    placeholder="Ej. Tienda Centro Local 5"
                    value={storeCustomName}
                    onChange={(e) => setStoreCustomName(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-600 text-muted mb-1">
                Enlace del producto (URL)
              </label>
              <div className="relative">
                <Link2 className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
                <input
                  type="url"
                  className="input-workbench pl-9"
                  placeholder="https://..."
                  value={productUrl}
                  onChange={(e) => setProductUrl(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Image Upload */}
          <div className="space-y-2.5 rounded-xl border border-border bg-surface-alt/40 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-700 text-ink flex items-center gap-1.5">
                <ImagePlus className="h-4 w-4 text-accent" />
                Imagen del componente
              </span>
              <span className="text-[11px] text-muted flex items-center gap-1">
                <ClipboardPaste className="h-3 w-3" />
                Ctrl+V para pegar captura
              </span>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleUploadFile(file);
              }}
              className="flex flex-col sm:flex-row items-center gap-3 rounded-lg border border-dashed border-border-strong bg-surface p-3"
            >
              <div className="h-20 w-20 shrink-0 rounded-lg border border-border bg-white flex items-center justify-center overflow-hidden">
                {imagePath ? (
                  <img
                    src={imagePath}
                    alt="Vista previa"
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <ImagePlus className="h-6 w-6 text-muted/40" />
                )}
              </div>

              <div className="flex-1 space-y-2 w-full">
                <div className="flex flex-wrap gap-2">
                  <label className="btn-secondary text-xs cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Subiendo...' : 'Elegir archivo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadFile(file);
                      }}
                    />
                  </label>
                  {imagePath && (
                    <button
                      type="button"
                      onClick={() => setImagePath(null)}
                      className="btn-ghost text-xs text-danger hover:bg-danger-soft"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Quitar foto
                    </button>
                  )}
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="url"
                    className="input-workbench text-xs py-1.5"
                    placeholder="O pega URL de imagen y presiona Importar"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-secondary text-xs shrink-0 py-1.5"
                    disabled={uploading || !imageUrlInput.trim()}
                    onClick={handleImportImageUrl}
                  >
                    Importar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-xs font-600 text-muted">
                Notas adicionales (garantía, sucursal, compatibilidad)
              </label>
              <VoiceMicButton
                onTranscript={(spoken) =>
                  setNotes((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken))
                }
              />
            </div>
            <textarea
              rows={2}
              className="input-workbench resize-none"
              placeholder="Escribe o dicta por voz..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-600 text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={saveToLibrary}
              onChange={(e) => setSaveToLibrary(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent-primary)] rounded"
            />
            <BookmarkPlus className="h-3.5 w-3.5 text-accent" />
            Guardar esta pieza en mi Biblioteca local para futuros armados
          </label>

          {error && (
            <div className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-600 text-danger">
              {error}
            </div>
          )}

          <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t border-border bg-surface pt-3 pb-2">
            <button
              type="button"
              onClick={async () => {
                await onDeleteOrReset(item.id);
                onClose();
              }}
              className="btn-ghost text-xs text-danger hover:bg-danger-soft"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {item.slotKey.startsWith('custom_') ? 'Eliminar slot' : 'Vaciar slot'}
            </button>

            <div className="flex gap-2">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="btn-primary" disabled={saving || uploading}>
                {saving ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
