import { Component, Suspense, useMemo, useRef, type ReactNode } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as THREE from 'three';

export interface CustomGlbOverride {
  url: string;
  fileName: string;
  scale: number;
  rotYDeg: number;
  preserveOrigin?: boolean;
  baseRotation?: [number, number, number];
  localOffset?: [number, number, number];
  hideNodes?: string[];
  centerInIsolate?: boolean;
}

class GlbErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function AnimatedSlotGroup({
  targetPos,
  onClick,
  children,
}: {
  targetPos: [number, number, number];
  onClick: () => void;
  children: ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const targetVec = useMemo(() => new THREE.Vector3(...targetPos), [targetPos]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.position.lerp(targetVec, Math.min(1, delta * 9));
  });

  return (
    <group
      ref={groupRef}
      position={targetPos}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {children}
    </group>
  );
}

function SpinningFan({
  position,
  rotation = [0, 0, 0],
  radius = 0.28,
  active,
  rgbColor,
  hasRgb = false,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
  active: boolean;
  rgbColor: string;
  hasRgb?: boolean;
}) {
  const bladesRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (active && bladesRef.current) {
      bladesRef.current.rotation.z -= delta * 9;
    }
  });

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <torusGeometry args={[radius, radius * 0.1, 10, 24]} />
        <meshStandardMaterial
          color={hasRgb && active ? rgbColor : '#272c2a'}
          emissive={hasRgb && active ? rgbColor : '#000000'}
          emissiveIntensity={hasRgb && active ? 0.85 : 0}
          roughness={0.4}
          metalness={0.5}
        />
      </mesh>
      <group ref={bladesRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.25, radius * 0.25, radius * 0.14, 16]} />
          <meshStandardMaterial color="#181b1a" roughness={0.4} metalness={0.6} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
          <mesh
            key={idx}
            rotation={[0.35, 0, (idx * Math.PI * 2) / 7]}
            position={[
              Math.cos((idx * Math.PI * 2) / 7) * radius * 0.52,
              Math.sin((idx * Math.PI * 2) / 7) * radius * 0.52,
              0,
            ]}
          >
            <boxGeometry args={[radius * 0.56, radius * 0.18, 0.025]} />
            <meshStandardMaterial color="#3b423f" roughness={0.5} metalness={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function GhostWireframe3D({
  size,
  required,
  selected,
  pulsing = false,
  offset = [0, 0, 0],
}: {
  size: [number, number, number];
  required: boolean;
  selected: boolean;
  pulsing?: boolean;
  offset?: [number, number, number];
}) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (pulsing && matRef.current) {
      matRef.current.opacity = 0.2 + Math.sin(clock.elapsedTime * 5) * 0.12;
    }
  });

  const color = pulsing
    ? '#2dd4bf'
    : selected
      ? '#2dd4bf'
      : required
        ? '#f59e0b'
        : '#94a3b8';

  return (
    <group position={offset}>
      <mesh>
        <boxGeometry args={size} />
        <meshStandardMaterial
          ref={matRef}
          color={color}
          emissive={pulsing ? '#0f766e' : '#000000'}
          emissiveIntensity={pulsing ? 0.5 : 0}
          transparent
          opacity={selected || pulsing ? 0.26 : 0.12}
          depthWrite={false}
        />
      </mesh>
      <mesh>
        <boxGeometry args={size} />
        <meshBasicMaterial color={color} wireframe transparent opacity={pulsing ? 0.95 : 0.65} />
      </mesh>
    </group>
  );
}

