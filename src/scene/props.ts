import type { Kit } from "./kit";

/** Palette from the art bible, plus the few bright accents it allows. */
const C = {
  wood: "#5a4031",
  woodDark: "#3d2b23",
  woodLight: "#7a5a42",
  rope: "#8a6f4e",
  stone: "#6d6b75",
  stoneDark: "#4a4854",
  stoneLight: "#8e8c96",
  brick: "#a2402f",
  brickDark: "#742b22",
  plaster: "#b9ab95",
  metal: "#7b8088",
  metalDark: "#474b54",
  leaf: "#2f6b45",
  leafDark: "#1f4d3a",
  leafBlue: "#23605c",
  autumn: "#b06a24",
  bark: "#3a2d2b",
  bone: "#cfc4b0",
  glow: "#ffd98a",
  blood: "#8f1a1c",
  black: "#0b0a0f",
};

export type Prop = (kit: Kit) => void;

/** A house without its roof. Doors, windows and shutters fit every one of them. */
export const cabin = (kit: Kit, plaster: string) => {
  // The foundation goes deep, for houses on a slope.
  kit.box(1.3, 0.8, 1.15, C.stoneDark, { at: [0, -0.36, 0], rough: 0.03 });
  kit.box(1.35, 0.16, 1.2, C.stoneDark, { at: [0, 0.06, 0], rough: 0.03 });
  kit.box(1.2, 0.8, 1.02, plaster, { at: [0, 0.5, 0], rough: 0.02 });
  for (const [x, z] of [
    [-0.6, -0.5],
    [0.6, -0.5],
    [-0.6, 0.5],
    [0.6, 0.5],
  ] as const) {
    kit.box(0.1, 0.84, 0.1, C.woodDark, { at: [x, 0.5, z] });
  }
  kit.box(1.24, 0.08, 0.06, C.woodDark, { at: [0, 0.62, 0.52] });
  kit.box(0.3, 0.52, 0.06, C.wood, { at: [0, 0.36, 0.53] });
  kit.ball(0.03, C.glow, { at: [0.09, 0.36, 0.58] }, 0);
  for (const x of [-0.38, 0.38]) {
    kit.box(0.24, 0.24, 0.04, C.woodDark, { at: [x, 0.5, 0.52] });
    kit.box(0.17, 0.17, 0.05, C.glow, { at: [x, 0.5, 0.53] });
  }
};

export const house: Prop = (kit) => {
  cabin(kit, C.plaster);
  // Two sloping rows of tiles per side
  for (const side of [-1, 1]) {
    kit.box(1.5, 0.09, 0.46, C.brick, { at: [0, 1.0, side * 0.5], turn: [side * 0.72, 0, 0], rough: 0.03 });
    kit.box(1.46, 0.1, 0.46, C.brickDark, { at: [0, 1.27, side * 0.2], turn: [side * 0.72, 0, 0], rough: 0.03 });
  }
  kit.box(1.52, 0.1, 0.14, C.stoneLight, { at: [0, 1.44, 0], rough: 0.02 });
  kit.box(0.22, 0.55, 0.22, C.stoneDark, { at: [0.42, 1.45, -0.2], rough: 0.02 });
};

export const deadTree: Prop = (kit) => {
  kit.beam([0, 0, 0], [0.08, 0.9, 0.05], 0.14, C.bark, 6, 0.7);
  kit.beam([0.08, 0.85, 0.05], [-0.12, 1.7, 0.1], 0.1, C.bark, 5, 0.4);
  kit.beam([0.05, 0.8, 0.05], [0.65, 1.4, 0.15], 0.07, C.bark, 5, 0.4);
  kit.beam([0.4, 1.15, 0.1], [0.5, 1.75, -0.1], 0.04, C.bark, 4, 0.4);
  kit.beam([0, 1.05, 0.08], [-0.6, 1.45, -0.2], 0.06, C.bark, 5, 0.4);
  kit.beam([-0.35, 1.3, -0.07], [-0.45, 1.8, 0.1], 0.035, C.bark, 4, 0.4);
  for (const angle of [0.3, 2.2, 4.1, 5.3]) {
    kit.beam([0, 0.12, 0], [Math.cos(angle) * 0.4, -0.04, Math.sin(angle) * 0.4], 0.07, C.bark, 4, 0.5);
  }
};

