import { TIER_META, type BuildScope, type BuildTier } from '@shared/catalog';
import type { BuildDTO } from '@shared/schemas';
import { Switch } from '@/components/ui/Switch';
import {
  Cpu,
  Download,
  FileText,
  Monitor,
  Moon,
  Plus,
  Store,
  Sun,
  Upload,
} from 'lucide-react';

interface WorkbenchHeaderProps {
  builds: BuildDTO[];
  activeBuild: BuildDTO | null;
  darkMode: boolean;
  onToggleDark: () => void;
  onSelectBuild: (id: string) => void;
  onOpenNewBuild: () => void;
  onOpenStores: () => void;
  onOpenPdfPreview: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onChangeScope: (scope: BuildScope) => void;
  onChangeTier: (tier: BuildTier) => void;
}

export function WorkbenchHeader({
  builds,
  activeBuild,
  darkMode,
  onToggleDark,
  onSelectBuild,
  onOpenNewBuild,
  onOpenStores,
  onOpenPdfPreview,
  onExportBackup,
  onImportBackup,
  onChangeScope,
  onChangeTier,
}: WorkbenchHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand & Build Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-fg shadow-sm">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-800 tracking-tight text-ink leading-none">
                PC SISTEMA
              </div>
              <div className="text-[11px] font-500 text-muted mt-0.5">
                Cotizador Workbench
              </div>
            </div>
          </div>

          <div className="hidden sm:block h-6 w-px bg-border" />

          {builds.length > 0 && activeBuild && (
            <div className="flex items-center gap-2">
              <select
                aria-label="Seleccionar armado"
                className="rounded-lg border border-border-strong bg-surface-alt/60 px-3 py-1.5 text-sm font-600 text-ink focus:outline-none focus:border-accent max-w-[260px]"
                value={activeBuild.id}
                onChange={(e) => onSelectBuild(e.target.value)}
              >
                {builds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.quoteCode} — {b.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Cambiar gama"
                className={`badge-base cursor-pointer py-1 px-2.5 text-xs ${TIER_META[activeBuild.tier].badgeClass}`}
                value={activeBuild.tier}
                onChange={(e) => onChangeTier(e.target.value as BuildTier)}
              >
                <option value="low">Gama Baja</option>
                <option value="mid">Gama Media</option>
                <option value="high">Gama Alta</option>
              </select>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {activeBuild && (
            <label
              className="flex items-center gap-2 rounded-lg border border-border bg-surface-alt/60 px-3 py-1.5 text-xs font-600 text-ink cursor-pointer"
              title="Alterna entre Solo Torre o PC Completa con Periféricos"
            >
              <Monitor className="h-3.5 w-3.5 text-accent" />
              <span className="hidden md:inline">Incluir Periféricos</span>
              <span className="md:hidden">Periféricos</span>
              <Switch
                checked={activeBuild.scope === 'full_setup'}
                onCheckedChange={(checked) =>
                  onChangeScope(checked ? 'full_setup' : 'tower_only')
                }
              />
            </label>
          )}

          <button type="button" className="btn-secondary" onClick={onOpenStores}>
            <Store className="h-4 w-4 text-accent" />
            <span className="hidden sm:inline">Tiendas</span>
          </button>

          <button
            type="button"
            className="btn-ghost border border-border rounded-lg px-2.5 py-2 text-xs"
            onClick={onExportBackup}
            title="Descargar respaldo JSON con todos los armados e imágenes"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Respaldo</span>
          </button>

          <label
            className="btn-ghost border border-border rounded-lg px-2.5 py-2 text-xs cursor-pointer"
            title="Importar archivo JSON de armado"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Importar</span>
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportBackup(file);
                e.target.value = '';
              }}
            />
          </label>

          <button type="button" className="btn-secondary" onClick={onOpenNewBuild}>
            <Plus className="h-4 w-4" />
            <span>Nuevo Armado</span>
          </button>

          {activeBuild && (
            <button type="button" className="btn-primary" onClick={onOpenPdfPreview}>
              <FileText className="h-4 w-4" />
              <span>Vista Previa PDF</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDark}
            className="btn-ghost border border-border rounded-lg p-2"
            title={darkMode ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            aria-label="Alternar tema"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
