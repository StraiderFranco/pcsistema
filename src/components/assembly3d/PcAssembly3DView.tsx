import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { BuildDTO, BuildItemDTO } from '@shared/schemas';
import { SLOT_ANCHORS_3D } from '@/components/assembly3d/anchors';
import {
  CaseChassis3D,
  CaseFans3D,
  Cooler3D,
  Cpu3D,
  DeskGenericBox3D,
  GhostWireframe3D,
  GlbOrParametric,
  GpuCard3D,
  Keyboard3D,
  Monitor3D,
  Motherboard3D,
  Mouse3D,
  PsuUnit3D,
  RamModules3D,
  StorageM23D,
  type CustomGlbOverride,
} from '@/components/assembly3d/PartModels3D';
import { formatMoney } from '@/lib/format';
import {
  Box,
  Camera,
  Eye,
  EyeOff,
  Layers,
  Pencil,
  Power,
  RotateCw,
  Trash2,
  Upload,
} from 'lucide-react';

interface PcAssembly3DViewProps {
  build: BuildDTO;
  onEditItem: (item: BuildItemDTO) => void;
}

const RGB_PRESETS = [
  { label: 'Teal', color: '#14b8a6' },
  { label: 'Ámbar', color: '#f59e0b' },
  { label: 'Blanco', color: '#f8fafc' },
  { label: 'Azul', color: '#3b82f6' },
  { label: 'Rojo', color: '#ef4444' },
];

function lerpPos(
  base: [number, number, number],
  offset: [number, number, number],
  t: number
): [number, number, number] {
  return [
    base[0] + offset[0] * t,
    base[1] + offset[1] * t,
    base[2] + offset[2] * t,
  ];
}