function LoadedGlbPart({
  override,
  sizeHint,
}: {
  override: CustomGlbOverride;
  sizeHint: [number, number, number];
}) {
  const gltf = useLoader(GLTFLoader, override.url, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });

  const { preparedScene, autoScale } = useMemo(() => {
    const clone = gltf.scene.clone(true);

    if (override.hideNodes && override.hideNodes.length > 0) {
      const hiddenSet = new Set(override.hideNodes);
      clone.traverse((obj) => {
        if (hiddenSet.has(obj.name)) {
          obj.visible = false;
        }
      });
    }

    if (override.preserveOrigin && !override.centerInIsolate) {
      // Calibrated 1m-scale GLBs: 10x converts meters -> scene units (1 unit = 10 cm)
      return { preparedScene: clone, autoScale: 10 };
    }

    const wrapper = new THREE.Group();
    if (override.baseRotation) {
      clone.rotation.set(...override.baseRotation);
    }
    wrapper.add(clone);
    wrapper.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(wrapper);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    clone.position.sub(center);

    const maxModelSide = Math.max(size.x, size.y, size.z, 0.001);
    const targetSide = Math.max(...sizeHint);
    const fitScale = targetSide / maxModelSide;

    return { preparedScene: wrapper, autoScale: fitScale };
  }, [
    gltf.scene,
    sizeHint,
    override.preserveOrigin,
    override.centerInIsolate,
    override.baseRotation,
    override.hideNodes,
  ]);

  const finalScale = autoScale * override.scale;
  const rotY = (override.rotYDeg * Math.PI) / 180;
  const offset = override.localOffset ?? [0, 0, 0];

  return (
    <group position={offset} rotation={[0, rotY, 0]}>
      <group scale={[finalScale, finalScale, finalScale]}>
        <primitive object={preparedScene} />
      </group>
    </group>
  );
}

export function GlbOrParametric({
  override,
  sizeHint,
  fallback,
}: {
  override?: CustomGlbOverride;
  sizeHint: [number, number, number];
  fallback: ReactNode;
}) {
  if (!override) return <>{fallback}</>;
  return (
    <GlbErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedGlbPart override={override} sizeHint={sizeHint} />
      </Suspense>
    </GlbErrorBoundary>
  );
}

/**
 * Parametric ATX Case aligned to Tower-local coordinates:
 * Bottom at Y=0, Top at Y=4.85, +X=Front, -X=Rear, +Z=Glass Window, -Z=Motherboard Tray.
 */
