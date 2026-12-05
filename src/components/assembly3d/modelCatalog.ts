import type { BuildTier } from '@shared/catalog';

export interface Model3DPreset {
  id: string;
  slotKey: string;
  label: string;
  brandTag: string;
  accentColor: string;
  description: string;
}

export const MODEL_3D_LIBRARY: Model3DPreset[] = [
  // GPUs
  {
    id: 'gpu_rtx_triple',
    slotKey: 'gpu',
    label: 'NVIDIA RTX Triple-Fan Gaming',
    brandTag: 'NVIDIA',
    accentColor: '#22c55e',
    description: 'Disipador largo de 3 ventiladores con backplate ventilado.',
  },
  {
    id: 'gpu_rtx_founders',
    slotKey: 'gpu',
    label: 'NVIDIA RTX Founders Edition',
    brandTag: 'NVIDIA',
    accentColor: '#94a3b8',
    description: 'Chasis metálico unibody gris titanio con flujo dual.',
  },
  {
    id: 'gpu_rx_triple',
    slotKey: 'gpu',
    label: 'AMD Radeon RX Triple-Fan',
    brandTag: 'AMD',
    accentColor: '#ef4444',
    description: 'Diseño Radeon negro/rojo de 3 ventiladores para gama media/alta.',
  },
  {
    id: 'gpu_rx_dual',
    slotKey: 'gpu',
    label: 'AMD Radeon RX / RTX Dual-Fan',
    brandTag: 'DUAL',
    accentColor: '#0f766e',
    description: 'Formato compacto de 2 ventiladores ideal para mATX/ATX.',
  },
  {
    id: 'gpu_compact',
    slotKey: 'gpu',
    label: 'Gráfica Compacta 1-Fan (Gama Baja)',
    brandTag: 'ITX',
    accentColor: '#64748b',
    description: 'Perfil corto de un solo ventilador sin conector PCIe externo.',
  },

  // CPUs
  {
    id: 'cpu_amd_am5',
    slotKey: 'cpu',
    label: 'AMD Ryzen (Socket AM5 / AM4)',
    brandTag: 'AMD',
    accentColor: '#f97316',
    description: 'IHS estilo Ryzen con muescas laterales y triángulo dorado.',
  },
  {
    id: 'cpu_intel_lga',
    slotKey: 'cpu',
    label: 'Intel Core (Socket LGA1700/1851)',
    brandTag: 'INTEL',
    accentColor: '#3b82f6',
    description: 'IHS rectangular alargado estilo Intel Core.',
  },

  // Coolers
  {
    id: 'cooler_stock',
    slotKey: 'cooler',
    label: 'Disipador Stock Bajo Perfil',
    brandTag: 'AIR',
    accentColor: '#64748b',
    description: 'Disipador circular compacto incluido en gama baja/media.',
  },
  {
    id: 'cooler_tower',
    slotKey: 'cooler',
    label: 'Torre de Aire 120mm RGB',
    brandTag: 'TOWER',
    accentColor: '#14b8a6',
    description: 'Bloque de aletas de aluminio con heatpipes de cobre.',
  },
  {
    id: 'cooler_aio',
    slotKey: 'cooler',
    label: 'Refrigeración Líquida AIO (con mangueras)',
    brandTag: 'AIO',
    accentColor: '#2dd4bf',
    description: 'Bomba circular en CPU + mangueras flexibles hacia radiador superior.',
  },

  // Motherboards
  {
    id: 'mobo_dark',
    slotKey: 'motherboard',
    label: 'ATX Negra VRM Pro',
    brandTag: 'ATX',
    accentColor: '#1e293b',
    description: 'PCB negro mate con disipadores VRM oscuros y blindaje PCIe.',
  },
  {
    id: 'mobo_silver',
    slotKey: 'motherboard',
    label: 'ATX Blanca / Plata Creator',
    brandTag: 'ATX',
    accentColor: '#cbd5e1',
    description: 'Disipadores metálicos plateados estilo Creator / Aero.',
  },

  // Cases
  {
    id: 'case_black',
    slotKey: 'case',
    label: 'Torre ATX Negra Vidrio Templado',
    brandTag: 'BLACK',
    accentColor: '#0f766e',
    description: 'Chasis negro mate con cámara inferior PSU y panel de vidrio.',
  },
  {
    id: 'case_white',
    slotKey: 'case',
    label: 'Torre ATX Blanca Vidrio Templado',
    brandTag: 'WHITE',
    accentColor: '#e2e8f0',
    description: 'Chasis blanco limpio ideal para setups luminosos.',
  },
];

export function getPresetsForSlot(slotKey: string): Model3DPreset[] {
  return MODEL_3D_LIBRARY.filter((p) => p.slotKey === slotKey);
}

