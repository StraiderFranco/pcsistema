import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { TIER_META, type BuildScope, type BuildTier } from '@shared/catalog';
import type { BuildItemDTO } from '@shared/schemas';
import { api } from '@/lib/api';
import type { BackupPayload } from '@/lib/localStore';
import { CreateBuildDialog } from '@/components/builds/CreateBuildDialog';
import { StoresDialog } from '@/components/builds/StoresDialog';
import { ItemEditorSheet } from '@/components/editor/ItemEditorSheet';
import { BuildSummaryPanel } from '@/components/summary/BuildSummaryPanel';

const PdfPreviewModal = lazy(() =>
  import('@/components/pdf/PdfPreviewModal').then((m) => ({
    default: m.PdfPreviewModal,
  }))
);
import { BuildWorkbench } from '@/components/workbench/BuildWorkbench';
import { WorkbenchHeader } from '@/components/workbench/WorkbenchHeader';
import {
  useBuild,
  useBuildMutations,
  useBuilds,
  useLibrary,
  useStores,
} from '@/hooks/useBuilds';
import { formatMoney } from '@/lib/format';
import { Cpu, Layers, Plus } from 'lucide-react';

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('pcsistema-theme') === 'dark';
  });
  const [selectedBuildId, setSelectedBuildId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [storesOpen, setStoresOpen] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('pcsistema-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const { data: builds = [], isLoading: loadingBuilds } = useBuilds();
  const effectiveBuildId =
    selectedBuildId && builds.some((b) => b.id === selectedBuildId)
      ? selectedBuildId
      : builds[0]?.id ?? null;

  const { data: activeBuild, isLoading: loadingBuildDetail } = useBuild(effectiveBuildId);
  const { data: stores = [] } = useStores();
  const { data: libraryItems = [] } = useLibrary();

  const qc = useQueryClient();
  const mutations = useBuildMutations(effectiveBuildId);

  const handleExportBackup = async () => {
    const backup = await api.exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pcsistema-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      const res = await api.importBackup(parsed);
      await qc.invalidateQueries();
      window.alert(`Se importaron ${res.importedBuilds} armado(s) correctamente.`);
    } catch (err) {
      window.alert(
        err instanceof Error ? `Error al importar respaldo: ${err.message}` : 'Archivo JSON inválido'
      );
    }
  };

  const editingItem = useMemo(() => {
    if (!editingItemId || !activeBuild?.items) return null;
    return activeBuild.items.find((i) => i.id === editingItemId) ?? null;
  }, [editingItemId, activeBuild]);

  const missingRequiredItems = useMemo(() => {
    if (!activeBuild?.items) return [];
    return activeBuild.items.filter(
      (i) =>
        (activeBuild.scope === 'full_setup' || i.section === 'tower') &&
        i.isRequired &&
        i.status === 'missing'
    );
  }, [activeBuild]);

  const handleCreateBuild = async (payload: Parameters<typeof mutations.createBuild.mutateAsync>[0]) => {
    const res = await mutations.createBuild.mutateAsync(payload);
    setSelectedBuildId(res.build.id);
  };

  const handleQuickTogglePurchased = async (item: BuildItemDTO) => {
    const nextStatus = item.status === 'purchased' ? 'quoted' : 'purchased';
    await mutations.updateItem.mutateAsync({
      id: item.id,
      payload: { status: nextStatus },
    });
  };

  const handleQuickSkip = async (item: BuildItemDTO) => {
    await mutations.updateItem.mutateAsync({
      id: item.id,
      payload: { status: 'skipped' },
    });
  };

  const handleChangeScope = async (scope: BuildScope) => {
    if (!activeBuild) return;
    await mutations.updateBuild.mutateAsync({
      id: activeBuild.id,
      payload: { scope },
    });
  };

  const handleChangeTier = async (tier: BuildTier) => {
    if (!activeBuild) return;
    await mutations.updateBuild.mutateAsync({
      id: activeBuild.id,
      payload: { tier },
    });
  };

  const handleDuplicateBuild = async () => {
    if (!activeBuild) return;
    const res = await mutations.duplicateBuild.mutateAsync(activeBuild.id);
    setSelectedBuildId(res.build.id);
  };

  const handleDeleteBuild = async () => {
    if (!activeBuild) return;
    const ok = window.confirm(
      `¿Eliminar el armado "${activeBuild.name}" (${activeBuild.quoteCode})? Esta acción borrará también sus imágenes locales.`
    );
    if (!ok) return;
    await mutations.deleteBuild.mutateAsync(activeBuild.id);
    setSelectedBuildId(null);
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <WorkbenchHeader
        builds={builds}
        activeBuild={activeBuild ?? null}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onSelectBuild={setSelectedBuildId}
        onOpenNewBuild={() => setCreateOpen(true)}
        onOpenStores={() => setStoresOpen(true)}
        onOpenPdfPreview={() => setPdfOpen(true)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onChangeScope={handleChangeScope}
        onChangeTier={handleChangeTier}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {loadingBuilds ? (
          <div className="card-workbench p-12 text-center text-sm text-muted">
            Cargando tus armados locales...
          </div>
        ) : builds.length === 0 ? (
          <div className="card-workbench bg-workbench-grid mx-auto max-w-2xl p-8 sm:p-12 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-fg shadow-sm">
              <Cpu className="h-7 w-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-800 tracking-tight text-ink">
                Empieza tu primera cotización de PC
              </h1>
              <p className="text-sm text-muted max-w-lg mx-auto">
                Crea armados para <strong>Gama Baja, Media o Alta</strong>, elige si cotizas{' '}
                <strong>Solo Torre</strong> o <strong>PC + Periféricos</strong>, registra precios,
                tiendas e imágenes, y exporta un PDF listo para mostrar.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
              {(['low', 'mid', 'high'] as const).map((t) => (
                <div key={t} className="rounded-xl border border-border bg-surface p-3.5">
                  <span className={`badge-base ${TIER_META[t].badgeClass}`}>
                    {TIER_META[t].label}
                  </span>
                  <p className="mt-2 text-xs text-muted">{TIER_META[t].subtitle}</p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn-primary px-5 py-2.5 text-sm"
            >
              <Plus className="h-4 w-4" />
              Crear mi Primer Armado
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Quick switcher strip when having multiple builds */}
            {builds.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <span className="inline-flex items-center gap-1 text-xs font-700 text-muted shrink-0 mr-1">
                  <Layers className="h-3.5 w-3.5" />
                  Tus armados:
                </span>
                {builds.map((b) => {
                  const isActive = b.id === effectiveBuildId;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBuildId(b.id)}
                      className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-600 transition-all cursor-pointer flex items-center gap-2 ${
                        isActive
                          ? 'border-accent bg-accent-soft/70 text-ink'
                          : 'border-border bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      <span className="font-mono text-[11px]">{b.quoteCode}</span>
                      <span>{b.name}</span>
                      <span className="font-mono font-700 text-accent">
                        {formatMoney(b.summary.totalCents, b.currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {loadingBuildDetail || !activeBuild ? (
              <div className="card-workbench p-12 text-center text-sm text-muted">
                Cargando detalle del armado...
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
                <BuildWorkbench
                  build={activeBuild}
                  onEditItem={(item) => setEditingItemId(item.id)}
                  onQuickTogglePurchased={handleQuickTogglePurchased}
                  onQuickSkip={handleQuickSkip}
                  onAddCustomSlot={(section, label) =>
                    mutations.addCustomItem.mutateAsync({
                      buildId: activeBuild.id,
                      payload: { section, label, isRequired: false },
                    })
                  }
                  onUpdateBuildNotes={(notes) =>
                    mutations.updateBuild.mutateAsync({
                      id: activeBuild.id,
                      payload: { notes },
                    })
                  }
                  onActivatePeripherals={() => handleChangeScope('full_setup')}
                  onDuplicateBuild={handleDuplicateBuild}
                  onDeleteBuild={handleDeleteBuild}
                />

                <BuildSummaryPanel
                  build={activeBuild}
                  missingRequiredItems={missingRequiredItems}
                  onSelectItem={(item) => setEditingItemId(item.id)}
                  onOpenPdfPreview={() => setPdfOpen(true)}
                />
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modals & Drawers */}
      <CreateBuildDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        isSubmitting={mutations.createBuild.isPending}
        onSubmit={handleCreateBuild}
      />

      <StoresDialog
        open={storesOpen}
        onOpenChange={setStoresOpen}
        stores={stores}
        onCreateStore={(data) => mutations.createStore.mutateAsync(data)}
        onDeleteStore={(id) => mutations.deleteStore.mutateAsync(id)}
      />

      <ItemEditorSheet
        item={editingItem}
        currency={activeBuild?.currency ?? 'USD'}
        stores={stores}
        libraryItems={libraryItems}
        onClose={() => setEditingItemId(null)}
        onSave={(itemId, payload) =>
          mutations.updateItem.mutateAsync({ id: itemId, payload })
        }
        onApplyLibrary={(itemId, libraryId) =>
          mutations.applyLibraryItem.mutateAsync({ itemId, libraryId })
        }
        onDeleteOrReset={(itemId) => mutations.deleteOrResetItem.mutateAsync(itemId)}
        onOpenStores={() => setStoresOpen(true)}
      />

      {activeBuild && pdfOpen && (
        <Suspense fallback={null}>
          <PdfPreviewModal
            open={pdfOpen}
            onOpenChange={setPdfOpen}
            build={activeBuild}
          />
        </Suspense>
      )}
    </div>
  );
}
export default App;
