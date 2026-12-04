import { useState } from 'react';
import type { StoreDTO } from '@shared/schemas';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Globe, MapPin, Plus, Store, Trash2 } from 'lucide-react';

interface StoresDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stores: StoreDTO[];
  onCreateStore: (data: {
    name: string;
    type: 'online' | 'physical' | 'both';
    websiteUrl?: string | null;
    locationNotes?: string | null;
    colorHex?: string;
  }) => Promise<unknown>;
  onDeleteStore: (id: string) => Promise<unknown>;
}

const STORE_COLORS = ['#0F766E', '#D97706', '#2563EB', '#7C3AED', '#BE123C', '#475569'];

export function StoresDialog({
  open,
  onOpenChange,
  stores,
  onCreateStore,
  onDeleteStore,
}: StoresDialogProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<'online' | 'physical' | 'both'>('online');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [locationNotes, setLocationNotes] = useState('');
  const [colorHex, setColorHex] = useState('#0F766E');
  const [busy, setBusy] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setBusy(true);
    try {
      await onCreateStore({
        name: name.trim(),
        type,
        websiteUrl: websiteUrl.trim() || null,
        locationNotes: locationNotes.trim() || null,
        colorHex,
      });
      setName('');
      setWebsiteUrl('');
      setLocationNotes('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent maxWidth="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-accent" />
            Catálogo de Tiendas y Lugares de Compra
          </DialogTitle>
          <DialogDescription>
            Registra tiendas en línea o locales físicos donde cotizas tus componentes.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Form */}
          <form onSubmit={handleAdd} className="space-y-3 rounded-xl border border-border bg-surface-alt/50 p-4">
            <div className="text-xs font-700 uppercase tracking-wider text-muted">
              Agregar tienda
            </div>
            <div>
              <label className="block text-xs font-600 text-muted mb-1">Nombre *</label>
              <input
                type="text"
                className="input-workbench"
                placeholder="Ej. DDTech / Cyberpuerta / Plaza Centro"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-600 text-muted mb-1">Modalidad</label>
              <select
                className="input-workbench"
                value={type}
                onChange={(e) => setType(e.target.value as 'online' | 'physical' | 'both')}
              >
                <option value="online">Tienda en línea</option>
                <option value="physical">Tienda física</option>
                <option value="both">Ambos (Web + Sucursal)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-600 text-muted mb-1">Sitio Web (opcional)</label>
              <input
                type="url"
                className="input-workbench"
                placeholder="https://..."
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-600 text-muted mb-1">
                Sucursal / Notas (opcional)
              </label>
              <input
                type="text"
                className="input-workbench"
                placeholder="Ej. Local 14, envío gratis > $99"
                value={locationNotes}
                onChange={(e) => setLocationNotes(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-600 text-muted mb-1.5">Color distintivo</label>
              <div className="flex gap-2">
                {STORE_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColorHex(hex)}
                    className={`h-6 w-6 rounded-full cursor-pointer transition-transform ${
                      colorHex === hex ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface scale-110' : ''
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              <Plus className="h-4 w-4" />
              {busy ? 'Guardando...' : 'Agregar Tienda'}
            </button>
          </form>

          {/* List */}
          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            <div className="text-xs font-700 uppercase tracking-wider text-muted mb-1">
              Tiendas guardadas ({stores.length})
            </div>
            {stores.map((s) => (
              <div
                key={s.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-border bg-surface p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: s.colorHex }}
                    />
                    <span className="text-sm font-700 text-ink truncate">{s.name}</span>
                    <span className="badge-base bg-surface-alt text-muted text-[10px]">
                      {s.type === 'online'
                        ? 'Online'
                        : s.type === 'physical'
                          ? 'Física'
                          : 'Mixta'}
                    </span>
                  </div>
                  {s.websiteUrl && (
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-accent truncate">
                      <Globe className="h-3 w-3 shrink-0" />
                      <span className="truncate">{s.websiteUrl}</span>
                    </div>
                  )}
                  {s.locationNotes && (
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span>{s.locationNotes}</span>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteStore(s.id)}
                  className="rounded-md p-1.5 text-muted hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
                  title="Eliminar tienda"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
