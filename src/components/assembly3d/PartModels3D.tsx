import { Component, Suspense, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { BuildTier } from '@shared/catalog';

export interface CustomGlbOverride {
  url: string;
  fileName: string;
  scale: number;
  rotYDeg: number;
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
      {/* Outer ring */}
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
      {/* Center hub + blades */}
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
}: {
  size: [number, number, number];
  required: boolean;
  selected: boolean;
}) {
  const color = selected ? '#2dd4bf' : required ? '#f59e0b' : '#94a3b8';
  return (
    <group>
      <mesh>
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={selected ? 0.26 : 0.12}
          depthWrite={false}
        />
      </mesh>
      <mesh>
        <boxGeometry args={size} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.65} />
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
  const gltf = useGLTF(override.url);
  const { normalizedScene, autoScale } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    clone.position.sub(center);

    const maxModelSide = Math.max(size.x, size.y, size.z, 0.001);
    const targetSide = Math.max(...sizeHint);
    const fitScale = targetSide / maxModelSide;

    return { normalizedScene: clone, autoScale: fitScale };
  }, [gltf.scene, sizeHint]);

  const finalScale = autoScale * override.scale;
  const rotY = (override.rotYDeg * Math.PI) / 180;

  return (
    <group scale={[finalScale, finalScale, finalScale]} rotation={[0, rotY, 0]}>
      <primitive object={normalizedScene} />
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

export function CaseChassis3D({
  glassOpen,
  isMissing,
  selected,
}: {
  glassOpen: boolean;
  isMissing: boolean;
  selected: boolean;
}) {
  if (isMissing) {
    return <GhostWireframe3D size={[2.2, 4.6, 4.4]} required selected={selected} />;
  }

  const frameColor = selected ? '#1e3a36' : '#1b201e';
  const accentTrim = '#0f766e';

  return (
    <group>
      {/* Bottom panel + feet */}
      <mesh position={[0, -2.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.14, 4.4]} />
        <meshStandardMaterial color={frameColor} roughness={0.55} metalness={0.7} />
      </mesh>
      {[
        [-0.85, -2.3, 1.85],
        [0.85, -2.3, 1.85],
        [-0.85, -2.3, -1.85],
        [0.85, -2.3, -1.85],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.14, 0.16, 0.12, 16]} />
          <meshStandardMaterial color="#111413" roughness={0.8} metalness={0.2} />
        </mesh>
      ))}

      {/* Top panel */}
      <mesh position={[0, 2.22, 0]} castShadow>
        <boxGeometry args={[2.2, 0.12, 4.4]} />
        <meshStandardMaterial color={frameColor} roughness={0.5} metalness={0.7} />
      </mesh>

      {/* Back motherboard tray wall (-X) */}
      <mesh position={[-1.04, 0, 0]} receiveShadow>
        <boxGeometry args={[0.1, 4.4, 4.4]} />
        <meshStandardMaterial color="#151918" roughness={0.6} metalness={0.75} />
      </mesh>

      {/* Rear I/O panel (-Z) */}
      <mesh position={[0, 0, -2.14]} castShadow>
        <boxGeometry args={[2.16, 4.4, 0.1]} />
        <meshStandardMaterial color={frameColor} roughness={0.6} metalness={0.7} />
      </mesh>

      {/* Front mesh bezel (+Z) */}
      <mesh position={[0, 0, 2.16]} castShadow>
        <boxGeometry args={[2.16, 4.36, 0.08]} />
        <meshStandardMaterial
          color="#131716"
          roughness={0.75}
          metalness={0.45}
          transparent
          opacity={0.78}
        />
      </mesh>
      {/* Front vertical teal accent */}
      <mesh position={[1.04, 0, 2.18]}>
        <boxGeometry args={[0.06, 4.2, 0.06]} />
        <meshStandardMaterial color={accentTrim} roughness={0.35} metalness={0.5} />
      </mesh>

      {/* PSU Shroud (lower chamber) */}
      <mesh position={[0, -1.16, -0.05]} receiveShadow>
        <boxGeometry args={[2.06, 0.08, 4.18]} />
        <meshStandardMaterial color="#202624" roughness={0.5} metalness={0.75} />
      </mesh>
      <mesh position={[1.02, -1.68, -0.05]}>
        <boxGeometry args={[0.06, 1.0, 4.18]} />
        <meshStandardMaterial color="#1d2220" roughness={0.55} metalness={0.7} />
      </mesh>

      {/* Tempered Glass Side Panel (+X), hinged at rear -Z */}
      <group
        position={[1.09, 0.04, -2.14]}
        rotation={[0, glassOpen ? -1.05 : 0, 0]}
      >
        <mesh position={[0, 0, 2.14]}>
          <boxGeometry args={[0.04, 4.28, 4.28]} />
          <meshPhysicalMaterial
            color="#a7d7d2"
            transparent
            opacity={glassOpen ? 0.18 : 0.22}
            roughness={0.08}
            metalness={0.1}
            reflectivity={0.85}
          />
        </mesh>
      </group>
    </group>
  );
}

