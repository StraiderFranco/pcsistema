export type BuildTier = 'low' | 'mid' | 'high';
export type BuildScope = 'tower_only' | 'full_setup';
export type SlotSection = 'tower' | 'peripheral';
export type ItemStatus = 'missing' | 'quoted' | 'purchased' | 'skipped';

export interface CatalogSlotDefinition {
  slotKey: string;
  section: SlotSection;
  label: string;
  shortTag: string;
  sortOrder: number;
  description: string;
  requiredByTier: Record<BuildTier, boolean>;
  recommendedByTier: Record<BuildTier, boolean>;
}

export const TIER_META: Record<
  BuildTier,
  { label: string; subtitle: string; badgeClass: string; pdfAccent: string }
> = {
  low: {
    label: 'Gama Baja',
    subtitle: 'Oficina, estudio, multimedia y eSports ligeros',
    badgeClass: 'bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    pdfAccent: '#475569',
  },
  mid: {
    label: 'Gama Media',
    subtitle: 'Gaming 1080p/1440p fluido, edición y multitarea',
    badgeClass: 'bg-accent-soft text-accent border border-accent/30',
    pdfAccent: '#0F766E',
  },
  high: {
    label: 'Gama Alta',
    subtitle: 'Gaming 1440p/4K ultra, render 3D, IA y workstation',
    badgeClass: 'bg-amber-soft text-amber border border-amber/30',
    pdfAccent: '#B45309',
  },
};

export const SCOPE_META: Record<BuildScope, { label: string; description: string }> = {
  tower_only: {
    label: 'Solo PC (Torre)',
    description: 'Únicamente componentes internos y gabinete',
  },
  full_setup: {
    label: 'PC + Periféricos',
    description: 'Torre completa más monitor, teclado, mouse y accesorios',
  },
};

export const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD ($) — Dólar' },
  { code: 'MXN', symbol: '$', label: 'MXN ($) — Peso Mexicano' },
  { code: 'COP', symbol: '$', label: 'COP ($) — Peso Colombiano' },
  { code: 'PEN', symbol: 'S/', label: 'PEN (S/) — Sol Peruano' },
  { code: 'ARS', symbol: '$', label: 'ARS ($) — Peso Argentino' },
  { code: 'CLP', symbol: '$', label: 'CLP ($) — Peso Chileno' },
  { code: 'EUR', symbol: '€', label: 'EUR (€) — Euro' },
] as const;

