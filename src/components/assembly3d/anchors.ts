export interface SlotAnchor3D {
  position: [number, number, number];
  explodeOffset: [number, number, number];
  rotation?: [number, number, number];
  sizeHint: [number, number, number];
}

/**
 * 3D coordinate system (units ≈ meters * 10, so 1 unit ≈ 10cm):
 * Case center at [0, 1.5, 0], height ≈ 4.6, depth ≈ 4.4, width ≈ 2.2
 * Open glass side faces +X. Front panel faces +Z.
 */
export const SLOT_ANCHORS_3D: Record<string, SlotAnchor3D> = {
  case: {
    position: [0, 2.3, 0],
    explodeOffset: [0, 0, 0],
    sizeHint: [2.2, 4.6, 4.4],
  },
  motherboard: {
    position: [-0.82, 2.7, -0.35],
    explodeOffset: [0.6, 0, 0],
    sizeHint: [0.12, 2.9, 2.4],
  },
  cpu: {
    position: [-0.71, 3.1, -0.35],
    explodeOffset: [1.35, 0.25, 0],
    sizeHint: [0.08, 0.45, 0.45],
  },
  cooler: {
    position: [-0.36, 3.1, -0.35],
    explodeOffset: [2.1, 0.4, 0],
    sizeHint: [0.65, 0.85, 0.7],
  },
  ram: {
    position: [-0.62, 3.1, 0.28],
    explodeOffset: [1.55, 0.2, 0.35],
    sizeHint: [0.35, 1.05, 0.08],
  },
  storage_primary: {
    position: [-0.71, 2.48, -0.25],
    explodeOffset: [1.3, -0.1, 0.2],
    sizeHint: [0.05, 0.22, 0.78],
  },
  gpu: {
    position: [-0.25, 2.05, -0.28],
    explodeOffset: [1.85, -0.2, 0],
    sizeHint: [1.15, 0.42, 2.55],
  },
  psu: {
    position: [-0.08, 0.56, -1.25],
    explodeOffset: [1.4, -0.35, -0.5],
    sizeHint: [1.5, 0.86, 1.5],
  },
  storage_secondary: {
    position: [-0.25, 0.56, 0.65],
    explodeOffset: [1.2, -0.35, 0.6],
    sizeHint: [1.0, 0.26, 1.4],
  },
  case_fans: {
    position: [0, 2.5, 1.98],
    explodeOffset: [0, 0.2, 1.15],
    sizeHint: [1.2, 3.4, 0.25],
  },

  // Peripherals arranged on desk next to tower (for full_setup)
  mousepad: {
    position: [-4.6, 0.03, 0.9],
    explodeOffset: [0, 0.2, 0],
    sizeHint: [4.8, 0.04, 2.2],
  },
  monitor: {
    position: [-4.6, 2.1, -0.7],
    explodeOffset: [0, 0.7, -0.4],
    sizeHint: [4.6, 2.7, 0.22],
  },
  keyboard: {
    position: [-5.1, 0.14, 0.85],
    explodeOffset: [0, 0.35, 0.4],
    sizeHint: [3.0, 0.16, 1.05],
  },
  mouse: {
    position: [-2.85, 0.14, 0.95],
    explodeOffset: [0.3, 0.35, 0.4],
    sizeHint: [0.62, 0.24, 1.05],
  },
  speakers: {
    position: [-7.4, 0.68, -0.4],
    explodeOffset: [-0.6, 0.4, 0],
    sizeHint: [0.75, 1.35, 0.85],
  },
  audio: {
    position: [-1.75, 0.95, -0.4],
    explodeOffset: [0, 0.6, 0],
    sizeHint: [0.9, 1.8, 0.9],
  },
  ups: {
    position: [2.2, 0.9, -0.6],
    explodeOffset: [0.7, 0.2, 0],
    sizeHint: [1.0, 1.8, 2.1],
  },
};
