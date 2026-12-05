import { lazy, Suspense, useMemo, useState } from 'react';
import { SCOPE_META, TIER_META } from '@shared/catalog';
import type { BuildDTO, BuildItemDTO } from '@shared/schemas';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { VoiceMicButton } from '@/components/ui/VoiceMicButton';
import { SlotCard } from '@/components/workbench/SlotCard';
import {
  Box,
  Copy,
  Cpu,
  ListChecks,
  Loader2,
  Monitor,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';

const PcAssembly3DView = lazy(() =>
  import('@/components/assembly3d/PcAssembly3DView').then((m) => ({
    default: m.PcAssembly3DView,
  }))
);

interface BuildWorkbenchProps {
  build: BuildDTO;
  onEditItem: (item: BuildItemDTO) => void;
  onQuickTogglePurchased: (item: BuildItemDTO) => void;
  onQuickSkip: (item: BuildItemDTO) => void;
  onAddCustomSlot: (section: 'tower' | 'peripheral', label: string) => Promise<unknown>;
  onUpdateBuildNotes: (notes: string | null) => Promise<unknown>;
  onActivatePeripherals: () => void;
  onDuplicateBuild: () => void;
  onDeleteBuild: () => void;
}

type FilterTab = 'all' | 'missing' | 'ready' | 'skipped';

export function BuildWorkbench({
  build,
  onEditItem,
  onQuickTogglePurchased,
  onQuickSkip,
  onAddCustomSlot,
  onUpdateBuildNotes,
  onActivatePeripherals,
  onDuplicateBuild,
  onDeleteBuild,
}: BuildWorkbenchProps) {
  const [viewMode, setViewMode] = useState<'list' | '3d'>('list');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [addingSection, setAddingSection] = useState<'tower' | 'peripheral' | null>(null);
  const [customLabel, setCustomLabel] = useState('');
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');

  const allItems = build.items ?? [];
  const activeScopeItems = useMemo(
    () =>
      allItems.filter(
        (i) => build.scope === 'full_setup' || i.section === 'tower'
      ),
    [allItems, build.scope]
  );

  const counts = useMemo(() => {
    const missing = activeScopeItems.filter((i) => i.status === 'missing').length;
    const ready = activeScopeItems.filter(
      (i) => i.status === 'quoted' || i.status === 'purchased'
    ).length;
    const skipped = activeScopeItems.filter((i) => i.status === 'skipped').length;
    return { all: activeScopeItems.length, missing, ready, skipped };
  }, [activeScopeItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeScopeItems.filter((item) => {
      if (filterTab === 'missing' && item.status !== 'missing') return false;
      if (
        filterTab === 'ready' &&
        item.status !== 'quoted' &&
        item.status !== 'purchased'
      ) {
        return false;
      }
      if (filterTab === 'skipped' && item.status !== 'skipped') return false;

      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        (item.productName || '').toLowerCase().includes(q) ||
        (item.brand || '').toLowerCase().includes(q) ||
        (item.store?.name || item.storeCustomName || '').toLowerCase().includes(q)
      );
    });
  }, [activeScopeItems, filterTab, search]);

  const towerItems = filteredItems.filter((i) => i.section === 'tower');
  const peripheralItems = filteredItems.filter((i) => i.section === 'peripheral');

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingSection || customLabel.trim().length < 2) return;
    await onAddCustomSlot(addingSection, customLabel.trim());
    setCustomLabel('');
    setAddingSection(null);
  };

  return (
    <div className="space-y-5">
      {/* Build Info Header Card */}
      <div className="card-workbench p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-800 tracking-tight text-ink">{build.name}</h1>
              <span className={`badge-base ${TIER_META[build.tier].badgeClass}`}>
                {TIER_META[build.tier].label}
              </span>
              <span className="badge-base bg-surface-alt text-muted">
                {SCOPE_META[build.scope].label}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              {build.clientName && (
                <span>
                  Para: <strong className="text-ink">{build.clientName}</strong>
                </span>
              )}
              <span>Moneda: {build.currency}</span>
              {!editingNotes && (
                <button
                  type="button"
                  onClick={() => {
                    setNotesDraft(build.notes ?? '');
                    setEditingNotes(true);
                  }}
                  className="inline-flex items-center gap-1 text-accent hover:underline cursor-pointer"
                >
                  <Pencil className="h-3 w-3" />
                  {build.notes ? `Nota: ${build.notes}` : 'Agregar nota del armado'}
                </button>
              )}
            </div>
            {editingNotes && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onUpdateBuildNotes(notesDraft.trim() || null);
                  setEditingNotes(false);
                }}
                className="mt-2.5 flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  className="input-workbench flex-1 min-w-[240px] py-1.5 text-xs"
                  placeholder="Ej. Precios válidos por 7 días, armado incluye instalación de Windows..."
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  autoFocus
                />
                <VoiceMicButton
                  compact
                  onTranscript={(spoken) =>
                    setNotesDraft((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken))
                  }
                />
                <button type="submit" className="btn-primary text-xs py-1.5">
                  Guardar nota
                </button>
                <button
                  type="button"
                  className="btn-ghost text-xs py-1.5"
                  onClick={() => setEditingNotes(false)}
                >
                  Cancelar
                </button>
              </form>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <div className="inline-flex rounded-lg border border-border bg-surface-alt/70 p-0.5 mr-1">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-600 cursor-pointer transition-all ${
                  viewMode === 'list'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" />
                Lista
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-600 cursor-pointer transition-all ${
                  viewMode === '3d'
                    ? 'bg-accent text-accent-fg shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                Ensamblaje 3D
              </button>
            </div>

            <button
              type="button"
              onClick={onDuplicateBuild}
              className="btn-secondary text-xs px-2.5 py-1.5"
              title="Duplicar armado para comparar otra gama o tienda"
            >
              <Copy className="h-3.5 w-3.5" />
              Duplicar
            </button>
            <button
              type="button"
              onClick={onDeleteBuild}
              className="btn-danger text-xs px-2.5 py-1.5"
              title="Eliminar este armado"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Filter Bar (visible in List view) */}
        {viewMode === 'list' && (
          <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-3 pt-4 border-t border-border">
            <Tabs value={filterTab} onValueChange={(v) => setFilterTab(v as FilterTab)}>
              <TabsList>
                <TabsTrigger value="all">Todos ({counts.all})</TabsTrigger>
                <TabsTrigger value="missing">Faltantes ({counts.missing})</TabsTrigger>
                <TabsTrigger value="ready">Cotizados ({counts.ready})</TabsTrigger>
                <TabsTrigger value="skipped">Omitidos ({counts.skipped})</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
              <input
                type="search"
                className="input-workbench pl-9 py-1.5 text-xs"
                placeholder="Buscar componente o tienda..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {viewMode === '3d' ? (
        <Suspense
          fallback={
            <div className="card-workbench flex h-[480px] items-center justify-center gap-2 text-sm font-600 text-muted">
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
              Cargando visor de ensamblaje 3D...
            </div>
          }
        >
          <PcAssembly3DView build={build} onEditItem={onEditItem} />
        </Suspense>
      ) : (
        <>

      {/* Custom Slot Inline Form */}
      {addingSection && (
        <form
          onSubmit={handleAddCustom}
          className="card-workbench flex flex-wrap items-center gap-2 p-3 border-accent/40 bg-accent-soft/20"
        >
          <span className="text-xs font-700 text-accent">
            Nuevo slot ({addingSection === 'tower' ? 'Torre' : 'Periférico'}):
          </span>
          <input
            type="text"
            className="input-workbench flex-1 min-w-[200px] py-1.5 text-xs"
            placeholder="Ej. Segundo Monitor / Capturadora / Adaptador Wi-Fi"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            autoFocus
          />
          <button type="submit" className="btn-primary text-xs py-1.5">
            Agregar
          </button>
          <button
            type="button"
            className="btn-ghost text-xs py-1.5"
            onClick={() => setAddingSection(null)}
          >
            Cancelar
          </button>
        </form>
      )}

      {/* Section 1: Tower */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-800 uppercase tracking-wider text-ink">
              PC de Escritorio (Torre)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setAddingSection('tower')}
            className="btn-ghost text-xs text-accent"
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar parte extra
          </button>
        </div>

        <div className="space-y-2">
          {towerItems.length === 0 ? (
            <div className="card-workbench p-6 text-center text-xs text-muted">
              No hay componentes de torre que coincidan con el filtro actual.
            </div>
          ) : (
            towerItems.map((item) => (
              <SlotCard
                key={item.id}
                item={item}
                currency={build.currency}
                onEdit={onEditItem}
                onQuickTogglePurchased={onQuickTogglePurchased}
                onQuickSkip={onQuickSkip}
              />
            ))
          )}
        </div>
      </section>

      {/* Section 2: Peripherals */}
      {build.scope === 'full_setup' ? (
        <section className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Monitor className="h-4 w-4 text-accent" />
              <h2 className="text-sm font-800 uppercase tracking-wider text-ink">
                Periféricos y Complementos
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setAddingSection('peripheral')}
              className="btn-ghost text-xs text-accent"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar periférico
            </button>
          </div>

          <div className="space-y-2">
            {peripheralItems.length === 0 ? (
              <div className="card-workbench p-6 text-center text-xs text-muted">
                No hay periféricos que coincidan con el filtro actual.
              </div>
            ) : (
              peripheralItems.map((item) => (
                <SlotCard
                  key={item.id}
                  item={item}
                  currency={build.currency}
                  onEdit={onEditItem}
                  onQuickTogglePurchased={onQuickTogglePurchased}
                  onQuickSkip={onQuickSkip}
                />
              ))
            )}
          </div>
        </section>
      ) : (
        <div className="card-workbench flex flex-col sm:flex-row items-center justify-between gap-3 border-dashed p-4 bg-surface-alt/40">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Monitor className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-700 text-ink">
                Modo actual: Solo PC de Escritorio (Torre)
              </div>
              <div className="text-[11px] text-muted">
                ¿Necesitas cotizar también monitor, teclado, mouse, audífonos o UPS?
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onActivatePeripherals}
            className="btn-secondary text-xs shrink-0"
          >
            + Incluir Periféricos
          </button>
        </div>
      )}
        </>
      )}
    </div>
  );
}
