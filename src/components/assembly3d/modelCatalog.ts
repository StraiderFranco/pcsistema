import type { BuildTier } from '@shared/catalog';

export interface Model3DPreset {
  id: string;
  slotKey: string;
  label: string;
  brandTag: string;
  accentColor: string;
  description: string;
  glbFile?: string;
  credit?: string;
  /** True for Wissemm697 models authored in 1m real-world units with exact socket origins */
  preserveOrigin?: boolean;
  /** Model-local rotation [rx, ry, rz] to align into Tower-local (+X front, +Y up, +Z glass) */
  baseRotation?: [number, number, number];
  /** Model-local offset [dx, dy, dz] after scaling when not using preserveOrigin */
  localOffset?: [number, number, number];
  /** Node names to hide (e.g. stray artifacts in Sketchfab meshes) */
  hideNodes?: string[];
}

export function getPublicModelUrl(glbFile: string): string {
  return `${import.meta.env.BASE_URL}models/${glbFile}`;
}

export const MODEL_3D_LIBRARY: Model3DPreset[] = [
  // GPUs
  {
    id: 'gpu_rtx_triple',
    slotKey: 'gpu',
    label: 'NVIDIA GeForce RTX 3080 (3D Real)',
    brandTag: 'RTX 3D',
    accentColor: '#22c55e',
    description: 'Modelo 3D real GeForce RTX 3080 con disipador y backplate.',
    glbFile: 'gpu-rtx3080.glb',
    credit: 'Modelo por _surovic_ (CC-BY 4.0)',
    baseRotation: [0, 0, Math.PI / 2],
    localOffset: [1.32, 0, 0.56],
  },
  {
    id: 'gpu_rx_dual',
    slotKey: 'gpu',
    label: 'GPU Dual-Fan Estándar (3D Real)',
    brandTag: 'DUAL 3D',
    accentColor: '#0f766e',
    description: 'Tarjeta gráfica compacta de 2 ventiladores encajada en PCIe.',
    glbFile: 'gpu-dual.glb',
    credit: 'Modelo MIT (pc-builder)',
    preserveOrigin: true,
  },
  {
    id: 'gpu_rx_triple',
    slotKey: 'gpu',
    label: 'AMD Radeon RX Triple-Fan (Paramétrico)',
    brandTag: 'AMD',
    accentColor: '#ef4444',
    description: 'Diseño Radeon negro/rojo de 3 ventiladores girando.',
  },
  {
    id: 'gpu_rtx_founders',
    slotKey: 'gpu',
    label: 'NVIDIA RTX Founders (Paramétrico)',
    brandTag: 'NVIDIA',
    accentColor: '#94a3b8',
    description: 'Chasis metálico unibody gris titanio con ventiladores activos.',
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
    label: 'AMD Ryzen AM5 (3D Real)',
    brandTag: 'AMD 3D',
    accentColor: '#f97316',
    description: 'Procesador AM5 detallado con contactos y IHS real.',
    glbFile: 'cpu-am5.glb',
    credit: 'Modelo MIT (pc-builder)',
    preserveOrigin: true,
  },
  {
    id: 'cpu_intel_lga',
    slotKey: 'cpu',
    label: 'Procesador Intel / LGA (3D Real)',
    brandTag: 'INTEL 3D',
    accentColor: '#3b82f6',
    description: 'Modelo 3D real detallado de procesador de escritorio.',
    glbFile: 'cpu-intel.glb',
    credit: 'Modelo por apleesee (CC-BY 4.0)',
    baseRotation: [Math.PI / 2, 0, 0],
  },

  // Motherboards
  {
    id: 'mobo_dark',
    slotKey: 'motherboard',
    label: 'Placa Madre ATX (3D Real)',
    brandTag: 'ATX 3D',
    accentColor: '#0f766e',
    description: 'Placa ATX completa con 4 slots DDR5, M.2, VRM y PCIe x16.',
    glbFile: 'mobo-atx.glb',
    credit: 'Modelo MIT (pc-builder)',
    preserveOrigin: true,
  },
  {
    id: 'mobo_silver',
    slotKey: 'motherboard',
    label: 'ATX Blanca / Plata Creator (Paramétrico)',
    brandTag: 'ATX',
    accentColor: '#cbd5e1',
    description: 'Disipadores metálicos plateados estilo Creator / Aero.',
  },

  // RAM
  {
    id: 'ram_ddr5',
    slotKey: 'ram',
    label: 'Memoria RAM DDR5 (3D Real)',
    brandTag: 'DDR5 3D',
    accentColor: '#0f766e',
    description: 'Módulo DIMM DDR5 encajado en la ranura de la placa.',
    glbFile: 'ram-ddr5.glb',
    credit: 'Modelo MIT (pc-builder)',
    preserveOrigin: true,
  },
  {
    id: 'ram_vengeance',
    slotKey: 'ram',
    label: 'Corsair Vengeance RGB Pro (3D Real)',
    brandTag: 'RGB 3D',
    accentColor: '#8b5cf6',
    description: 'Módulo real Corsair Vengeance RGB Pro.',
    glbFile: 'ram-vengeance.glb',
    credit: 'Modelo por Nouraiz (CC-BY 4.0)',
    baseRotation: [Math.PI / 2, 0, 0],
    localOffset: [0, 0, 0.16],
  },

  // Storage
  {
    id: 'ssd_m2',
    slotKey: 'storage_primary',
    label: 'SSD M.2 2280 (3D Real)',
    brandTag: 'M.2 3D',
    accentColor: '#0f766e',
    description: 'Unidad NVMe M.2 2280 encajada en la placa.',
    glbFile: 'ssd-m2.glb',
    credit: 'Modelo MIT (pc-builder)',
    preserveOrigin: true,
  },
  {
    id: 'ssd_990pro',
    slotKey: 'storage_primary',
    label: 'Samsung 990 Pro NVMe M.2 (3D Real)',
    brandTag: 'NVMe 3D',
    accentColor: '#ef4444',
    description: 'SSD M.2 NVMe Samsung 990 Pro 1TB.',
    glbFile: 'ssd-990pro.glb',
    credit: 'Modelo por lime.ball.animations (CC-BY 4.0)',
    baseRotation: [Math.PI / 2, 0, 0],
    localOffset: [0.42, 0, 0.02],
  },

  // Coolers
  {
    id: 'cooler_tower',
    slotKey: 'cooler',
    label: 'Disipador Torre 120mm (3D Real)',
    brandTag: 'AIR 3D',
    accentColor: '#14b8a6',
    description: 'Disipador torre con aletas, heatpipes y ventilador.',
    glbFile: 'cooler-tower.glb',
    credit: 'Modelo MIT (pc-builder)',
    preserveOrigin: true,
  },
  {
    id: 'cooler_aio',
    slotKey: 'cooler',
    label: 'Refrigeración Líquida AIO (3D Real)',
    brandTag: 'AIO 3D',
    accentColor: '#2dd4bf',
    description: 'Sistema líquido completo con bomba, mangueras y radiador.',
    glbFile: 'cooler-aio.glb',
    credit: 'Modelo por Denzerru (CC-BY 4.0)',
    baseRotation: [0, Math.PI / 2, 0],
    localOffset: [0.45, 0.65, 0.35],
  },
  {
    id: 'cooler_stock',
    slotKey: 'cooler',
    label: 'Disipador Stock Bajo Perfil (Paramétrico)',
    brandTag: 'STOCK',
    accentColor: '#64748b',
    description: 'Disipador circular compacto incluido en gama baja.',
  },

  // PSU
  {
    id: 'psu_atx',
    slotKey: 'psu',
    label: 'Fuente ATX 80+ Gold (3D Real)',
    brandTag: 'ATX 3D',
    accentColor: '#d97706',
    description: 'Fuente ATX semi-modular 750W dentro de la cámara inferior.',
    glbFile: 'psu-atx.glb',
    credit: 'Modelo MIT (pc-builder)',
    preserveOrigin: true,
  },
  {
    id: 'psu_pro',
    slotKey: 'psu',
    label: 'Fuente de Poder Modular (3D Real)',
    brandTag: 'PSU 3D',
    accentColor: '#0f766e',
    description: 'Fuente de poder detallada con rejilla y conectores.',
    glbFile: 'psu-pro.glb',
    credit: 'Modelo por Groovex (CC-BY 4.0)',
    baseRotation: [0, Math.PI / 2, 0],
    hideNodes: ['Object_78'],
  },

  // Fans
  {
    id: 'fan_120',
    slotKey: 'case_fans',
    label: 'Ventilador 120mm (3D Real)',
    brandTag: 'FAN 3D',
    accentColor: '#0f766e',
    description: 'Ventilador frontal 120mm.',
    glbFile: 'fan-120.glb',
    credit: 'Modelo MIT (pc-builder)',
    preserveOrigin: true,
  },

  // Cases
  {
    id: 'case_black',
    slotKey: 'case',
    label: 'Gabinete ATX Vidrio (Tapa Móvil)',
    brandTag: 'INTERACTIVO',
    accentColor: '#0f766e',
    description: 'Chasis negro con tapa de vidrio templado que puedes abrir.',
  },
  {
    id: 'case_atx_glb',
    slotKey: 'case',
    label: 'Gabinete Mid-Tower ATX (3D Real)',
    brandTag: 'CASE 3D',
    accentColor: '#1e293b',
    description: 'Modelo 3D real de gabinete ATX con pasacables y bahías.',
    glbFile: 'case-atx.glb',
    credit: 'Modelo MIT (pc-builder)',
    preserveOrigin: true,
  },
  {
    id: 'case_white',
    slotKey: 'case',
    label: 'Torre ATX Blanca Vidrio (Tapa Móvil)',
    brandTag: 'WHITE',
    accentColor: '#94a3b8',
    description: 'Chasis blanco limpio ideal para setups luminosos.',
  },
];