export function inferPresetForSlot(
  slotKey: string,
  productName: string | null | undefined,
  tier: BuildTier
): string {
  const name = (productName || '').toLowerCase();
  if (slotKey === 'gpu') {
    if (name.includes('founders')) return 'gpu_rtx_founders';
    if (name.includes('rx ') || name.includes('radeon')) {
      return tier === 'low' ? 'gpu_rx_dual' : 'gpu_rx_triple';
    }
    if (name.includes('rtx') || name.includes('geforce')) {
      return tier === 'low' ? 'gpu_compact' : 'gpu_rtx_triple';
    }
    if (tier === 'low') return 'gpu_compact';
    if (tier === 'mid') return 'gpu_rx_dual';
    return 'gpu_rtx_triple';
  }
  if (slotKey === 'cpu') {
    if (name.includes('intel') || name.includes('core i') || name.includes('ultra')) {
      return 'cpu_intel_lga';
    }
    return 'cpu_amd_am5';
  }
  if (slotKey === 'cooler') {
    if (name.includes('aio') || name.includes('liquid') || name.includes('líquid') || tier === 'high') {
      return 'cooler_aio';
    }
    if (tier === 'low' && !name.includes('torre')) return 'cooler_stock';
    return 'cooler_tower';
  }
  if (slotKey === 'motherboard') {
    if (name.includes('white') || name.includes('blanc') || name.includes('aero') || name.includes('silver')) {
      return 'mobo_silver';
    }
    return 'mobo_dark';
  }
  if (slotKey === 'case') {
    if (name.includes('white') || name.includes('blanc')) return 'case_white';
    return 'case_black';
  }
  return '';
}

export interface AssemblyStepDef {
  id: string;
  stepNumber: number;
  slotKey: string;
  isCableStep?: boolean;
  cableId?: 'atx24' | 'eps8' | 'pcie' | 'front';
  title: string;
  instruction: string;
  precisionTip: string;
}

export const ASSEMBLY_STEPS: AssemblyStepDef[] = [
  {
    id: 'step_case',
    stepNumber: 1,
    slotKey: 'case',
    title: 'Preparar el Gabinete (Torre)',
    instruction: 'Retira el panel lateral de vidrio y verifica los postes separadores (standoffs) ATX.',
    precisionTip: 'Asegúrate de tener 9 separadores instalados en las posiciones ATX para evitar cortocircuitos.',
  },
  {
    id: 'step_mobo',
    stepNumber: 2,
    slotKey: 'motherboard',
    title: 'Montar Placa Madre',
    instruction: 'Encaja el escudo I/O trasero y atornilla la placa madre sobre los separadores.',
    precisionTip: 'Aprieta los tornillos en patrón en cruz sin forzar demasiado el PCB.',
  },
  {
    id: 'step_cpu',
    stepNumber: 3,
    slotKey: 'cpu',
    title: 'Instalar Procesador (CPU)',
    instruction: 'Levanta la palanca del socket, alinea el triángulo dorado de la esquina y deja caer el CPU sin presionar.',
    precisionTip: 'Cero fuerza física: el procesador debe entrar por gravedad antes de bajar la palanca.',
  },
  {
    id: 'step_ram',
    stepNumber: 4,
    slotKey: 'ram',
    title: 'Insertar Memoria RAM',
    instruction: 'Abre los seguros de las ranuras A2 y B2 (2ª y 4ª desde el CPU) y presiona hasta oír clic.',
    precisionTip: 'Alinea la muesca inferior del módulo con la ranura para activar Dual Channel.',
  },
  {
    id: 'step_m2',
    stepNumber: 5,
    slotKey: 'storage_primary',
    title: 'Instalar SSD NVMe M.2',
    instruction: 'Inserta el SSD a 30° en el slot M.2 principal, baja hacia el poste y fija el tornillo o pestaña.',
    precisionTip: 'Si tu placa tiene disipador M.2, retira el plástico protector del thermal pad antes de cerrar.',
  },
  {
    id: 'step_cooler',
    stepNumber: 6,
    slotKey: 'cooler',
    title: 'Montar Refrigeración CPU',
    instruction: 'Aplica pasta térmica (tamaño guisante en el centro) y fija el disipador o bomba AIO en cruz.',
    precisionTip: '¡Crítico! Verifica haber quitado el sticker plástico transparente de la base de cobre.',
  },
  {
    id: 'step_psu',
    stepNumber: 7,
    slotKey: 'psu',
    title: 'Instalar Fuente de Poder (PSU)',
    instruction: 'Desliza la fuente en la cámara inferior con el ventilador hacia abajo (hacia el filtro antipolvo).',
    precisionTip: 'Conecta primero los cables modulares (24-pin, EPS 8-pin, PCIe) antes de atornillarla.',
  },
  {
    id: 'step_gpu',
    stepNumber: 8,
    slotKey: 'gpu',
    title: 'Instalar Tarjeta Gráfica (GPU)',
    instruction: 'Retira las tapas traseras del gabinete, abre el seguro PCIe x16 superior y encaja la gráfica hasta el clic.',
    precisionTip: 'Atornilla el bracket metálico al chasis para que el peso no doble el slot PCIe.',
  },
  {
    id: 'step_cables',
    stepNumber: 9,
    slotKey: 'psu',
    isCableStep: true,
    title: 'Conectar Cableado Real',
    instruction: 'Conecta: 1) ATX 24-pin al borde derecho, 2) CPU 8-pin arriba a la izquierda, 3) PCIe a la GPU y 4) Panel frontal/fans.',
    precisionTip: 'Usa los pasacables traseros y verifica que cada conector entre hasta el tope de su pestaña.',
  },
];
