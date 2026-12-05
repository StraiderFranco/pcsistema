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
 * Braided internal cables in Tower-local coordinates (+X front, -X rear, +Y up, +Z glass),
 * routed directly from PSU outputs to exact Motherboard & GPU headers.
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
      {/* 1. ATX 24-Pin: PSU (-0.78, 0.88, -0.53) -> grommet (0.5, 3.0, -0.9) -> Mobo ATX24 (0.215, 2.965, -0.74) */}
      {showAtx24 && (
        <group>
          <CableTube
            points={[
              [-0.78, 0.88, -0.53],
              [0.35, 1.35, -0.92],
              [0.52, 2.75, -0.9],
              [0.215, 2.965, -0.72],
            ]}
            radius={0.052}
            color="#1e2422"
            highlight={highlightAll}
          />
          <mesh position={[0.215, 2.965, -0.72]}>
            <boxGeometry args={[0.12, 0.42, 0.1]} />
            <meshStandardMaterial color="#111413" roughness={0.6} />
          </mesh>
        </group>
      )}

      {/* 2. CPU EPS 8-Pin: PSU (-0.78, 0.85, -0.43) -> rear channel -> Mobo EPS8 (-1.39, 4.325, -0.724) */}
      {showEps8 && (
        <group>
          <CableTube
            points={[
              [-0.78, 0.85, -0.43],
              [-1.45, 2.1, -0.95],
              [-1.45, 4.45, -0.92],
              [-1.39, 4.325, -0.724],
            ]}
            radius={0.036}
            color="#262d2b"
            highlight={highlightAll}
          />
          <mesh position={[-1.39, 4.325, -0.724]}>
            <boxGeometry args={[0.18, 0.12, 0.09]} />
            <meshStandardMaterial color="#111413" roughness={0.6} />
          </mesh>
        </group>
      )}

      {/* 3. GPU PCIe / 12VHPWR: PSU (-0.78, 0.71, -0.21) -> shroud cutout -> GPU header (-0.11, 2.40, 0.41) */}
      {showPcie && (
        <group>
          <CableTube
            points={[
              [-0.78, 0.71, -0.21],
              [-0.1, 1.1, 0.12],
              [0.05, 1.95, 0.48],
              [-0.11, 2.4, 0.41],
            ]}
            radius={0.04}
            color="#0f766e"
            highlight={highlightAll}
          />
          <mesh position={[-0.11, 2.4, 0.41]}>
            <boxGeometry args={[0.16, 0.12, 0.12]} />
            <meshStandardMaterial color="#111413" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* 4. Front Panel USB/Audio: Front I/O -> Mobo bottom headers (-0.13, 1.49, -0.74) */}
      {showFront && (
        <CableTube
          points={[
            [1.65, 1.25, -0.88],
            [0.4, 1.28, -0.92],
            [-0.13, 1.49, -0.74],
          ]}
          radius={0.026}
          color="#334155"
          highlight={highlightAll}
        />
      )}
    </group>
  );
}