const bush =
  (main: string, dark: string): Prop =>
  (kit) => {
    kit.ball(0.4, dark, { at: [0, 0.2, 0], rough: 0.09 });
    kit.ball(0.32, main, { at: [0.28, 0.24, 0.12], rough: 0.08 });
    kit.ball(0.28, main, { at: [-0.26, 0.22, 0.14], rough: 0.08 });
    kit.ball(0.26, main, { at: [0.02, 0.42, -0.06], rough: 0.08 });
  };

export const greenBush = bush(C.leaf, C.leafDark);
export const blueBush = bush(C.leafBlue, C.leafDark);
export const autumnBush = bush(C.autumn, "#7b4a1f");

export const pine: Prop = (kit) => {
  kit.tube(0.08, 0.12, 0.5, C.bark, { at: [0, 0.25, 0] });
  kit.cone(0.62, 0.8, C.leafDark, { at: [0, 0.75, 0], rough: 0.06 }, 7);
  kit.cone(0.48, 0.75, C.leaf, { at: [0, 1.2, 0], rough: 0.05 }, 7);
  kit.cone(0.3, 0.65, C.leaf, { at: [0, 1.65, 0], rough: 0.04 }, 6);
};

export const rock: Prop = (kit) => {
  kit.ball(0.4, C.stone, { at: [0, 0.18, 0], size: [1.1, 0.75, 0.9], rough: 0.09 });
  kit.ball(0.2, C.stoneDark, { at: [0.4, 0.08, 0.15], rough: 0.05 });
};

export const rubble: Prop = (kit) => {
  const bits = [
    [0, 0, 0.24],
    [0.35, 0.1, 0.18],
    [-0.3, 0.2, 0.2],
    [0.1, -0.35, 0.17],
    [-0.25, -0.25, 0.14],
    [0.45, -0.2, 0.12],
  ];
  for (const [x, z, r] of bits as [number, number, number][]) {
    kit.box(r * 1.7, r * 1.1, r * 1.4, r > 0.17 ? C.stoneLight : C.stone, {
      at: [x, r * 0.4, z],
      turn: [x * 2, z * 7, x],
      rough: 0.05,
    });
  }
};

export const brickPile: Prop = (kit) => {
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const reach = 0.12 + (i % 4) * 0.12;
    kit.box(0.26, 0.12, 0.14, i % 2 ? C.brick : C.brickDark, {
      at: [Math.cos(angle) * reach, 0.06 + (i > 5 ? 0.12 : 0), Math.sin(angle) * reach],
      turn: [0.1 * (i % 3), angle, 0.15 * (i % 2)],
    });
  }
};

export const crate: Prop = (kit) => {
  kit.box(0.5, 0.5, 0.5, C.woodLight, { at: [0, 0.25, 0], rough: 0.015 });
  for (const y of [0.05, 0.45]) kit.box(0.56, 0.08, 0.56, C.wood, { at: [0, y, 0] });
};

export const barrel: Prop = (kit) => {
  kit.tube(0.2, 0.2, 0.55, C.woodLight, { at: [0, 0.28, 0] }, 9);
  kit.tube(0.235, 0.235, 0.22, C.wood, { at: [0, 0.28, 0] }, 9);
  kit.ring(0.22, 0.02, C.metalDark, { at: [0, 0.45, 0], turn: [Math.PI / 2, 0, 0] });
  kit.ring(0.22, 0.02, C.metalDark, { at: [0, 0.12, 0], turn: [Math.PI / 2, 0, 0] });
};