export function Motherboard3D({ selected }: { selected: boolean }) {
  return (
    <group>
      {/* PCB */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.08, 2.85, 2.35]} />
        <meshStandardMaterial
          color={selected ? '#134e4a' : '#19211e'}
          roughness={0.65}
          metalness={0.35}
        />
      </mesh>
      {/* VRM Heatsinks */}
      <mesh position={[0.08, 0.95, -0.58]}>
        <boxGeometry args={[0.14, 0.72, 0.26]} />
        <meshStandardMaterial color="#38423e" roughness={0.35} metalness={0.85} />
      </mesh>
      <mesh position={[0.08, 1.18, -0.05]}>
        <boxGeometry args={[0.14, 0.24, 0.85]} />
        <meshStandardMaterial color="#38423e" roughness={0.35} metalness={0.85} />
      </mesh>
      {/* Chipset Heatsink */}
      <mesh position={[0.07, -0.82, 0.45]}>
        <boxGeometry args={[0.1, 0.65, 0.72]} />
        <meshStandardMaterial color="#2a3330" roughness={0.4} metalness={0.8} />
      </mesh>
      {/* PCIe metal slot */}
      <mesh position={[0.06, -0.58, -0.25]}>
        <boxGeometry args={[0.06, 0.08, 1.1]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.9} />
      </mesh>
    </group>
  );
}

export function Cpu3D() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.04, 0.48, 0.48]} />
        <meshStandardMaterial color="#0f766e" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0.03, 0, 0]}>
        <boxGeometry args={[0.04, 0.38, 0.38]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.92} />
      </mesh>
    </group>
  );
}