export function PcAssembly3DView({ build, onEditItem }: PcAssembly3DViewProps) {
  const [glassOpen, setGlassOpen] = useState(false);
  const [powerOn, setPowerOn] = useState(true);
  const [rgbColor, setRgbColor] = useState('#14b8a6');
  const [explode, setExplode] = useState(0);
  const [selectedSlotKey, setSelectedSlotKey] = useState<string>('gpu');
  const [glbOverrides, setGlbOverrides] = useState<Record<string, CustomGlbOverride>>({});

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      Object.values(glbOverrides).forEach((ov) => URL.revokeObjectURL(ov.url));
    };
  }, [glbOverrides]);

  const activeItems = useMemo(
    () =>
      (build.items ?? []).filter(
        (i) =>
          (build.scope === 'full_setup' || i.section === 'tower') &&
          Boolean(SLOT_ANCHORS_3D[i.slotKey]) &&
          i.status !== 'skipped'
      ),
    [build.items, build.scope]
  );

  const itemBySlot = useMemo(() => {
    const map = new Map<string, BuildItemDTO>();
    for (const item of activeItems) {
      map.set(item.slotKey, item);
    }
    return map;
  }, [activeItems]);

  const selectedItem = itemBySlot.get(selectedSlotKey) ?? activeItems[0] ?? null;

  const handleLoadGlb = (slotKey: string, file: File) => {
    const url = URL.createObjectURL(file);
    setGlbOverrides((prev) => {
      if (prev[slotKey]) URL.revokeObjectURL(prev[slotKey].url);
      return {
        ...prev,
        [slotKey]: {
          url,
          fileName: file.name,
          scale: 1,
          rotYDeg: 0,
        },
      };
    });
  };

  const handleRemoveGlb = (slotKey: string) => {
    setGlbOverrides((prev) => {
      const next = { ...prev };
      if (next[slotKey]) {
        URL.revokeObjectURL(next[slotKey].url);
        delete next[slotKey];
      }
      return next;
    });
  };

  const handleSnapshot = () => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${build.quoteCode}-vista-3d.png`;
    a.click();
  };

  const renderSlotMesh = (item: BuildItemDTO) => {
    const anchor = SLOT_ANCHORS_3D[item.slotKey];
    if (!anchor) return null;

    const isMissing = item.status === 'missing';
    const isSelected = selectedSlotKey === item.slotKey;
    const pos = lerpPos(anchor.position, anchor.explodeOffset, explode);
    const override = glbOverrides[item.slotKey];

    const renderParametric = () => {
      if (item.slotKey === 'case') {
        return (
          <CaseChassis3D
            glassOpen={glassOpen}
            isMissing={isMissing}
            selected={isSelected}
          />
        );
      }
      if (isMissing) {
        return (
          <GhostWireframe3D
            size={anchor.sizeHint}
            required={item.isRequired}
            selected={isSelected}
          />
        );
      }

      switch (item.slotKey) {
        case 'motherboard':
          return <Motherboard3D selected={isSelected} />;
        case 'cpu':
          return <Cpu3D />;
        case 'cooler':
          return <Cooler3D tier={build.tier} active={powerOn} rgbColor={rgbColor} />;
        case 'ram':
          return (
            <RamModules3D
              quantity={item.quantity}
              active={powerOn}
              rgbColor={rgbColor}
            />
          );
        case 'storage_primary':
          return <StorageM23D />;
        case 'gpu':
          return (
            <GpuCard3D
              tier={build.tier}
              active={powerOn}
              rgbColor={rgbColor}
              selected={isSelected}
            />
          );
        case 'psu':
          return <PsuUnit3D />;
        case 'case_fans':
          return <CaseFans3D active={powerOn} rgbColor={rgbColor} />;
        case 'monitor':
          return <Monitor3D active={powerOn} />;
        case 'keyboard':
          return <Keyboard3D active={powerOn} rgbColor={rgbColor} />;
        case 'mouse':
          return <Mouse3D active={powerOn} rgbColor={rgbColor} />;
        case 'mousepad':
          return <DeskGenericBox3D size={anchor.sizeHint} color="#181d1b" />;
        default:
          return <DeskGenericBox3D size={anchor.sizeHint} color="#28312d" />;
      }
    };

    return (
      <group
        key={item.id}
        position={pos}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedSlotKey(item.slotKey);
        }}
      >
        <GlbOrParametric
          override={override}
          sizeHint={anchor.sizeHint}
          fallback={renderParametric()}
        />
      </group>
    );
  };

  const selectedOverride = selectedItem ? glbOverrides[selectedItem.slotKey] : undefined;

  return (
    <div className="space-y-4">
      {/* 3D Controls Toolbar */}
      <div className="card-workbench flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGlassOpen((v) => !v)}
            className="btn-secondary text-xs py-1.5"
          >
            {glassOpen ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {glassOpen ? 'Cerrar vidrio' : 'Abrir vidrio'}
          </button>

          <button
            type="button"
            onClick={() => setPowerOn((v) => !v)}
            className={`btn-base text-xs px-3 py-1.5 border ${
              powerOn
                ? 'bg-accent-soft border-accent/40 text-accent'
                : 'bg-surface border-border-strong text-muted'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            {powerOn ? 'Encendido' : 'Apagado'}
          </button>

          <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-alt/50 px-2.5 py-1">
            <span className="text-[11px] font-600 text-muted">RGB:</span>
            {RGB_PRESETS.map((p) => (
              <button
                key={p.color}
                type="button"
                onClick={() => setRgbColor(p.color)}
                className={`h-4 w-4 rounded-full cursor-pointer transition-transform ${
                  rgbColor === p.color ? 'scale-125 ring-2 ring-ink' : ''
                }`}
                style={{ backgroundColor: p.color }}
                title={p.label}
              />
            ))}
          </div>

          <label className="flex items-center gap-2 rounded-lg border border-border bg-surface-alt/50 px-2.5 py-1 text-[11px] font-600 text-ink">
            <Layers className="h-3.5 w-3.5 text-accent" />
            <span>Vista Explosiva</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={explode}
              onChange={(e) => setExplode(Number(e.target.value))}
              className="w-20 accent-[var(--accent-primary)] cursor-pointer"
            />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => controlsRef.current?.reset()}
            className="btn-ghost text-xs"
            title="Centrar cámara"
          >
            <RotateCw className="h-3.5 w-3.5" />
            Centrar
          </button>
          <button type="button" onClick={handleSnapshot} className="btn-primary text-xs py-1.5">
            <Camera className="h-3.5 w-3.5" />
            Foto 3D
          </button>
        </div>
      </div>

      {/* Main 3D Viewport + Slot Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-4 items-start">
        <div
          ref={canvasWrapRef}
          className="card-workbench relative h-[500px] overflow-hidden bg-[#101614]"
        >
          <Canvas
            shadows
            gl={{ preserveDrawingBuffer: true, antialias: true }}
            camera={{
              position: build.scope === 'full_setup' ? [-1.5, 4.4, 9.2] : [6.4, 3.8, 6.2],
              fov: 42,
            }}
          >
            <color attach="background" args={['#101614']} />
            <ambientLight intensity={0.45} />
            <directionalLight
              position={[8, 12, 8]}
              intensity={1.35}
              castShadow
              shadow-mapSize={[1024, 1024]}
            />
            <directionalLight position={[-6, 5, -6]} intensity={0.45} color="#cbd5e1" />

            {powerOn && (
              <pointLight
                position={[0.4, 2.7, 0.2]}
                intensity={2.2}
                distance={6}
                color={rgbColor}
              />
            )}

            <Environment preset="studio" environmentIntensity={0.35} />

            {/* Floor or Desk when full_setup */}
            {build.scope === 'full_setup' ? (
              <mesh position={[-3.2, -0.06, 0.1]} receiveShadow>
                <boxGeometry args={[11.2, 0.12, 4.8]} />
                <meshStandardMaterial color="#1c221f" roughness={0.75} metalness={0.2} />
              </mesh>
            ) : (
              <gridHelper args={[14, 20, '#2b3831', '#1b2420']} position={[0, -0.02, 0]} />
            )}

            <ContactShadows
              position={[0, -0.01, 0]}
              opacity={0.45}
              scale={14}
              blur={2}
              far={5}
            />

            {/* PC Components & Peripherals */}
            <group>{activeItems.map((item) => renderSlotMesh(item))}</group>

            <OrbitControls
              ref={controlsRef}
              makeDefault
              target={build.scope === 'full_setup' ? [-2.2, 1.8, 0] : [0, 2.2, 0]}
              minDistance={2.8}
              maxDistance={18}
              maxPolarAngle={Math.PI / 2 + 0.15}
            />
          </Canvas>

          {/* Bottom-left Legend */}
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-2 rounded-lg bg-black/65 px-3 py-1.5 text-[11px] text-slate-200 backdrop-blur-sm">
            <span>Arrastra para rotar 360° · Rueda para zoom · Clic en pieza para editar</span>
          </div>
        </div>

        {/* Selected Component + GLB Loader Panel */}
        <div className="card-workbench p-4 space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-700 uppercase tracking-wider text-muted">
            <Box className="h-3.5 w-3.5 text-accent" />
            Inspector 3D
          </div>

          {/* Quick slot chips */}
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
            {activeItems.map((it) => {
              const isMissing = it.status === 'missing';
              const active = selectedSlotKey === it.slotKey;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setSelectedSlotKey(it.slotKey)}
                  className={`rounded-md border px-2 py-1 text-[11px] font-600 cursor-pointer transition-all ${
                    active
                      ? 'border-accent bg-accent-soft text-accent'
                      : isMissing
                        ? 'border-amber/40 bg-amber-soft/30 text-amber'
                        : 'border-border bg-surface text-muted hover:text-ink'
                  }`}
                >
                  {it.label.split('(')[0].trim()}
                </button>
              );
            })}
          </div>

          {selectedItem && (
            <div className="rounded-xl border border-border bg-surface-alt/50 p-3.5 space-y-3">
              <div>
                <div className="text-[11px] font-700 uppercase text-muted">
                  {selectedItem.label}
                </div>
                <div className="text-sm font-700 text-ink mt-0.5">
                  {selectedItem.status === 'missing'
                    ? 'Faltante (mostrado en wireframe)'
                    : selectedItem.productName || 'Sin modelo asignado'}
                </div>
                {selectedItem.status !== 'missing' && (
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-muted">
                      {selectedItem.store?.name || selectedItem.storeCustomName || 'Sin tienda'}
                    </span>
                    <span className="font-mono font-700 text-accent">
                      {formatMoney(
                        selectedItem.unitPriceCents * selectedItem.quantity +
                          selectedItem.shippingCents,
                        build.currency
                      )}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onEditItem(selectedItem)}
                className="btn-primary w-full text-xs py-1.5"
              >
                <Pencil className="h-3.5 w-3.5" />
                {selectedItem.status === 'missing'
                  ? 'Cotizar esta pieza'
                  : 'Editar precio / foto'}
              </button>

              {/* Custom .GLB Model Loader */}
              <div className="border-t border-border pt-3 space-y-2">
                <div className="text-[11px] font-700 text-ink">
                  Modelo 3D (.glb / .gltf) para este slot
                </div>
                <p className="text-[11px] text-muted leading-snug">
                  Prueba aquí tus propios modelos 3D reales descargados (ej. de Sketchfab o Blender); se ajustan automáticamente al socket.
                </p>

                {selectedOverride ? (
                  <div className="space-y-2 rounded-lg border border-accent/30 bg-surface p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-600 text-accent truncate">
                        {selectedOverride.fileName}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveGlb(selectedItem.slotKey)}
                        className="text-danger hover:underline cursor-pointer shrink-0"
                        title="Volver al modelo paramétrico"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <label className="block text-[11px] text-muted">
                      Escala ({selectedOverride.scale.toFixed(2)}x)
                      <input
                        type="range"
                        min="0.4"
                        max="2.2"
                        step="0.05"
                        value={selectedOverride.scale}
                        onChange={(e) => {
                          const scale = Number(e.target.value);
                          setGlbOverrides((prev) => ({
                            ...prev,
                            [selectedItem.slotKey]: { ...selectedOverride, scale },
                          }));
                        }}
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setGlbOverrides((prev) => ({
                          ...prev,
                          [selectedItem.slotKey]: {
                            ...selectedOverride,
                            rotYDeg: (selectedOverride.rotYDeg + 90) % 360,
                          },
                        }))
                      }
                      className="btn-secondary w-full text-[11px] py-1"
                    >
                      <RotateCw className="h-3 w-3" />
                      Rotar 90° ({selectedOverride.rotYDeg}°)
                    </button>
                  </div>
                ) : (
                  <label className="btn-secondary w-full text-xs py-1.5 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    Cargar archivo .GLB
                    <input
                      type="file"
                      accept=".glb,.gltf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleLoadGlb(selectedItem.slotKey, file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