export const CATALOG_SLOTS: CatalogSlotDefinition[] = [
  // Torre / PC de Escritorio
  {
    slotKey: 'cpu',
    section: 'tower',
    label: 'Procesador (CPU)',
    shortTag: 'CPU',
    sortOrder: 1,
    description: 'Cerebro de la PC; verifica socket y si incluye disipador de fábrica.',
    requiredByTier: { low: true, mid: true, high: true },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'motherboard',
    section: 'tower',
    label: 'Placa Madre (Motherboard)',
    shortTag: 'MOBO',
    sortOrder: 2,
    description: 'Compatibilidad de socket, formato (ATX/mATX/ITX) y tipo de RAM.',
    requiredByTier: { low: true, mid: true, high: true },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'ram',
    section: 'tower',
    label: 'Memoria RAM',
    shortTag: 'RAM',
    sortOrder: 3,
    description: 'DDR4 o DDR5; puedes usar Cantidad = 2 si compras módulos sueltos.',
    requiredByTier: { low: true, mid: true, high: true },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'storage_primary',
    section: 'tower',
    label: 'Almacenamiento Principal (SSD / NVMe)',
    shortTag: 'SSD',
    sortOrder: 4,
    description: 'Unidad principal para sistema operativo y aplicaciones.',
    requiredByTier: { low: true, mid: true, high: true },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'gpu',
    section: 'tower',
    label: 'Tarjeta Gráfica (GPU)',
    shortTag: 'GPU',
    sortOrder: 5,
    description: 'Opcional en Gama Baja si usas gráficos integrados; clave en Media/Alta.',
    requiredByTier: { low: false, mid: true, high: true },
    recommendedByTier: { low: false, mid: true, high: true },
  },
  {
    slotKey: 'psu',
    section: 'tower',
    label: 'Fuente de Poder (PSU)',
    shortTag: 'PSU',
    sortOrder: 6,
    description: 'Wattaje suficiente + certificación 80 Plus (Bronze/Gold).',
    requiredByTier: { low: true, mid: true, high: true },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'case',
    section: 'tower',
    label: 'Gabinete (Case)',
    shortTag: 'CASE',
    sortOrder: 7,
    description: 'Revisa el largo máximo de GPU y formato de placa compatible.',
    requiredByTier: { low: true, mid: true, high: true },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'cooler',
    section: 'tower',
    label: 'Refrigeración CPU (Cooler / Líquida)',
    shortTag: 'COOLER',
    sortOrder: 8,
    description: 'Disipador por aire o enfriamiento líquido AIO.',
    requiredByTier: { low: false, mid: false, high: true },
    recommendedByTier: { low: false, mid: true, high: true },
  },
  {
    slotKey: 'storage_secondary',
    section: 'tower',
    label: 'Almacenamiento Secundario (SSD / HDD)',
    shortTag: 'HDD/SSD',
    sortOrder: 9,
    description: 'Disco extra para biblioteca de juegos, proyectos o respaldos.',
    requiredByTier: { low: false, mid: false, high: false },
    recommendedByTier: { low: false, mid: false, high: true },
  },
  {
    slotKey: 'case_fans',
    section: 'tower',
    label: 'Ventiladores Adicionales',
    shortTag: 'FANS',
    sortOrder: 10,
    description: 'Ventiladores extra para mejorar flujo de aire interno.',
    requiredByTier: { low: false, mid: false, high: false },
    recommendedByTier: { low: false, mid: true, high: true },
  },
  {
    slotKey: 'thermal_paste',
    section: 'tower',
    label: 'Pasta Térmica / Extras Internos',
    shortTag: 'EXTRA',
    sortOrder: 11,
    description: 'Pasta térmica de alto rendimiento, tarjeta Wi-Fi PCIe o cables.',
    requiredByTier: { low: false, mid: false, high: false },
    recommendedByTier: { low: false, mid: false, high: false },
  },

  // Periféricos (activos en full_setup)
  {
    slotKey: 'monitor',
    section: 'peripheral',
    label: 'Monitor',
    shortTag: 'MON',
    sortOrder: 12,
    description: 'Resolución, tasa de refresco (Hz) y tipo de panel (IPS/VA/OLED).',
    requiredByTier: { low: true, mid: true, high: true },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'keyboard',
    section: 'peripheral',
    label: 'Teclado',
    shortTag: 'KEYB',
    sortOrder: 13,
    description: 'Mecánico, membrana, formato (60%/TKL/100%) e idioma.',
    requiredByTier: { low: true, mid: true, high: true },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'mouse',
    section: 'peripheral',
    label: 'Mouse',
    shortTag: 'MOUSE',
    sortOrder: 14,
    description: 'Cableado o inalámbrico, sensor y peso.',
    requiredByTier: { low: true, mid: true, high: true },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'audio',
    section: 'peripheral',
    label: 'Audífonos / Headset',
    shortTag: 'AUDIO',
    sortOrder: 15,
    description: 'Diadema gamer, estudio o IEMs con micrófono.',
    requiredByTier: { low: false, mid: false, high: false },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'mousepad',
    section: 'peripheral',
    label: 'Mousepad',
    shortTag: 'PAD',
    sortOrder: 16,
    description: 'Tapete estándar o tamaño XL de escritorio.',
    requiredByTier: { low: false, mid: false, high: false },
    recommendedByTier: { low: false, mid: true, high: true },
  },
  {
    slotKey: 'speakers',
    section: 'peripheral',
    label: 'Parlantes / Bocinas',
    shortTag: 'SPK',
    sortOrder: 17,
    description: 'Sistema 2.0, 2.1 o barra de sonido.',
    requiredByTier: { low: false, mid: false, high: false },
    recommendedByTier: { low: false, mid: false, high: false },
  },
  {
    slotKey: 'webcam',
    section: 'peripheral',
    label: 'Webcam / Micrófono Dedicado',
    shortTag: 'CAM/MIC',
    sortOrder: 18,
    description: 'Para videollamadas, clases o streaming.',
    requiredByTier: { low: false, mid: false, high: false },
    recommendedByTier: { low: false, mid: false, high: true },
  },
  {
    slotKey: 'ups',
    section: 'peripheral',
    label: 'Regulador / No-Break (UPS)',
    shortTag: 'UPS',
    sortOrder: 19,
    description: 'Protección eléctrica contra apagones y variaciones de voltaje.',
    requiredByTier: { low: false, mid: false, high: false },
    recommendedByTier: { low: true, mid: true, high: true },
  },
  {
    slotKey: 'extra_peripheral',
    section: 'peripheral',
    label: 'Otros Periféricos / Adaptadores',
    shortTag: 'ACC',
    sortOrder: 20,
    description: 'Cables DisplayPort/HDMI, adaptador Wi-Fi USB, brazo de monitor, etc.',
    requiredByTier: { low: false, mid: false, high: false },
    recommendedByTier: { low: false, mid: false, high: false },
  },
];

export function getSlotsForBuild(_tier: BuildTier, scope: BuildScope): CatalogSlotDefinition[] {
  return CATALOG_SLOTS.filter((slot) => scope === 'full_setup' || slot.section === 'tower');
}
