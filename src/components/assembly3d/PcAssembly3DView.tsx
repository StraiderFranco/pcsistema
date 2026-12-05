import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { BuildDTO, BuildItemDTO } from '@shared/schemas';
import { SLOT_ANCHORS_3D } from '@/components/assembly3d/anchors';
import { Cables3D } from '@/components/assembly3d/Cables3D';
import {
  ASSEMBLY_STEPS,
  getPresetById,
  getPresetsForSlot,
  getPublicModelUrl,
  inferPresetForSlot,
} from '@/components/assembly3d/modelCatalog';
import {
  AnimatedSlotGroup,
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
import { cn, formatMoney } from '@/lib/format';
import {
  Box,
  Cable,
  Camera,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Focus,
  Gamepad2,
  Layers,
  Maximize2,
  Minimize2,
  Pencil,
  Power,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';

interface PcAssembly3DViewProps {
  build: BuildDTO;
  onEditItem: (item: BuildItemDTO) => void;
}

type SceneMode = 'full' | 'isolate' | 'game';

const RGB_PRESETS = [
  { label: 'Teal', color: '#14b8a6' },
  { label: 'Ámbar', color: '#f59e0b' },
  { label: 'Blanco', color: '#f8fafc' },
  { label: 'Azul', color: '#3b82f6' },
  { label: 'Rojo', color: '#ef4444' },
];

const PRESET_STORAGE_KEY = 'pcsistema-3d-presets';

function loadSavedPresets(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(PRESET_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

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

function CameraModeAdjuster({
  sceneMode,
  isFullSetup,
}: {
  sceneMode: SceneMode;
  isFullSetup: boolean;
}) {
  const { camera } = useThree();
  useEffect(() => {
    if (sceneMode === 'isolate') {
      camera.position.set(-2.8, 2.5, 2.8);
    } else if (sceneMode === 'game') {
      camera.position.set(-5.6, 3.3, 4.4);
    } else if (isFullSetup) {
      camera.position.set(-4.5, 4.2, 8.8);
    } else {
      camera.position.set(-5.8, 3.4, 5.2);
    }
    camera.updateProjectionMatrix();
  }, [sceneMode, isFullSetup, camera]);
  return null;
}

export function PcAssembly3DView({ build, onEditItem }: PcAssembly3DViewProps) {
  const [sceneMode, setSceneMode] = useState<SceneMode>('full');
  const [glassOpen, setGlassOpen] = useState(false);
  const [powerOn, setPowerOn] = useState(true);
  const [showCables, setShowCables] = useState(true);
  const [rgbColor, setRgbColor] = useState('#14b8a6');
  const [explode, setExplode] = useState(0);
  const [selectedSlotKey, setSelectedSlotKey] = useState<string>('gpu');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Assembly Game state
  const [gameStepIndex, setGameStepIndex] = useState(0);
  const [installedSlots, setInstalledSlots] = useState<Record<string, boolean>>({});
  const [cablesConnected, setCablesConnected] = useState(false);

  // Model presets & custom GLBs
  const [savedPresets, setSavedPresets] = useState<Record<string, string>>(loadSavedPresets);
  const [glbOverrides, setGlbOverrides] = useState<Record<string, CustomGlbOverride>>({});

  const rootContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    return () => {
      Object.values(glbOverrides).forEach((ov) => URL.revokeObjectURL(ov.url));
    };
  }, [glbOverrides]);

  const toggleFullscreen = async () => {
    const el = rootContainerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback CSS fullscreen overlay if browser blocks native fullscreen
      setIsFullscreen((v) => !v);
    }
  };

  const startAssemblyGame = () => {
    setSceneMode('game');
    setGlassOpen(true);
    setExplode(0);
    setGameStepIndex(0);
    setInstalledSlots({});
    setCablesConnected(false);
    setSelectedSlotKey('case');
  };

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

  const resolvePresetForItem = (item: BuildItemDTO): string => {
    return (
      savedPresets[item.id] ||
      inferPresetForSlot(item.slotKey, item.productName, build.tier)
    );
  };

  const handleSelectPreset = (itemId: string, presetId: string) => {
    const next = { ...savedPresets, [itemId]: presetId };
    setSavedPresets(next);
    try {
      localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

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

  const currentGameStep = ASSEMBLY_STEPS[gameStepIndex] ?? null;
  const gameCompleted = sceneMode === 'game' && gameStepIndex >= ASSEMBLY_STEPS.length;

  const advanceGameStep = () => {
    if (!currentGameStep) return;
    if (currentGameStep.isCableStep) {
      setCablesConnected(true);
    } else {
      setInstalledSlots((prev) => ({ ...prev, [currentGameStep.slotKey]: true }));
    }
    const nextIdx = gameStepIndex + 1;
    setGameStepIndex(nextIdx);
    if (ASSEMBLY_STEPS[nextIdx]) {
      setSelectedSlotKey(ASSEMBLY_STEPS[nextIdx].slotKey);
    }
  };

  const renderParametricPart = (item: BuildItemDTO, forceSolid = false) => {
    const anchor = SLOT_ANCHORS_3D[item.slotKey];
    const isMissing = !forceSolid && item.status === 'missing';
    const isSelected = selectedSlotKey === item.slotKey;
    const preset = resolvePresetForItem(item);

    if (item.slotKey === 'case') {
      return (
        <CaseChassis3D
          glassOpen={sceneMode === 'isolate' ? true : glassOpen}
          isMissing={isMissing}
          selected={isSelected}
          preset={preset}
        />
      );
    }
    if (isMissing && anchor) {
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
        return <Motherboard3D selected={isSelected} preset={preset} />;
      case 'cpu':
        return <Cpu3D preset={preset} />;
      case 'cooler':
        return <Cooler3D preset={preset} active={powerOn} rgbColor={rgbColor} />;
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
            preset={preset}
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

  const resolveGlbOverride = (item: BuildItemDTO): CustomGlbOverride | undefined => {
    if (glbOverrides[item.slotKey]) {
      return {
        ...glbOverrides[item.slotKey],
        centerInIsolate: sceneMode === 'isolate',
      };
    }
    if (item.status === 'missing' && sceneMode === 'full') return undefined;
    const presetId = resolvePresetForItem(item);
    const preset = getPresetById(presetId);
    if (preset?.glbFile) {
      return {
        url: getPublicModelUrl(preset.glbFile),
        fileName: preset.label,
        scale: 1,
        rotYDeg: 0,
        preserveOrigin: preset.preserveOrigin,
        baseRotation: preset.baseRotation,
        localOffset: preset.localOffset,
        hideNodes: preset.hideNodes,
        centerInIsolate: sceneMode === 'isolate',
      };
    }
    return undefined;
  };

  const renderSlotMesh = (item: BuildItemDTO) => {
    const anchor = SLOT_ANCHORS_3D[item.slotKey];
    if (!anchor) return null;
    const override = resolveGlbOverride(item);

    // Mode: Isolate single component centered at [0, 2.0, 0] (case at [0, 0, 0])
    if (sceneMode === 'isolate') {
      if (item.slotKey !== selectedSlotKey) return null;
      return (
        <AnimatedSlotGroup
          key={item.id}
          targetPos={item.slotKey === 'case' ? [0, 0, 0] : [0, 2.0, 0]}
          onClick={() => setSelectedSlotKey(item.slotKey)}
        >
          <GlbOrParametric
            override={override}
            sizeHint={anchor.sizeHint}
            fallback={renderParametricPart(item, true)}
          />
        </AnimatedSlotGroup>
      );
    }

    // Mode: Step-by-step Assembly Game
    if (sceneMode === 'game') {
      if (item.section === 'peripheral') return null;
      const isInstalled = Boolean(installedSlots[item.slotKey]);
      const isCurrentTarget =
        currentGameStep && !currentGameStep.isCableStep && currentGameStep.slotKey === item.slotKey;

      if (!isInstalled && !isCurrentTarget) {
        return null;
      }

      if (!isInstalled && isCurrentTarget) {
        return (
          <AnimatedSlotGroup
            key={item.id}
            targetPos={anchor.position}
            onClick={advanceGameStep}
          >
            <GhostWireframe3D
              size={anchor.sizeHint}
              required
              selected
              pulsing
            />
          </AnimatedSlotGroup>
        );
      }

      return (
        <AnimatedSlotGroup
          key={item.id}
          targetPos={anchor.position}
          onClick={() => setSelectedSlotKey(item.slotKey)}
        >
          <GlbOrParametric
            override={override}
            sizeHint={anchor.sizeHint}
            fallback={renderParametricPart(item, true)}
          />
        </AnimatedSlotGroup>
      );
    }

    // Mode: Full interactive build view
    const pos = lerpPos(anchor.position, anchor.explodeOffset, explode);
    return (
      <AnimatedSlotGroup
        key={item.id}
        targetPos={pos}
        onClick={() => setSelectedSlotKey(item.slotKey)}
      >
        <GlbOrParametric
          override={override}
          sizeHint={anchor.sizeHint}
          fallback={renderParametricPart(item, false)}
        />
      </AnimatedSlotGroup>
    );
  };

  const towerItems = activeItems.filter((i) => i.section === 'tower');
  const peripheralItems = activeItems.filter((i) => i.section === 'peripheral');

  const selectedOverride = selectedItem ? glbOverrides[selectedItem.slotKey] : undefined;
  const slotPresets = selectedItem ? getPresetsForSlot(selectedItem.slotKey) : [];
  const activePresetId = selectedItem ? resolvePresetForItem(selectedItem) : '';

  const cameraTarget: [number, number, number] =
    sceneMode === 'isolate'
      ? [0, 2.0, 0]
      : sceneMode === 'full' && build.scope === 'full_setup'
        ? [-2.2, 1.8, 0]
        : [0, 2.2, 0];

  const showCablesNow =
    sceneMode === 'game'
      ? cablesConnected || Boolean(currentGameStep?.isCableStep)
      : sceneMode === 'full' && showCables && explode === 0;

  return (
    <div
      ref={rootContainerRef}
      className={cn(
        'space-y-3',
        isFullscreen && 'fixed inset-0 z-50 overflow-y-auto bg-canvas p-4 sm:p-5'
      )}
    >
      {/* Top Mode & Controls Toolbar */}
      <div className="card-workbench flex flex-wrap items-center justify-between gap-2.5 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Scene Mode Switcher */}
          <div className="inline-flex rounded-lg border border-border bg-surface-alt/70 p-0.5">
            <button
              type="button"
              onClick={() => setSceneMode('full')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-600 cursor-pointer transition-all',
                sceneMode === 'full'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-muted hover:text-ink'
              )}
            >
              <Box className="h-3.5 w-3.5" />
              PC Completa
            </button>
            <button
              type="button"
              onClick={() => setSceneMode('isolate')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-600 cursor-pointer transition-all',
                sceneMode === 'isolate'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-muted hover:text-ink'
              )}
              title="Ver solo el componente seleccionado en grande"
            >
              <Focus className="h-3.5 w-3.5" />
              Solo 1 Pieza
            </button>
            <button
              type="button"
              onClick={startAssemblyGame}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-600 cursor-pointer transition-all',
                sceneMode === 'game'
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'text-muted hover:text-ink'
              )}
              title="Aprende a armar la PC paso a paso con cables reales"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              Juego: Ensamblar PC
            </button>
          </div>

          {sceneMode !== 'isolate' && (
            <button
              type="button"
              onClick={() => setGlassOpen((v) => !v)}
              className="btn-secondary text-xs py-1.5"
            >
              {glassOpen ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {glassOpen ? 'Cerrar vidrio' : 'Abrir vidrio'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setPowerOn((v) => !v)}
            className={`btn-base text-xs px-2.5 py-1.5 border ${
              powerOn
                ? 'bg-accent-soft border-accent/40 text-accent'
                : 'bg-surface border-border-strong text-muted'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            {powerOn ? 'Encendido' : 'Apagado'}
          </button>

          {sceneMode === 'full' && (
            <>
              <button
                type="button"
                onClick={() => setShowCables((v) => !v)}
                className={`btn-base text-xs px-2.5 py-1.5 border ${
                  showCables
                    ? 'bg-accent-soft border-accent/40 text-accent'
                    : 'bg-surface border-border-strong text-muted'
                }`}
                title="Mostrar u ocultar cables internos ATX/CPU/GPU"
              >
                <Cable className="h-3.5 w-3.5" />
                Cables
              </button>

              <label className="flex items-center gap-2 rounded-lg border border-border bg-surface-alt/50 px-2.5 py-1 text-[11px] font-600 text-ink">
                <Layers className="h-3.5 w-3.5 text-accent" />
                <span className="hidden sm:inline">Explosiva</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={explode}
                  onChange={(e) => setExplode(Number(e.target.value))}
                  className="w-16 accent-[var(--accent-primary)] cursor-pointer"
                />
              </label>
            </>
          )}

          <div className="flex items-center gap-1 rounded-lg border border-border bg-surface-alt/50 px-2 py-1">
            {RGB_PRESETS.map((p) => (
              <button
                key={p.color}
                type="button"
                onClick={() => setRgbColor(p.color)}
                className={`h-4 w-4 rounded-full cursor-pointer transition-transform ${
                  rgbColor === p.color ? 'scale-125 ring-2 ring-ink' : ''
                }`}
                style={{ backgroundColor: p.color }}
                title={`RGB ${p.label}`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => controlsRef.current?.reset()}
            className="btn-ghost text-xs"
            title="Centrar cámara"
          >
            <RotateCw className="h-3.5 w-3.5" />
            Centrar
          </button>
          <button type="button" onClick={handleSnapshot} className="btn-secondary text-xs py-1.5">
            <Camera className="h-3.5 w-3.5" />
            Foto 3D
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="btn-primary text-xs py-1.5"
            title={isFullscreen ? 'Salir de pantalla completa' : 'Ver visor en pantalla completa'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Salir
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                Pantalla Completa
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main 3D Viewport + Inspector / Assembly Game */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_330px] gap-4 items-start">
        <div
          ref={canvasWrapRef}
          className={cn(
            'card-workbench relative overflow-hidden bg-[#101614]',
            isFullscreen ? 'h-[calc(100vh-110px)]' : 'h-[530px]'
          )}
        >
          <Canvas
            shadows
            gl={{ preserveDrawingBuffer: true, antialias: true }}
            camera={{
              position:
                sceneMode === 'isolate'
                  ? [2.8, 2.6, 3.2]
                  : build.scope === 'full_setup'
                    ? [-1.5, 4.4, 9.2]
                    : [6.4, 3.8, 6.2],
              fov: 42,
            }}
          >
            <color attach="background" args={['#101614']} />
            <ambientLight intensity={0.48} />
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

            {sceneMode === 'full' && build.scope === 'full_setup' ? (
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

            {/* Tower group rotated -90 deg so Glass (+Z) faces -X (monitor/user) & Front (+X) faces +Z */}
            {sceneMode === 'isolate' ? (
              <group rotation={[0, -Math.PI / 2, 0]}>
                {activeItems.map((item) => renderSlotMesh(item))}
              </group>
            ) : (
              <>
                <group rotation={[0, -Math.PI / 2, 0]}>
                  {towerItems.map((item) => renderSlotMesh(item))}
                  {showCablesNow && (
                    <Cables3D
                      showAtx24
                      showEps8
                      showPcie={
                        sceneMode === 'game'
                          ? cablesConnected || Boolean(currentGameStep?.isCableStep)
                          : itemBySlot.get('gpu')?.status !== 'missing'
                      }
                      showFront
                      highlightAll={
                        sceneMode === 'game' && Boolean(currentGameStep?.isCableStep)
                      }
                    />
                  )}
                </group>
                <group>{peripheralItems.map((item) => renderSlotMesh(item))}</group>
              </>
            )}

            <OrbitControls
              ref={controlsRef}
              makeDefault
              target={cameraTarget}
              minDistance={1.6}
              maxDistance={18}
              maxPolarAngle={Math.PI / 2 + 0.18}
            />
            <CameraModeAdjuster
              sceneMode={sceneMode}
              isFullSetup={build.scope === 'full_setup'}
            />
          </Canvas>

          {/* Bottom-left Legend */}
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-2 rounded-lg bg-black/70 px-3 py-1.5 text-[11px] text-slate-200 backdrop-blur-sm">
            {sceneMode === 'game' ? (
              <span>
                Modo Juego: Haz clic en el socket brillante o en &quot;Instalar pieza&quot; para armar paso a paso.
              </span>
            ) : sceneMode === 'isolate' ? (
              <span>
                Vista individual 360°: Rota para inspeccionar detalles de la pieza seleccionada.
              </span>
            ) : (
              <span>
                Arrastra para rotar 360° · Rueda para zoom · Clic en pieza para ver su modelo 3D
              </span>
            )}
          </div>
        </div>

        {/* Right Side Panel: Game Guide OR 3D Model Library & Inspector */}
        <div className="card-workbench p-4 space-y-4">
          {sceneMode === 'game' ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-700 uppercase tracking-wider text-accent">
                  <Gamepad2 className="h-4 w-4" />
                  Simulador de Ensamblaje
                </span>
                <span className="font-mono text-xs font-700 text-muted">
                  {Math.min(gameStepIndex + 1, ASSEMBLY_STEPS.length)}/{ASSEMBLY_STEPS.length}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
                <div
                  className="h-full bg-accent transition-all duration-300"
                  style={{
                    width: `${Math.round((gameStepIndex / ASSEMBLY_STEPS.length) * 100)}%`,
                  }}
                />
              </div>

              {gameCompleted ? (
                <div className="space-y-3 rounded-xl border border-ok/40 bg-ok-soft/40 p-4">
                  <div className="flex items-center gap-2 text-sm font-800 text-ok">
                    <CheckCircle2 className="h-5 w-5" />
                    ¡PC Ensamblada al 100%!
                  </div>
                  <p className="text-xs text-ink leading-relaxed">
                    Completaste todos los pasos mecánicos y el cableado de energía (ATX 24-pin, CPU 8-pin, PCIe GPU y panel frontal). Ya puedes cerrar el vidrio y encenderla.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={startAssemblyGame}
                      className="btn-secondary flex-1 text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Repetir
                    </button>
                    <button
                      type="button"
                      onClick={() => setSceneMode('full')}
                      className="btn-primary flex-1 text-xs"
                    >
                      Ver PC Completa
                    </button>
                  </div>
                </div>
              ) : (
                currentGameStep && (
                  <div className="space-y-3 rounded-xl border border-accent/40 bg-surface-alt/50 p-3.5">
                    <div className="text-[11px] font-700 uppercase tracking-wider text-accent">
                      Paso {currentGameStep.stepNumber}
                    </div>
                    <div className="text-base font-800 text-ink">
                      {currentGameStep.title}
                    </div>
                    {itemBySlot.get(currentGameStep.slotKey)?.productName && (
                      <div className="rounded-md bg-surface px-2.5 py-1.5 text-xs font-600 text-ink border border-border">
                        Tu pieza:{' '}
                        <span className="text-accent">
                          {itemBySlot.get(currentGameStep.slotKey)?.productName}
                        </span>
                      </div>
                    )}
                    <p className="text-xs text-ink leading-relaxed">
                      {currentGameStep.instruction}
                    </p>
                    <div className="rounded-lg border-l-2 border-amber bg-amber-soft/40 px-2.5 py-2 text-[11px] text-ink">
                      <strong>Tip milimétrico:</strong> {currentGameStep.precisionTip}
                    </div>
                    <button
                      type="button"
                      onClick={advanceGameStep}
                      className="btn-primary w-full py-2 text-xs"
                    >
                      {currentGameStep.isCableStep
                        ? 'Conectar Todos los Cables'
                        : 'Instalar en Socket'}
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )
              )}

              {/* Step Checklist */}
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                {ASSEMBLY_STEPS.map((st, idx) => {
                  const done = idx < gameStepIndex;
                  const current = idx === gameStepIndex;
                  return (
                    <div
                      key={st.id}
                      className={cn(
                        'flex items-center gap-2 rounded-md px-2 py-1 text-[11px]',
                        done && 'text-ok font-600',
                        current && 'bg-accent-soft text-accent font-700',
                        !done && !current && 'text-muted'
                      )}
                    >
                      <span className="font-mono w-4">{st.stepNumber}.</span>
                      <span className="truncate">{st.title}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1.5 text-xs font-700 uppercase tracking-wider text-muted">
                <Box className="h-3.5 w-3.5 text-accent" />
                Librería e Inspector 3D
              </div>

              {/* Slot Picker */}
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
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
                        ? 'Faltante (wireframe)'
                        : selectedItem.productName || 'Sin modelo asignado'}
                    </div>
                    {selectedItem.status !== 'missing' && (
                      <div className="mt-1 flex items-center justify-between text-xs">
                        <span className="text-muted">
                          {selectedItem.store?.name ||
                            selectedItem.storeCustomName ||
                            'Sin tienda'}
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

                  {/* 3D Hardware Model Library Presets */}
                  {slotPresets.length > 0 && (
                    <div className="border-t border-border pt-3 space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-700 text-ink">
                        <Sparkles className="h-3.5 w-3.5 text-accent" />
                        Estilo / Modelo 3D ({slotPresets.length})
                      </div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {slotPresets.map((preset) => {
                          const isChosen = activePresetId === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() =>
                                handleSelectPreset(selectedItem.id, preset.id)
                              }
                              className={cn(
                                'w-full rounded-lg border p-2 text-left transition-all cursor-pointer',
                                isChosen
                                  ? 'border-accent bg-accent-soft/60'
                                  : 'border-border bg-surface hover:border-border-strong'
                              )}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-700 text-ink truncate">
                                  {preset.label}
                                </span>
                                <span
                                  className="rounded px-1.5 py-0.5 text-[9px] font-800 text-white shrink-0"
                                  style={{ backgroundColor: preset.accentColor }}
                                >
                                  {preset.brandTag}
                                </span>
                              </div>
                              <div className="text-[10px] text-muted mt-0.5 leading-tight">
                                {preset.description}
                              </div>
                              {preset.credit && (
                                <div className="text-[9px] text-muted/80 mt-0.5 italic">
                                  {preset.credit}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Custom .GLB Model Loader */}
                  <div className="border-t border-border pt-3 space-y-2">
                    <div className="text-[11px] font-700 text-ink">
                      O sube tu propio archivo .GLB / .GLTF
                    </div>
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
                            title="Volver al modelo integrado"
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