export function CaseChassis3D({
  glassOpen,
  isMissing,
  selected,
  preset = 'case_black',
}: {
  glassOpen: boolean;
  isMissing: boolean;
  selected: boolean;
  preset?: string;
}) {
  if (isMissing) {
    return (
      <GhostWireframe3D
        size={[4.5, 4.85, 2.28]}
        offset={[0, 2.42, 0]}
        required
        selected={selected}
      />
    );
  }

  const isWhite = preset === 'case_white';
  const frameColor = selected
    ? isWhite
      ? '#cbd5e1'
      : '#1e3a36'
    : isWhite
      ? '#e2e8f0'
      : '#1b201e';
  const innerColor = isWhite ? '#d6dde6' : '#151918';
  const shroudColor = isWhite ? '#cbd5e1' : '#202624';
  const accentTrim = '#0f766e';

  return (
    <group>
      {/* Bottom panel + feet */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.5, 0.14, 2.28]} />
        <meshStandardMaterial color={frameColor} roughness={0.55} metalness={0.6} />
      </mesh>
      {[
        [1.9, 0.04, 0.9],
        [1.9, 0.04, -0.9],
        [-1.9, 0.04, 0.9],
        [-1.9, 0.04, -0.9],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.14, 0.16, 0.1, 16]} />
          <meshStandardMaterial color="#111413" roughness={0.8} metalness={0.2} />
        </mesh>
      ))}

      {/* Top panel */}
      <mesh position={[0, 4.78, 0]} castShadow>
        <boxGeometry args={[4.5, 0.12, 2.28]} />
        <meshStandardMaterial color={frameColor} roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Motherboard tray back wall (-Z) */}
      <mesh position={[0, 2.46, -1.08]} receiveShadow>
        <boxGeometry args={[4.46, 4.56, 0.1]} />
        <meshStandardMaterial color={innerColor} roughness={0.6} metalness={0.65} />
      </mesh>

      {/* Rear I/O panel (-X) */}
      <mesh position={[-2.2, 2.46, 0]} castShadow>
        <boxGeometry args={[0.1, 4.56, 2.24]} />
        <meshStandardMaterial color={frameColor} roughness={0.6} metalness={0.6} />
      </mesh>

      {/* Front mesh bezel (+X) */}
      <mesh position={[2.22, 2.46, 0]} castShadow>
        <boxGeometry args={[0.08, 4.52, 2.24]} />
        <meshStandardMaterial
          color={isWhite ? '#cbd5e1' : '#131716'}
          roughness={0.75}
          metalness={0.4}
          transparent
          opacity={0.76}
        />
      </mesh>
      {/* Front vertical teal accent */}
      <mesh position={[2.24, 2.46, 1.08]}>
        <boxGeometry args={[0.06, 4.4, 0.06]} />
        <meshStandardMaterial color={accentTrim} roughness={0.35} metalness={0.5} />
      </mesh>

      {/* PSU Shroud (lower chamber Y=0.2..1.25) */}
      <mesh position={[-0.05, 1.24, 0]} receiveShadow>
        <boxGeometry args={[4.3, 0.08, 2.16]} />
        <meshStandardMaterial color={shroudColor} roughness={0.5} metalness={0.65} />
      </mesh>
      <mesh position={[-0.05, 0.72, 1.04]}>
        <boxGeometry args={[4.3, 1.0, 0.06]} />
        <meshStandardMaterial color={shroudColor} roughness={0.55} metalness={0.6} />
      </mesh>

      {/* Tempered Glass Side Panel (+Z), hinged at rear (-X) */}
      <group position={[-2.18, 2.46, 1.12]} rotation={[0, glassOpen ? 1.05 : 0, 0]}>
        <mesh position={[2.18, 0, 0]}>
          <boxGeometry args={[4.36, 4.48, 0.04]} />
          <meshPhysicalMaterial
            color="#a7d7d2"
            transparent
            opacity={glassOpen ? 0.16 : 0.22}
            roughness={0.08}
            metalness={0.1}
            reflectivity={0.85}
          />
        </mesh>
      </group>
    </group>
  );
}

export function Motherboard3D({
  selected,
  preset = 'mobo_dark',
}: {
  selected: boolean;
  preset?: string;
}) {
  const isSilver = preset === 'mobo_silver';
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.35, 2.85, 0.08]} />
        <meshStandardMaterial
          color={selected ? '#134e4a' : isSilver ? '#334155' : '#181e1c'}
          roughness={0.6}
          metalness={0.35}
        />
      </mesh>
      <mesh position={[-0.58, 0.95, 0.08]}>
        <boxGeometry args={[0.26, 0.72, 0.14]} />
        <meshStandardMaterial color={isSilver ? '#cbd5e1' : '#38423e'} roughness={0.3} metalness={0.85} />
      </mesh>
      <mesh position={[-0.05, 1.18, 0.08]}>
        <boxGeometry args={[0.85, 0.24, 0.14]} />
        <meshStandardMaterial color={isSilver ? '#cbd5e1' : '#38423e'} roughness={0.3} metalness={0.85} />
      </mesh>
      <mesh position={[0.45, -0.82, 0.07]}>
        <boxGeometry args={[0.72, 0.65, 0.1]} />
        <meshStandardMaterial color={isSilver ? '#94a3b8' : '#2a3330'} roughness={0.35} metalness={0.8} />
      </mesh>
      <mesh position={[-0.25, -0.58, 0.06]}>
        <boxGeometry args={[1.1, 0.08, 0.06]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.92} />
      </mesh>
    </group>
  );
}

export function Cpu3D({ preset = 'cpu_amd_am5' }: { preset?: string }) {
  const isIntel = preset === 'cpu_intel_lga';
  return (
    <group>
      <mesh>
        <boxGeometry args={[isIntel ? 0.42 : 0.44, isIntel ? 0.5 : 0.44, 0.04]} />
        <meshStandardMaterial color={isIntel ? '#1d4ed8' : '#0f766e'} roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[isIntel ? 0.34 : 0.36, isIntel ? 0.42 : 0.36, 0.04]} />
        <meshStandardMaterial color="#d1d5db" roughness={0.22} metalness={0.92} />
      </mesh>
    </group>
  );
}