export const planks: Prop = (kit) => {
  for (let i = 0; i < 6; i++) {
    kit.box(1.05 - i * 0.07, 0.06, 0.15, i % 2 ? C.wood : C.woodLight, {
      at: [Math.sin(i * 5) * 0.15, 0.06 + i * 0.05, Math.cos(i * 3) * 0.2],
      turn: [0.12 * (i % 2), i * 1.1, 0.08],
    });
  }
};

export const cart: Prop = (kit) => {
  kit.group({ turn: [0, 0, 0.18] }, () => {
    kit.box(1.0, 0.1, 0.6, C.wood, { at: [0, 0.4, 0], rough: 0.02 });
    for (const z of [-0.3, 0.3]) kit.box(1.0, 0.26, 0.06, C.woodLight, { at: [0, 0.54, z] });
    kit.beam([0.5, 0.4, 0.2], [1.15, 0.2, 0.2], 0.035, C.woodDark);
    kit.beam([0.5, 0.4, -0.2], [1.15, 0.2, -0.2], 0.035, C.woodDark);
  });
  kit.ring(0.3, 0.05, C.woodDark, { at: [-0.15, 0.3, 0.4] });
  kit.box(0.55, 0.05, 0.04, C.woodDark, { at: [-0.15, 0.3, 0.4], turn: [0, 0, 0.5] });
  kit.box(0.05, 0.55, 0.04, C.woodDark, { at: [-0.15, 0.3, 0.4], turn: [0, 0, 0.5] });
  kit.ring(0.3, 0.05, C.woodDark, { at: [-0.5, 0.05, -0.75], turn: [Math.PI / 2 - 0.15, 0, 0] });
};

export const spool: Prop = (kit) => {
  kit.group({ at: [0, 0.32, 0], turn: [0, 0.4, 0] }, () => {
    kit.tube(0.16, 0.16, 0.5, C.rope, { turn: [Math.PI / 2, 0, 0] }, 9);
    for (const z of [-0.26, 0.26])
      kit.tube(0.34, 0.34, 0.07, C.woodLight, { at: [0, 0, z], turn: [Math.PI / 2, 0, 0] }, 12);
  });
};

/** Round stone basin; the water disc is added by the scene. */
export const pool: Prop = (kit) => {
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    kit.box(0.42, 0.3, 0.26, i % 3 ? C.stone : C.stoneLight, {
      at: [Math.cos(angle) * 0.92, 0.12, Math.sin(angle) * 0.92],
      turn: [0, -angle + Math.PI / 2, 0],
      rough: 0.05,
    });
  }
  kit.tube(0.85, 0.85, 0.06, "#2f7f8c", { at: [0, 0.13, 0] }, 14);
};

export const well: Prop = (kit) => {
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    kit.box(0.2, 0.3, 0.13, i % 2 ? C.stone : C.stoneLight, {
      at: [Math.cos(angle) * 0.27, 0.14, Math.sin(angle) * 0.27],
      turn: [0, -angle + Math.PI / 2, 0],
      rough: 0.03,
    });
  }
  kit.tube(0.24, 0.24, 0.05, "#2f7f8c", { at: [0, 0.18, 0] }, 9);
  for (const x of [-0.3, 0.3]) kit.box(0.07, 0.8, 0.07, C.wood, { at: [x, 0.5, 0] });
  for (const side of [-1, 1]) {
    kit.box(0.85, 0.05, 0.36, C.woodDark, { at: [0, 0.98, side * 0.14], turn: [side * 0.6, 0, 0] });
  }
};

