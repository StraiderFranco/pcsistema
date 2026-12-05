import { CATALOG_SLOTS } from '@shared/catalog';
import type { BuildItemDTO } from '@shared/schemas';
import { cn, formatMoney } from '@/lib/format';
import {
  CheckCircle2,
  CircleDashed,
  ExternalLink,
  ImageOff,
  Pencil,
  Plus,
  SkipForward,
  Store,
} from 'lucide-react';

interface SlotCardProps {
  item: BuildItemDTO;
  currency: string;
  onEdit: (item: BuildItemDTO) => void;
  onQuickTogglePurchased: (item: BuildItemDTO) => void;
  onQuickSkip: (item: BuildItemDTO) => void;
}

export function SlotCard({
  item,
  currency,
  onEdit,
  onQuickTogglePurchased,
  onQuickSkip,
}: SlotCardProps) {
  const catalogMeta = CATALOG_SLOTS.find((s) => s.slotKey === item.slotKey);
  const shortTag = catalogMeta?.shortTag ?? 'EXTRA';
  const lineTotal = item.unitPriceCents * item.quantity + item.shippingCents;
  const storeName = item.store?.name || item.storeCustomName || null;

  const isMissing = item.status === 'missing';
  const isPurchased = item.status === 'purchased';
  const isSkipped = item.status === 'skipped';

  return (
    <div
      className={cn(
        'group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 transition-all',
        isMissing && item.isRequired && 'border-amber/40 bg-amber-soft/20 hover:border-amber',
        isMissing && !item.isRequired && 'border-dashed border-border-strong bg-surface hover:border-accent/60',
        (item.status === 'quoted' || isPurchased) && 'border-border bg-surface hover:border-border-strong',
        isSkipped && 'border-border/60 bg-surface-alt/40 opacity-70'
      )}
    >
      {/* Left: Image + Info */}
      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
        {/* Thumbnail */}
        <button
          type="button"
          onClick={() => onEdit(item)}
          className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-alt flex items-center justify-center cursor-pointer group-hover:border-accent/50 transition-colors"
          title="Editar componente e imagen"
        >
          {item.imagePath ? (
            <img
              src={item.imagePath}
              alt={item.productName || item.label}
              className="h-full w-full object-contain p-1 bg-white"
              loading="lazy"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-muted">
              {isMissing ? (
                <span className="font-mono text-[11px] font-700 tracking-wider">{shortTag}</span>
              ) : (
                <ImageOff className="h-4 w-4 opacity-50" />
              )}
            </div>
          )}
        </button>

        {/* Details */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-700 uppercase tracking-wide text-muted">
              {item.label}
            </span>
            {item.isRequired ? (
              <span className="badge-base bg-surface-alt text-ink text-[10px] py-0 px-1.5">
                Requerido
              </span>
            ) : (
              <span className="badge-base bg-surface-alt text-muted text-[10px] py-0 px-1.5">
                Opcional
              </span>
            )}

            {isMissing && (
              <span
                className={cn(
                  'badge-base text-[10px] py-0 px-1.5',
                  item.isRequired
                    ? 'bg-amber-soft text-amber'
                    : 'bg-surface-alt text-muted'
                )}
              >
                <CircleDashed className="h-3 w-3" />
                Faltante
              </span>
            )}
            {isPurchased && (
              <span className="badge-base bg-ok-soft text-ok text-[10px] py-0 px-1.5">
                <CheckCircle2 className="h-3 w-3" />
                Comprado
              </span>
            )}
            {isSkipped && (
              <span className="badge-base bg-surface-alt text-muted text-[10px] py-0 px-1.5">
                <SkipForward className="h-3 w-3" />
                Omitido / Ya lo tengo
              </span>
            )}
          </div>

          {isMissing ? (
            <div className="mt-1 text-xs text-muted">
              {catalogMeta?.description || 'Componente pendiente de buscar y cotizar.'}
            </div>
          ) : isSkipped ? (
            <div className="mt-1 text-xs text-muted italic">
              No se incluirá en el presupuesto ni en el PDF.
            </div>
          ) : (
            <div className="mt-1">
              <div className="text-sm font-700 text-ink truncate">
                {item.brand ? `${item.brand} · ` : ''}
                {item.productName || 'Sin nombre de modelo'}
              </div>
              {item.specsSummary && (
                <div className="text-xs text-muted truncate mt-0.5">{item.specsSummary}</div>
              )}
              {item.notes && (
                <div className="mt-1 rounded border-l-2 border-accent bg-surface-alt/60 px-2 py-0.5 text-[11px] text-ink/90 line-clamp-2">
                  <span className="font-700 text-muted">Nota:</span> {item.notes}
                </div>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                {storeName && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-surface-alt px-2 py-0.5 font-600 text-ink">
                    <Store
                      className="h-3 w-3"
                      style={{ color: item.store?.colorHex || '#0F766E' }}
                    />
                    {storeName}
                  </span>
                )}
                {item.productUrl && (
                  <a
                    href={item.productUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-accent hover:underline font-600"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink className="h-3 w-3" />
                    Ver enlace
                  </a>
                )}
                {item.quantity > 1 && (
                  <span className="font-mono text-[11px] text-muted">
                    {item.quantity} × {formatMoney(item.unitPriceCents, currency)}
                  </span>
                )}
                {item.shippingCents > 0 && (
                  <span className="font-mono text-[11px] text-muted">
                    + {formatMoney(item.shippingCents, currency)} envío
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Price + Actions */}
      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/60">
        {!isMissing && !isSkipped ? (
          <div className="text-right">
            <div className="font-mono text-base font-700 text-ink tabular-nums">
              {formatMoney(lineTotal, currency)}
            </div>
          </div>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-1.5">
          {isMissing ? (
            <>
              <button
                type="button"
                className="btn-ghost text-xs px-2 py-1"
                onClick={() => onQuickSkip(item)}
                title="Marcar como Ya lo tengo / No aplica"
              >
                Omitir
              </button>
              <button
                type="button"
                className="btn-primary text-xs px-3 py-1.5"
                onClick={() => onEdit(item)}
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar pieza
              </button>
            </>
          ) : (
            <>
              {!isSkipped && (
                <button
                  type="button"
                  onClick={() => onQuickTogglePurchased(item)}
                  className={cn(
                    'btn-base text-xs px-2.5 py-1 border',
                    isPurchased
                      ? 'bg-ok-soft border-ok/30 text-ok'
                      : 'bg-surface border-border-strong text-muted hover:text-ink'
                  )}
                  title={isPurchased ? 'Marcar como solo cotizado' : 'Marcar como comprado'}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isPurchased ? 'Comprado' : '¿Comprado?'}
                </button>
              )}
              <button
                type="button"
                className="btn-secondary text-xs px-2.5 py-1"
                onClick={() => onEdit(item)}
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
