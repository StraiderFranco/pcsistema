export interface SlotAnchor3D {
  position: [number, number, number];
  explodeOffset: [number, number, number];
  sizeHint: [number, number, number];
}

/**
 * Tower-local coordinate system (1 unit = 10 cm, matching Wissemm697 GLBs * 10):
 * +X = Case Front, -X = Case Rear I/O, +Y = Up, +Z = Open Glass Window, -Z = Motherboard Tray.
 * In PcAssembly3DView, the entire Tower group is rotated [0, -Math.PI / 2, 0] so:
 *   +Z (glass) faces -X (toward the monitor/user on desk)
 *   +X (front) faces +Z (toward the viewer)
 *   -X (rear)  faces -Z (back wall)
 */
export const SLOT_ANCHORS_3D: Record<string, SlotAnchor3D> = {
  case: {
    position: [0, 0, 0],
    explodeOffset: [0, 0, 0],
    sizeHint: [4.5, 4.85, 2.28],
  },
  motherboard: {
    position: [-0.88, 2.925, -0.84],
    explodeOffset: [0, 0, 0.7],
    sizeHint: [2.44, 3.05, 0.45],
  },
  cpu: {
    position: [-1.23, 3.55, -0.80],
    explodeOffset: [0, 0.15, 1.4],
    sizeHint: [0.42, 0.42, 0.08],
  },
  cooler: {
    position: [-1.23, 3.55, -0.75],
    explodeOffset: [0, 0.35, 2.15],
    sizeHint: [0.95, 1.35, 1.45],
  },
  ram: {
    position: [-0.35, 3.425, -0.81],
    explodeOffset: [0.3, 0.15, 1.55],
    sizeHint: [0.08, 1.35, 0.35],
  },
  storage_primary: {
    position: [-1.78, 2.765, -0.80],
    explodeOffset: [0.15, -0.1, 1.3],
    sizeHint: [0.85, 0.22, 0.06],
  },
  gpu: {
    position: [-1.495, 2.467, -0.81],
    explodeOffset: [0, -0.15, 1.85],
    sizeHint: [2.75, 0.45, 1.25],
  },
  psu: {
    position: [-1.50, 0.635, -0.05],
    explodeOffset: [-0.45, -0.2, 1.45],
    sizeHint: [1.55, 0.86, 1.5],
  },
  storage_secondary: {
    position: [0.55, 0.62, -0.05],
    explodeOffset: [0.45, -0.2, 1.2],
    sizeHint: [1.4, 0.26, 1.0],
  },
  case_fans: {
    position: [2.0, 2.45, 0.02],
    explodeOffset: [1.1, 0.15, 0],
    sizeHint: [0.25, 1.2, 1.2],
  },

  // Peripherals arranged in World space on desk to the left (-X) of the Tower
  mousepad: {
    position: [-4.8, 0.03, 0.9],
    explodeOffset: [0, 0.2, 0],
    sizeHint: [4.8, 0.04, 2.2],
  },
  monitor: {
    position: [-4.8, 2.1, -0.7],
    explodeOffset: [0, 0.7, -0.4],
    sizeHint: [4.6, 2.7, 0.22],
  },
  keyboard: {
    position: [-5.3, 0.14, 0.85],
    explodeOffset: [0, 0.35, 0.4],
    sizeHint: [3.0, 0.16, 1.05],
  },
  mouse: {
    position: [-3.05, 0.14, 0.95],
    explodeOffset: [0.3, 0.35, 0.4],
    sizeHint: [0.62, 0.24, 1.05],
  },
  speakers: {
    position: [-7.6, 0.68, -0.4],
    explodeOffset: [-0.6, 0.4, 0],
    sizeHint: [0.75, 1.35, 0.85],
  },
  audio: {
    position: [-1.95, 0.95, -0.4],
    explodeOffset: [0, 0.6, 0],
    sizeHint: [0.9, 1.8, 0.9],
  },
  ups: {
    position: [2.3, 0.9, -0.6],
    explodeOffset: [0.7, 0.2, 0],
    sizeHint: [1.0, 1.8, 2.1],
  },
};