export const radioTower: Prop = (kit) => {
  const height = 3.4;
  const spread = (y: number) => 0.42 * (1 - (y / height) * 0.82);
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  for (const [x, z] of corners) {
    kit.beam([x * spread(0), 0, z * spread(0)], [x * spread(height), height, z * spread(height)], 0.045, C.metal, 4);
  }
  for (let i = 0; i < 6; i++) {
    const [low, high] = [i * 0.55, (i + 1) * 0.55];
    corners.forEach(([x, z], c) => {
      const [nx, nz] = corners[(c + 1) % 4]!;
      const color = i % 2 ? C.stoneLight : C.blood;
      kit.beam([x * spread(low), low, z * spread(low)], [nx * spread(high), high, nz * spread(high)], 0.026, color, 4);
      kit.beam(
        [x * spread(high), high, z * spread(high)],
        [nx * spread(high), high, nz * spread(high)],
        0.026,
        color,
        4,
      );
    });
  }
  kit.tube(0.02, 0.03, 0.8, C.metal, { at: [0, height + 0.4, 0] }, 4);
  kit.ball(0.08, "#ff3b30", { at: [0, height + 0.8, 0] });
  kit.tube(0.26, 0.1, 0.12, C.stoneLight, { at: [0.24, 2.6, 0.1], turn: [0, 0, -1.4] }, 9);
};

export const planter: Prop = (kit) => {
  kit.box(1.5, 0.22, 0.42, C.wood, { at: [0, 0.11, 0], rough: 0.02 });
  for (let i = 0; i < 6; i++) {
    kit.ball(0.15, i % 2 ? C.leaf : C.leafDark, { at: [-0.6 + i * 0.24, 0.27, (i % 2) * 0.12 - 0.06], rough: 0.04 });
    if (i % 2) kit.ball(0.05, C.blood, { at: [-0.55 + i * 0.24, 0.42, 0.08] }, 0);
  }
};

export const grave: Prop = (kit) => {
  kit.box(0.4, 0.55, 0.1, C.stone, { at: [0, 0.27, 0], turn: [-0.12, 0, 0.06], rough: 0.02 });
  kit.tube(0.2, 0.2, 0.1, C.stone, { at: [0, 0.54, -0.03], turn: [Math.PI / 2 - 0.12, 0, 0] }, 9);
  kit.box(0.5, 0.08, 0.8, C.bark, { at: [0, 0.03, 0.45], rough: 0.03 });
};

export const hatch: Prop = (kit) => {
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    kit.box(0.44, 0.24, 0.24, i % 2 ? C.stoneLight : C.stone, {
      at: [Math.cos(angle) * 0.78, 0.1, Math.sin(angle) * 0.78],
      turn: [0, -angle + Math.PI / 2, 0],
      rough: 0.04,
    });
  }
  for (let i = -3; i <= 3; i++) {
    const length = 2 * Math.sqrt(Math.max(0, 0.7 ** 2 - (i * 0.2) ** 2));
    kit.box(length, 0.12, 0.18, i % 2 ? C.wood : C.woodLight, { at: [0, 0.12, i * 0.2] });
  }
  kit.ring(0.12, 0.025, C.metalDark, { at: [0.3, 0.2, 0], turn: [Math.PI / 2 - 0.3, 0, 0] });
};

export const boat: Prop = (kit) => {
  kit.box(1.5, 0.1, 0.42, C.woodDark, { at: [0, 0.02, 0] });
  for (const side of [-1, 1]) {
    kit.box(1.35, 0.3, 0.07, C.woodLight, { at: [0, 0.16, side * 0.27], turn: [side * 0.35, 0, 0] });
    for (const end of [-1, 1]) {
      kit.box(0.5, 0.3, 0.07, C.wood, {
        at: [end * 0.84, 0.2, side * 0.14],
        turn: [side * 0.3, side * end * 0.6, end * 0.1],
      });
    }
  }
  for (const x of [-0.4, 0.05, 0.5]) kit.box(0.14, 0.05, 0.55, C.wood, { at: [x, 0.22, 0] });
  kit.beam([-0.5, 0.28, 0.1], [0.6, 0.32, 0.42], 0.025, C.woodLight, 5);
};

/** A ladder of the given length, lying along +Y from the origin. */
export const ladder =
  (length: number): Prop =>
  (kit) => {
    for (const x of [-0.24, 0.24]) kit.box(0.08, length, 0.08, C.woodLight, { at: [x, length / 2, 0] });
    for (let y = 0.2; y < length; y += 0.3) kit.box(0.5, 0.06, 0.06, C.wood, { at: [0, y, 0] });
  };

