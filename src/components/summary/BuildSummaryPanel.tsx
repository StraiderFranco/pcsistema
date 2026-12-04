import type { BuildDTO, BuildItemDTO } from '@shared/schemas';
import { cn, formatMoney } from '@/lib/format';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  ShoppingBag,
  Store,
} from 'lucide-react';

interface BuildSummaryPanelProps {
  build: BuildDTO;
  missingRequiredItems: BuildItemDTO[];
  onSelectItem: (item: BuildItemDTO) => void;
  onOpenPdfPreview: () => void;
}

export function BuildSummaryPanel({
  build,
  missingRequiredItems,
  onSelectItem,
  onOpenPdfPreview,
}: BuildSummaryPanelProps) {
  const { summary } = build;
  const budgetCents = build.budgetCents;
  const budgetRatio =
    budgetCents && budgetCents > 0 ? Math.round((summary.totalCents / budgetCents) * 100) : null;
  const overBudget = budgetCents ? summary.totalCents > budgetCents : false;

  return (
    <aside className="space-y-4 lg:sticky lg:top-20">
      {/* Total Card */}
      <div className="card-workbench p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-700 uppercase tracking-wider text-muted">
            Resumen de Cotización
          </span>
          <span className="font-mono text-xs font-700 text-accent bg-accent-soft px-2 py-0.5 rounded">
            {build.quoteCode}
          </span>
        </div>

        <div>
          <div className="text-xs text-muted">Total acumulado</div>
          <div className="font-mono text-3xl font-800 tracking-tight text-ink tabular-nums mt-0.5">
            {formatMoney(summary.totalCents, build.currency)}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-muted">
            <span>Piezas: {formatMoney(summary.subtotalCents, build.currency)}</span>
            <span>Envíos: {formatMoney(summary.shippingTotalCents, build.currency)}</span>
          </div>
        </div>

        {budgetCents !== null && budgetCents > 0 && (
          <div className="rounded-lg border border-border bg-surface-alt/60 p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-600 text-muted">Presupuesto objetivo</span>
              <span className="font-mono font-700 text-ink tabular-nums">
                {formatMoney(budgetCents, build.currency)}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-border">
              <div
                className={cn(
                  'h-full transition-all duration-300',
                  overBudget ? 'bg-danger' : 'bg-accent'
                )}
                style={{ width: `${Math.min(100, budgetRatio ?? 0)}%` }}
              />
            </div>
            <div
              className={cn(
                'text-[11px] font-600',
                overBudget ? 'text-danger' : 'text-ok'
              )}
            >
              {overBudget
                ? `Excedido por ${formatMoney(summary.totalCents - budgetCents, build.currency)}`
                : `Disponible: ${formatMoney(budgetCents - summary.totalCents, build.currency)}`}
            </div>
          </div>
        )}

        {summary.purchasedCents > 0 && (
          <div className="flex items-center justify-between rounded-lg bg-ok-soft/70 px-3 py-2 text-xs font-600 text-ok">
            <span className="flex items-center gap-1.5">
              <ShoppingBag className="h-3.5 w-3.5" />
              Ya comprado ({summary.purchasedCount})
            </span>
            <span className="font-mono font-700 tabular-nums">
              {formatMoney(summary.purchasedCents, build.currency)}
            </span>
          </div>
        )}

        <button type="button" onClick={onOpenPdfPreview} className="btn-primary w-full py-2.5">
          <FileText className="h-4 w-4" />
          Vista Previa y Exportar PDF
        </button>
      </div>

      {/* What's Missing Checklist */}
      <div className="card-workbench p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-700 uppercase tracking-wider text-muted">
            ¿Qué falta para completarla?
          </span>
          <span className="font-mono text-xs font-700 text-ink">
            {summary.completionPercent}%
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
          <div
            className={cn(
              'h-full transition-all duration-300',
              missingRequiredItems.length === 0 ? 'bg-ok' : 'bg-amber'
            )}
            style={{ width: `${summary.completionPercent}%` }}
          />
        </div>

        {missingRequiredItems.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg bg-ok-soft/60 p-2.5 text-xs font-600 text-ok">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            ¡Todas las piezas esenciales están cotizadas! Listo para exportar PDF.
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-600 text-amber">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Faltan {missingRequiredItems.length} partes esenciales:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {missingRequiredItems.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectItem(m)}
                  className="rounded-md border border-amber/30 bg-amber-soft/50 px-2 py-1 text-[11px] font-600 text-ink hover:border-amber transition-colors cursor-pointer"
                >
                  + {m.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Breakdown by Store */}
      <div className="card-workbench p-4 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-700 uppercase tracking-wider text-muted">
          <Store className="h-3.5 w-3.5 text-accent" />
          Plan de Compras por Tienda
        </div>

        {summary.byStore.length === 0 ? (
          <p className="text-xs text-muted">
            Agrega precios y tiendas a tus piezas para ver cuánto gastarás en cada lugar.
          </p>
        ) : (
          <div className="space-y-2">
            {summary.byStore.map((st) => (
              <div
                key={st.storeKey}
                className="flex items-center justify-between rounded-lg bg-surface-alt/60 px-3 py-2 text-xs"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-2 font-700 text-ink truncate">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: st.storeColor }}
                    />
                    <span className="truncate">{st.storeName}</span>
                  </div>
                  <div className="text-[11px] text-muted pl-4.5">
                    {st.itemsCount} {st.itemsCount === 1 ? 'pieza' : 'piezas'}
                    {st.locationNotes ? ` · ${st.locationNotes}` : ''}
                  </div>
                </div>
                <span className="font-mono font-700 text-ink tabular-nums shrink-0">
                  {formatMoney(st.totalCents, build.currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