export function Cooler3D({
  preset = 'cooler_tower',
  active,
  rgbColor,
}: {
  preset?: string;
  active: boolean;
  rgbColor: string;
}) {
  if (preset === 'cooler_stock') {
    return (
      <group position={[0, 0, 0.25]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 0.22, 24]} />
          <meshStandardMaterial color="#9ca3af" roughness={0.35} metalness={0.85} />
        </mesh>
        <SpinningFan position={[0, 0, 0.14]} radius={0.36} active={active} rgbColor={rgbColor} />
      </group>
    );
  }
  return (
    <group position={[0, 0, 0.45]}>
      <mesh castShadow>
        <boxGeometry args={[0.68, 0.85, 0.52]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.32} metalness={0.88} />
      </mesh>
      <SpinningFan
        position={[0.38, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
        radius={0.32}
        active={active}
        rgbColor={rgbColor}
        hasRgb
      />
    </group>
  );
}

export function RamModules3D({
  quantity,
  active,
  rgbColor,
}: {
  quantity: number;
  active: boolean;
  rgbColor: string;
}) {
  const count = Math.min(4, Math.max(1, quantity));
  return (
    <group position={[0, 0, 0.18]}>
      {Array.from({ length: count }).map((_, idx) => {
        const xOffset = (idx - (count - 1) / 2) * 0.12;
        return (
          <group key={idx} position={[xOffset, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.055, 1.05, 0.32]} />
              <meshStandardMaterial color="#272d2b" roughness={0.4} metalness={0.75} />
            </mesh>
            <mesh position={[0, 0, 0.17]}>
              <boxGeometry args={[0.048, 1.02, 0.04]} />
              <meshStandardMaterial
                color={active ? rgbColor : '#64748b'}
                emissive={active ? rgbColor : '#000000'}
                emissiveIntensity={active ? 0.9 : 0}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function StorageM23D() {
  return (
    <mesh position={[0.38, 0, 0.03]}>
      <boxGeometry args={[0.76, 0.22, 0.04]} />
      <meshStandardMaterial color="#0f766e" roughness={0.45} metalness={0.65} />
    </mesh>
  );
}

export function GpuCard3D({
  preset = 'gpu_rtx_triple',
  active,
  rgbColor,
  selected,
}: {
  preset?: string;
  active: boolean;
  rgbColor: string;
  selected: boolean;
}) {
  const isCompact = preset === 'gpu_compact';
  const isDual = preset === 'gpu_rx_dual' || preset === 'gpu_rtx_founders';
  const isFounders = preset === 'gpu_rtx_founders';
  const isRadeon = preset === 'gpu_rx_triple' || preset === 'gpu_rx_dual';

  const length = isCompact ? 1.55 : isDual ? 2.18 : 2.75;
  const fanCount = isCompact ? 1 : isDual ? 2 : 3;

  const shroudColor = selected
    ? '#1e3a36'
    : isFounders
      ? '#475569'
      : isRadeon
        ? '#1f1b1c'
        : '#232826';
  const accentStripColor = isRadeon ? '#ef4444' : isFounders ? '#e2e8f0' : rgbColor;

  return (
    <group position={[length * 0.45, -0.05, 0.58]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[length, 0.38, 1.08]} />
        <meshStandardMaterial color={shroudColor} roughness={0.38} metalness={0.75} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[length, 0.04, 1.09]} />
        <meshStandardMaterial color={isFounders ? '#64748b' : '#3b4340'} roughness={0.28} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0.05, 0.55]}>
        <boxGeometry args={[length * 0.6, 0.06, 0.03]} />
        <meshStandardMaterial
          color={active ? accentStripColor : '#64748b'}
          emissive={active ? accentStripColor : '#000000'}
          emissiveIntensity={active ? 1.0 : 0}
        />
      </mesh>
      {Array.from({ length: fanCount }).map((_, i) => {
        const xPos =
          fanCount === 1 ? 0 : fanCount === 2 ? (i === 0 ? -0.52 : 0.52) : (i - 1) * 0.85;
        return (
          <SpinningFan
            key={i}
            position={[xPos, -0.2, 0.04]}
            rotation={[Math.PI / 2, 0, 0]}
            radius={0.34}
            active={active}
            rgbColor={accentStripColor}
          />
        );
      })}
    </group>
  );
}

export function PsuUnit3D() {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.48, 0.84, 1.45]} />
        <meshStandardMaterial color="#181c1b" roughness={0.55} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0, 0.73]}>
        <boxGeometry args={[0.96, 0.48, 0.02]} />
        <meshStandardMaterial color="#0f766e" roughness={0.4} metalness={0.5} />
      </mesh>
    </group>
  );
}

