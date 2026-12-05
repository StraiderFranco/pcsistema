import { useMemo } from 'react';
import * as THREE from 'three';

function CableTube({
  points,
  radius = 0.032,
  color = '#181b1a',
  highlight = false,
}: {
  points: Array<[number, number, number]>;
  radius?: number;
  color?: string;
  highlight?: boolean;
}) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p))
    );
    return new THREE.TubeGeometry(curve, 28, radius, 10, false);
  }, [points, radius]);

  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial
        color={highlight ? '#2dd4bf' : color}
        emissive={highlight ? '#0f766e' : '#000000'}
        emissiveIntensity={highlight ? 0.65 : 0}
        roughness={0.7}
        metalness={0.15}
      />
    </mesh>
  );
}

/**
 * Realistic braided internal cables routed between PSU, Motherboard, GPU, and Front Panel.
 */
export function Cables3D({
  showAtx24,
  showEps8,
  showPcie,
  showFront,
  highlightAll = false,
}: {
  showAtx24: boolean;
  showEps8: boolean;
  showPcie: boolean;
  showFront: boolean;
  highlightAll?: boolean;
}) {
  return (
    <group>
      {/* 1. ATX 24-Pin: PSU shroud pass-through -> right edge of Motherboard */}
      {showAtx24 && (
        <group>
          <CableTube
            points={[
              [-0.4, 0.75, -0.6],
              [-0.88, 1.15, 0.65],
              [-0.85, 2.35, 0.85],
              [-0.68, 2.75, 0.68],
            ]}
            radius={0.055}
            color="#1e2422"
            highlight={highlightAll}
          />
          {/* 24-pin connector plug */}
          <mesh position={[-0.68, 2.75, 0.68]}>
            <boxGeometry args={[0.1, 0.42, 0.14]} />
            <meshStandardMaterial color="#111413" roughness={0.6} />
          </mesh>
        </group>
      )}

      {/* 2. CPU EPS 8-Pin: PSU -> top-left corner of Motherboard */}
      {showEps8 && (
        <group>
          <CableTube
            points={[
              [-0.5, 0.75, -1.2],
              [-0.95, 2.2, -1.55],
              [-0.92, 4.15, -1.45],
              [-0.72, 4.02, -1.15],
            ]}
            radius={0.036}
            color="#262d2b"
            highlight={highlightAll}
          />
          <mesh position={[-0.72, 4.02, -1.15]}>
            <boxGeometry args={[0.09, 0.12, 0.18]} />
            <meshStandardMaterial color="#111413" roughness={0.6} />
          </mesh>
        </group>
      )}

      {/* 3. GPU PCIe / 12VHPWR: PSU shroud front cutout -> GPU side power header */}
      {showPcie && (
        <group>
          <CableTube
            points={[
              [-0.1, 0.82, 0.15],
              [0.25, 1.32, 0.32],
              [0.36, 1.85, 0.28],
              [0.26, 2.15, 0.18],
            ]}
            radius={0.04}
            color="#0f766e"
            highlight={highlightAll}
          />
          <mesh position={[0.26, 2.15, 0.18]}>
            <boxGeometry args={[0.12, 0.12, 0.16]} />
            <meshStandardMaterial color="#111413" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* 4. Front Panel USB/Audio + Fan headers: Front/Bottom -> Bottom of Motherboard */}
      {showFront && (
        <CableTube
          points={[
            [0.35, 1.25, 1.85],
            [-0.45, 1.25, 1.1],
            [-0.72, 1.38, 0.2],
          ]}
          radius={0.028}
          color="#334155"
          highlight={highlightAll}
        />
      )}
    </group>
  );
}