export const gondola: Prop = (kit) => {
  kit.box(0.8, 0.1, 0.6, C.woodDark, { at: [0, 0, 0] });
  for (const z of [-0.28, 0.28]) kit.box(0.8, 0.26, 0.05, C.wood, { at: [0, 0.18, z] });
  for (const x of [-0.38, 0.38]) kit.box(0.05, 0.26, 0.6, C.wood, { at: [x, 0.18, 0] });
  for (const x of [-0.36, 0.36]) kit.beam([x, 0.28, 0], [x * 0.7, 1.5, 0], 0.025, C.rope, 4);
  kit.box(0.62, 0.1, 0.12, C.metalDark, { at: [0, 1.52, 0] });
};

export const post: Prop = (kit) => {
  kit.box(0.16, 1.5, 0.16, C.wood, { at: [0, 0.75, 0], rough: 0.015 });
  kit.box(0.7, 0.12, 0.14, C.woodDark, { at: [0, 1.4, 0] });
  kit.beam([0.25, 1.36, 0], [0, 0.95, 0], 0.035, C.woodDark, 4);
};

export const lantern: Prop = (kit) => {
  kit.tube(0.035, 0.05, 1.15, C.metalDark, { at: [0, 0.57, 0] }, 5);
  kit.beam([0, 1.1, 0], [0.24, 1.16, 0], 0.025, C.metalDark, 4);
  kit.box(0.15, 0.2, 0.15, C.glow, { at: [0.24, 1.0, 0] });
  kit.cone(0.15, 0.1, C.metalDark, { at: [0.24, 1.15, 0] }, 4);
};

/** Stones, crossed logs and two seats. The scene adds the flames. */
export const campfire: Prop = (kit) => {
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const at = [Math.cos(angle) * 0.4, 0.06, Math.sin(angle) * 0.4] as const;
    kit.ball(0.12, i % 2 ? C.stone : C.stoneDark, { at, rough: 0.03 }, 0);
  }
  for (const angle of [0.2, 2.3, 4.4]) {
    const [x, z] = [Math.cos(angle) * 0.26, Math.sin(angle) * 0.26];
    kit.beam([x, 0.03, z], [-x * 0.3, 0.32, -z * 0.3], 0.055, C.bark, 5);
  }
  for (const [x, z, turn] of [
    [-0.95, 0.25, 0.3],
    [0.6, -0.8, 1.9],
  ] as const) {
    kit.tube(0.15, 0.15, 0.85, C.wood, { at: [x, 0.14, z], turn: [Math.PI / 2, 0, turn], rough: 0.015 }, 8);
  }
};

export const reeds: Prop = (kit) => {
  for (let i = 0; i < 7; i++) {
    const [x, z] = [Math.cos(i * 2.4) * 0.07 * Math.sqrt(i + 1), Math.sin(i * 2.4) * 0.07 * Math.sqrt(i + 1)];
    const height = 0.5 + ((i * 5) % 7) * 0.05;
    kit.beam([x, 0, z], [x * 1.5, height, z * 1.5], 0.022, i % 2 ? C.leaf : C.leafDark, 4, 0.6);
    if (i % 2) kit.tube(0.035, 0.035, 0.15, C.wood, { at: [x * 1.55, height, z * 1.55] }, 5);
  }
};

export const signpost: Prop = (kit) => {
  kit.box(0.08, 0.9, 0.08, C.wood, { at: [0, 0.45, 0] });
  kit.box(0.6, 0.18, 0.05, C.woodLight, { at: [0.12, 0.78, 0.04], turn: [0, 0.2, 0.05] });
  kit.box(0.5, 0.16, 0.05, C.woodLight, { at: [-0.1, 0.55, 0.04], turn: [0, -0.3, -0.07] });
};

export const PALETTE = C;
