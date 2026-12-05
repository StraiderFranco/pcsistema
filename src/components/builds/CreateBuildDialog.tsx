import { useState } from 'react';
import { CURRENCIES, SCOPE_META, TIER_META, type BuildScope, type BuildTier } from '@shared/catalog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { cn, parseMoneyToCents } from '@/lib/format';
import { VoiceMicButton } from '@/components/ui/VoiceMicButton';
import { Monitor, Cpu } from 'lucide-react';

interface CreateBuildDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting?: boolean;
  onSubmit: (data: {
    name: string;
    clientName?: string | null;
    tier: BuildTier;
    scope: BuildScope;
    currency: string;
    budgetCents?: number | null;
    notes?: string | null;
  }) => Promise<void>;
}

export function CreateBuildDialog({
  open,
  onOpenChange,
  isSubmitting,
  onSubmit,
}: CreateBuildDialogProps) {
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [tier, setTier] = useState<BuildTier>('mid');
  const [scope, setScope] = useState<BuildScope>('tower_only');
  const [currency, setCurrency] = useState('USD');
  const [budgetRaw, setBudgetRaw] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Ingresa un nombre descriptivo para el armado.');
      return;
    }
    setError(null);
    await onSubmit({
      name: name.trim(),
      clientName: clientName.trim() || null,
      tier,
      scope,
      currency,
      budgetCents: budgetRaw.trim() ? parseMoneyToCents(budgetRaw) : null,
      notes: notes.trim() || null,
    });
    setName('');
    setClientName('');
    setBudgetRaw('');
    setNotes('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent maxWidth="max-w-xl">
        <DialogHeader>
          <DialogTitle>Nuevo Armado y Cotización</DialogTitle>
          <DialogDescription>
            Elige la gama y si cotizarás solo la PC de escritorio o el setup completo con periféricos.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-600 text-muted mb-1">
                Nombre del armado *
              </label>
              <input
                type="text"
                className="input-workbench"
                placeholder="Ej. PC Gaming 1080p / Oficina Pro"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-600 text-muted mb-1">
                Cliente / Para quién es (opcional)
              </label>
              <input
                type="text"
                className="input-workbench"
                placeholder="Ej. Uso personal / Carlos M."
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-600 text-muted mb-1.5">Gama del equipo</label>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'mid', 'high'] as const).map((t) => {
                const active = tier === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTier(t)}
                    className={cn(
                      'rounded-lg border p-2.5 text-left transition-all cursor-pointer',
                      active
                        ? 'border-accent bg-accent-soft/70 ring-1 ring-accent'
                        : 'border-border bg-surface hover:border-border-strong'
                    )}
                  >
                    <div className="text-xs font-700 text-ink">{TIER_META[t].label}</div>
                    <div className="text-[11px] text-muted leading-tight mt-1">
                      {TIER_META[t].subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-600 text-muted mb-1.5">
              ¿Qué necesitas cotizar?
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScope('tower_only')}
                className={cn(
                  'flex items-start gap-2.5 rounded-lg border p-3 text-left transition-all cursor-pointer',
                  scope === 'tower_only'
                    ? 'border-accent bg-accent-soft/70 ring-1 ring-accent'
                    : 'border-border bg-surface hover:border-border-strong'
                )}
              >
                <Cpu className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-700 text-ink">
                    {SCOPE_META.tower_only.label}
                  </div>
                  <div className="text-[11px] text-muted mt-0.5">
                    {SCOPE_META.tower_only.description}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setScope('full_setup')}
                className={cn(
                  'flex items-start gap-2.5 rounded-lg border p-3 text-left transition-all cursor-pointer',
                  scope === 'full_setup'
                    ? 'border-accent bg-accent-soft/70 ring-1 ring-accent'
                    : 'border-border bg-surface hover:border-border-strong'
                )}
              >
                <Monitor className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-700 text-ink">
                    {SCOPE_META.full_setup.label}
                  </div>
                  <div className="text-[11px] text-muted mt-0.5">
                    {SCOPE_META.full_setup.description}
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-600 text-muted mb-1">Moneda</label>
              <select
                className="input-workbench"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-600 text-muted mb-1">
                Presupuesto objetivo (opcional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input-workbench font-mono"
                placeholder="Ej. 900.00"
                value={budgetRaw}
                onChange={(e) => setBudgetRaw(e.target.value)}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-xs font-600 text-muted">
                Notas de la cotización (opcional)
              </label>
              <VoiceMicButton
                compact
                onTranscript={(spoken) =>
                  setNotes((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken))
                }
              />
            </div>
            <textarea
              rows={2}
              className="input-workbench resize-none"
              placeholder="Ej. Precios válidos por 7 días, prioridad en piezas con garantía local..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {error && (
            <div className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-600 text-danger">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Creando...' : 'Crear Armado'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
