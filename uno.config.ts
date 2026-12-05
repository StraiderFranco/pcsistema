import { defineConfig, presetIcons, presetWind3, transformerVariantGroup } from 'unocss';

export default defineConfig({
  presets: [
    presetWind3(),
    presetIcons({
      scale: 1.15,
      warn: true,
      extraProperties: {
        display: 'inline-block',
        'vertical-align': 'middle',
      },
    }),
  ],
  transformers: [transformerVariantGroup()],
  theme: {
    fontFamily: {
      sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
    },
    colors: {
      canvas: 'var(--bg-canvas)',
      surface: 'var(--bg-surface)',
      'surface-alt': 'var(--bg-surface-alt)',
      border: 'var(--border-subtle)',
      'border-strong': 'var(--border-strong)',
      ink: 'var(--text-ink)',
      muted: 'var(--text-muted)',
      accent: 'var(--accent-primary)',
      'accent-hover': 'var(--accent-primary-hover)',
      'accent-soft': 'var(--accent-primary-soft)',
      'accent-fg': 'var(--accent-fg)',
      amber: 'var(--accent-amber)',
      'amber-soft': 'var(--accent-amber-soft)',
      ok: 'var(--accent-ok)',
      'ok-soft': 'var(--accent-ok-soft)',
      danger: 'var(--accent-danger)',
      'danger-soft': 'var(--accent-danger-soft)',
      'danger-fg': 'var(--danger-fg)',
    },
  },
  shortcuts: {
    // Workbench surface & cards (inspired by DaisyUI semantic ergonomics, tuned for hardware UI)
    'card-workbench': 'bg-surface border border-border rounded-xl transition-colors duration-150',
    'card-interactive':
      'bg-surface border border-border rounded-xl transition-all duration-150 hover:border-border-strong',
    // Buttons
    'btn-base':
      'inline-flex items-center justify-center gap-2 rounded-lg font-600 text-sm transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
    'btn-primary': 'btn-base bg-accent text-accent-fg hover:bg-accent-hover px-3.5 py-2 shadow-sm',
    'btn-secondary':
      'btn-base bg-surface border border-border-strong text-ink hover:bg-surface-alt px-3.5 py-2',
    'btn-ghost': 'btn-base bg-transparent text-muted hover:text-ink hover:bg-surface-alt px-2.5 py-1.5',
    'btn-danger':
      'btn-base bg-danger-soft text-danger border border-danger/25 hover:bg-danger hover:text-danger-fg px-3 py-1.5',
    // Inputs
    'input-workbench':
      'w-full rounded-lg bg-surface border border-border-strong px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all',
    // Badges & Stat tiles
    'badge-base':
      'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-600 tracking-tight',
    'stat-tile': 'bg-surface-alt/70 border border-border rounded-lg p-3',
  },
});