export function Cooler3D({
  tier,
  active,
  rgbColor,
}: {
  tier: BuildTier;
  active: boolean;
  rgbColor: string;
}) {
  if (tier === 'high') {
    // AIO pump block with glowing ring
    return (
      <group>
        <mesh position={[-0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.3, 0.32, 0.28, 24]} />
          <meshStandardMaterial color="#181c1a" roughness={0.3} metalness={0.8} />
        </mesh>
        <mesh position={[0.03, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.22, 0.03, 10, 24]} />
          <meshStandardMaterial
            color={active ? rgbColor : '#475569'}
            emissive={active ? rgbColor : '#000000'}
            emissiveIntensity={active ? 1.1 : 0}
          />
        </mesh>
        {/* Top radiator mounted under case top */}
        <mesh position={[0.36, 1.25, 0]}>
          <boxGeometry args={[1.1, 0.22, 2.4]} />
          <meshStandardMaterial color="#1f2523" roughness={0.5} metalness={0.7} />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      {/* Tower heatsink fin stack */}
      <mesh castShadow>
        <boxGeometry args={[0.52, 0.85, 0.68]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.32} metalness={0.88} />
      </mesh>
      {/* Top dark cap */}
      <mesh position={[0.27, 0, 0]}>
        <boxGeometry args={[0.04, 0.87, 0.7]} />
        <meshStandardMaterial color="#181b1a" roughness={0.4} metalness={0.6} />
      </mesh>
      {/* Cooler Fan on +Z side */}
      <SpinningFan
        position={[0, 0, 0.39]}
        radius={0.32}
        active={active}
        rgbColor={rgbColor}
        hasRgb={tier === 'mid'}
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
    <group>
      {Array.from({ length: count }).map((_, idx) => {
        const zOffset = (idx - (count - 1) / 2) * 0.14;
        return (
          <group key={idx} position={[0, 0, zOffset]}>
            <mesh castShadow>
              <boxGeometry args={[0.32, 1.02, 0.055]} />
              <meshStandardMaterial color="#272d2b" roughness={0.4} metalness={0.75} />
            </mesh>
            {/* Top light bar */}
            <mesh position={[0.17, 0, 0]}>
              <boxGeometry args={[0.04, 1.0, 0.048]} />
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
    <mesh>
      <boxGeometry args={[0.05, 0.22, 0.76]} />
      <meshStandardMaterial color="#0f766e" roughness={0.45} metalness={0.65} />
    </mesh>
  );
}

export function GpuCard3D({
  tier,
  active,
  rgbColor,
  selected,
}: {
  tier: BuildTier;
  active: boolean;
  rgbColor: string;
  selected: boolean;
}) {
  const isTripleFan = tier === 'high';
  const length = isTripleFan ? 2.75 : 2.15;

  return (
    <group>
      {/* Main shroud + heatsink */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.08, 0.38, length]} />
        <meshStandardMaterial
          color={selected ? '#1e3a36' : '#252b29'}
          roughness={0.4}
          metalness={0.75}
        />
      </mesh>
      {/* Top metallic backplate */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[1.09, 0.04, length]} />
        <meshStandardMaterial color="#3b4340" roughness={0.3} metalness={0.85} />
      </mesh>
      {/* Side RGB accent strip facing glass (+X) */}
      <mesh position={[0.55, 0.06, 0]}>
        <boxGeometry args={[0.03, 0.06, length * 0.68]} />
        <meshStandardMaterial
          color={active ? rgbColor : '#64748b'}
          emissive={active ? rgbColor : '#000000'}
          emissiveIntensity={active ? 1.0 : 0}
        />
      </mesh>
      {/* Bottom Fans (-Y facing down) */}
      {(isTripleFan ? [-0.85, 0, 0.85] : [-0.52, 0.52]).map((zPos, i) => (
        <SpinningFan
          key={i}
          position={[0.04, -0.2, zPos]}
          rotation={[Math.PI / 2, 0, 0]}
          radius={0.34}
          active={active}
          rgbColor={rgbColor}
        />
      ))}
    </group>
  );
}

export function PsuUnit3D() {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.45, 0.84, 1.48]} />
        <meshStandardMaterial color="#181c1b" roughness={0.55} metalness={0.7} />
      </mesh>
      {/* Label plate facing +X */}
      <mesh position={[0.73, 0, 0]}>
        <boxGeometry args={[0.02, 0.48, 0.96]} />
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
      {[-1.1, 0, 1.1].map((yPos, idx) => (
        <SpinningFan
          key={idx}
          position={[0, yPos, 0]}
          radius={0.48}
          active={active}
          rgbColor={rgbColor}
          hasRgb
        />
      ))}
      {/* Rear exhaust fan */}
      <SpinningFan
        position={[0, 0.45, -3.98]}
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
      {/* Base & Stand */}
      <mesh position={[0, -1.95, 0]}>
        <boxGeometry args={[1.5, 0.08, 1.0]} />
        <meshStandardMaterial color="#202523" roughness={0.5} metalness={0.7} />
      </mesh>
      <mesh position={[0, -1.1, -0.25]}>
        <boxGeometry args={[0.24, 1.7, 0.2]} />
        <meshStandardMaterial color="#282f2c" roughness={0.45} metalness={0.7} />
      </mesh>
      {/* Bezel */}
      <mesh castShadow>
        <boxGeometry args={[4.6, 2.65, 0.14]} />
        <meshStandardMaterial color="#141817" roughness={0.5} metalness={0.6} />
      </mesh>
      {/* Screen */}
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
      {/* Keycap deck */}
      <mesh position={[0, 0.09, 0]}>
        <boxGeometry args={[2.76, 0.06, 0.85]} />
        <meshStandardMaterial color="#111514" roughness={0.7} />
      </mesh>
      {/* Underglow strip */}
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