export function getPresetsForSlot(slotKey: string): Model3DPreset[] {
  return MODEL_3D_LIBRARY.filter((p) => p.slotKey === slotKey);
}

export function getPresetById(id: string): Model3DPreset | undefined {
  return MODEL_3D_LIBRARY.find((p) => p.id === id);
}

export function inferPresetForSlot(
  slotKey: string,
  productName: string | null | undefined,
  tier: BuildTier
): string {
  const name = (productName || '').toLowerCase();
  if (slotKey === 'gpu') {
    if (name.includes('founders')) return 'gpu_rtx_founders';
    if (name.includes('rtx') || name.includes('geforce') || tier === 'high') {
      return 'gpu_rtx_triple';
    }
    if (name.includes('rx') || name.includes('radeon')) {
      return 'gpu_rx_dual';
    }
    return tier === 'low' ? 'gpu_compact' : 'gpu_rx_dual';
  }
  if (slotKey === 'cpu') {
    if (name.includes('intel') || name.includes('core i') || name.includes('ultra')) {
      return 'cpu_intel_lga';
    }
    return 'cpu_amd_am5';
  }
  if (slotKey === 'motherboard') {
    if (name.includes('white') || name.includes('blanc') || name.includes('aero')) {
      return 'mobo_silver';
    }
    return 'mobo_dark';
  }
  if (slotKey === 'ram') {
    if (name.includes('vengeance') || name.includes('corsair')) {
      return 'ram_vengeance';
    }
    return 'ram_ddr5';
  }
  if (slotKey === 'storage_primary') {
    if (name.includes('990') || name.includes('samsung') || tier === 'high') {
      return 'ssd_990pro';
    }
    return 'ssd_m2';
  }
  if (slotKey === 'cooler') {
    if (name.includes('aio') || name.includes('liquid') || name.includes('líquid') || tier === 'high') {
      return 'cooler_aio';
    }
    if (tier === 'low' && !name.includes('torre')) return 'cooler_stock';
    return 'cooler_tower';
  }
  if (slotKey === 'psu') {
    return tier === 'low' ? 'psu_atx' : 'psu_atx';
  }
  if (slotKey === 'case_fans') {
    return 'fan_120';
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