export function CaseFans3D({
  active,
  rgbColor,
}: {
  active: boolean;
  rgbColor: string;
}) {
  return (
    <group>
      {[-1.2, 0, 1.2].map((yPos, idx) => (
        <SpinningFan
          key={idx}
          position={[0, yPos, 0]}
          rotation={[0, Math.PI / 2, 0]}
          radius={0.48}
          active={active}
          rgbColor={rgbColor}
          hasRgb
        />
      ))}
      <SpinningFan
        position={[-4.06, 1.25, 0.22]}
        rotation={[0, Math.PI / 2, 0]}
        radius={0.44}
        active={active}
        rgbColor={rgbColor}
        hasRgb
      />
    </group>
  );
}

export function Monitor3D({ active }: { active: boolean }) {
  return (
    <group>
      <mesh position={[0, -1.95, 0]}>
        <boxGeometry args={[1.5, 0.08, 1.0]} />
        <meshStandardMaterial color="#202523" roughness={0.5} metalness={0.7} />
      </mesh>
      <mesh position={[0, -1.1, -0.25]}>
        <boxGeometry args={[0.24, 1.7, 0.2]} />
        <meshStandardMaterial color="#282f2c" roughness={0.45} metalness={0.7} />
      </mesh>
      <mesh castShadow>
        <boxGeometry args={[4.6, 2.65, 0.14]} />
        <meshStandardMaterial color="#141817" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.08]}>
        <planeGeometry args={[4.38, 2.42]} />
        <meshStandardMaterial
          color={active ? '#0d4742' : '#090b0a'}
          emissive={active ? '#0f766e' : '#000000'}
          emissiveIntensity={active ? 0.55 : 0}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

export function Keyboard3D({
  active,
  rgbColor,
}: {
  active: boolean;
  rgbColor: string;
}) {
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[2.95, 0.14, 1.02]} />
        <meshStandardMaterial color="#202624" roughness={0.55} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.09, 0]}>
        <boxGeometry args={[2.76, 0.06, 0.85]} />
        <meshStandardMaterial color="#111514" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[2.86, 0.03, 0.94]} />
        <meshStandardMaterial
          color={active ? rgbColor : '#334155'}
          emissive={active ? rgbColor : '#000000'}
          emissiveIntensity={active ? 0.85 : 0}
        />
      </mesh>
    </group>
  );
}

export function Mouse3D({
  active,
  rgbColor,
}: {
  active: boolean;
  rgbColor: string;
}) {
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[0.56, 0.22, 0.98]} />
        <meshStandardMaterial color="#1e2321" roughness={0.45} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.12, -0.22]}>
        <boxGeometry args={[0.08, 0.06, 0.2]} />
        <meshStandardMaterial
          color={active ? rgbColor : '#475569'}
          emissive={active ? rgbColor : '#000000'}
          emissiveIntensity={active ? 0.8 : 0}
        />
      </mesh>
    </group>
  );
}

export function DeskGenericBox3D({
  size,
  color = '#2b3330',
}: {
  size: [number, number, number];
  color?: string;
}) {
  return (
    <mesh castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.55} metalness={0.5} />
    </mesh>
  );
}
