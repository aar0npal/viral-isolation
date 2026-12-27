import type { Kit, Triple } from "../kit";
import { model } from "../kit";
import { once } from "../once";
import type { Prop } from "../props";
import { cabin, PALETTE } from "../props";
import { CREAM, GOLD, NIGHT, RED, TEAL } from "./vehicles";
import { WHEEL } from "./lines";

/** Everything built for Luna Pier. Like the village, all of it is boxes, tubes and cones with an ink line. */

const { wood, woodDark, woodLight, stoneDark, stoneLight, metal, metalDark, glow } = PALETTE;
const FULL = Math.PI * 2;

const around = (count: number, radius: number, build: (x: number, z: number, angle: number, i: number) => void) => {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * FULL;
    build(Math.cos(angle) * radius, Math.sin(angle) * radius, angle, i);
  }
};

const AWNINGS = [
  [RED, CREAM],
  [TEAL, CREAM],
  [GOLD, "#7a3a5e"],
  ["#5b3f8a", CREAM],
] as const;

/** The houses of the park: stalls under a striped tent roof. */
export const stall =
  (house: number): Prop =>
  (kit) => {
    const colors = AWNINGS[house % AWNINGS.length]!;
    cabin(kit, house % 2 ? "#c9b896" : "#a7b3a6");
    // Four sides, turned so that they line up with the walls.
    kit.stripes(0.16, 1.02, 0.62, colors, { at: [0, 1.2, 0], size: [1.04, 1, 0.92] }, 16);
    kit.stripes(1.02, 0.98, 0.16, [colors[1], colors[0]], { at: [0, 0.83, 0], size: [1.04, 1, 0.92] }, 16);
    kit.ball(0.12, GOLD, { at: [0, 1.56, 0] }, 1);
    kit.beam([0, 1.56, 0], [0, 1.95, 0], 0.022, woodDark, 4);
  };

export const palm: Prop = (kit) => {
  const bend = [0, 0.05, 0.16, 0.32, 0.54];
  for (let i = 1; i < bend.length; i++) {
    const [low, high] = [i - 1, i].map((step) => [bend[step]!, step * 0.46, 0] as const);
    kit.beam(low!, high!, 0.12 - i * 0.012, i % 2 ? "#6d5440" : "#5d4736", 7, 0.8);
  }
  const top = [0.54, 1.86, 0] as const;
  around(7, 1, (x, z, _, i) => {
    const mid = [top[0] + x * 0.5, top[1] + 0.22, z * 0.5] as const;
    const tip = [top[0] + x * 0.98, top[1] - 0.18 - (i % 2) * 0.12, z * 0.98] as const;
    kit.beam(top, mid, 0.05, PALETTE.leafDark, 4, 1.8);
    kit.beam(mid, tip, 0.1, i % 2 ? PALETTE.leaf : PALETTE.leafBlue, 4, 0.15);
  });
  for (const [x, z] of [
    [0.1, 0.06],
    [-0.08, 0.1],
    [0, -0.12],
  ] as const)
    kit.ball(0.075, "#7a5230", { at: [top[0] + x, top[1] - 0.09, z] }, 0);
};

export const umbrella =
  (main: string): Prop =>
  (kit) => {
    kit.beam([0, 0, 0], [0.12, 1.1, 0], 0.03, woodLight, 5);
    kit.stripes(0, 0.62, 0.3, [main, CREAM], { at: [0.13, 1.12, 0], turn: [0, 0, -0.12] }, 10);
    kit.box(0.42, 0.03, 0.95, main, { at: [0.62, 0.05, 0.15], turn: [0, 0.2, 0] });
    kit.box(0.42, 0.035, 0.18, CREAM, { at: [0.55, 0.06, -0.2], turn: [0, 0.2, 0] });
  };

/** A lamp post with two arms, as tall as three people. */
export const lamp: Prop = (kit) => {
  kit.tube(0.12, 0.16, 0.16, NIGHT, { at: [0, 0.08, 0] }, 8);
  kit.tube(0.04, 0.06, 2, NIGHT, { at: [0, 1.05, 0] }, 6);
  for (const x of [-0.24, 0.24]) {
    kit.beam([0, 1.8, 0], [x, 1.98, 0], 0.03, NIGHT, 4);
    kit.ball(0.12, glow, { at: [x, 2.08, 0] });
  }
  kit.ball(0.07, GOLD, { at: [0, 2.1, 0] }, 0);
};

export const bench: Prop = (kit) => {
  for (const x of [-0.38, 0.38]) kit.box(0.07, 0.3, 0.34, metalDark, { at: [x, 0.15, 0] });
  kit.box(1, 0.06, 0.34, woodLight, { at: [0, 0.31, 0] });
  kit.box(1, 0.2, 0.05, wood, { at: [0, 0.55, -0.17], turn: [-0.2, 0, 0] });
};

export const popcorn: Prop = (kit) => {
  kit.box(0.72, 0.4, 0.46, RED, { at: [0, 0.42, 0] });
  kit.box(0.6, 0.44, 0.38, "#f0dc9a", { at: [0, 0.84, 0] });
  for (const [x, y] of [
    [-0.18, 0.72],
    [0.02, 0.78],
    [0.2, 0.7],
    [-0.08, 0.66],
    [0.12, 0.64],
  ] as const)
    kit.ball(0.09, "#fbf0c8", { at: [x, y, 0.18] }, 0);
  kit.stripes(0.2, 0.56, 0.28, [RED, CREAM], { at: [0, 1.2, 0] }, 12);
  for (const x of [-0.38, 0.38]) kit.ring(0.21, 0.035, woodDark, { at: [x, 0.22, 0], turn: [0, Math.PI / 2, 0] }, 12);
  kit.beam([0.36, 0.5, 0], [0.72, 0.66, 0], 0.03, woodDark, 4);
};

/** Ring the bell, win a bear. */
export const highStriker: Prop = (kit) => {
  kit.box(0.7, 0.14, 0.7, woodDark, { at: [0, 0.07, 0] });
  kit.box(0.34, 2.6, 0.1, CREAM, { at: [0, 1.4, -0.2] });
  for (let i = 0; i < 6; i++) kit.box(0.36, 0.12, 0.11, i % 2 ? TEAL : RED, { at: [0, 0.5 + i * 0.38, -0.19] });
  kit.tube(0.2, 0.2, 0.1, GOLD, { at: [0, 2.78, -0.18], turn: [Math.PI / 2, 0, 0] }, 12);
  kit.tube(0.16, 0.18, 0.1, metal, { at: [0, 0.18, 0.14] }, 10);
  kit.beam([0.3, 0.1, 0.3], [0.5, 0.75, 0.1], 0.03, woodLight, 4);
  kit.tube(0.1, 0.1, 0.26, wood, { at: [0.51, 0.78, 0.09], turn: [Math.PI / 2, 0, 0.3] }, 8);
};

export const balloons: Prop = (kit) => {
  kit.box(0.5, 0.42, 0.36, TEAL, { at: [0, 0.3, 0] });
  for (const [x, y, z, color] of [
    [-0.24, 1.55, 0, RED],
    [0.2, 1.7, 0.06, GOLD],
    [0, 1.95, -0.08, "#6fa3d6"],
    [-0.08, 1.38, 0.2, "#7fbf6a"],
    [0.32, 1.36, -0.1, "#b96fc0"],
  ] as const) {
    kit.beam([0, 0.5, 0], [x, y - 0.18, z], 0.01, CREAM, 3);
    kit.ball(0.17, color, { at: [x, y, z], size: [1, 1.18, 1] });
  }
};

/** A door in the shape of a skull. The rails lead in, and nobody asks where to. */
export const ghostTrain: Prop = (kit) => {
  kit.box(1.7, 1.5, 0.7, "#3a3050", { at: [0, 0.75, -0.35], rough: 0.02 });
  kit.box(1.86, 0.16, 0.86, "#241d34", { at: [0, 1.52, -0.35] });
  for (const x of [-0.72, 0.72]) {
    kit.box(0.3, 1.95, 0.34, "#4a3d66", { at: [x, 0.95, 0], rough: 0.02 });
    kit.cone(0.27, 0.46, RED, { at: [x, 2.15, 0], turn: [0, Math.PI / 4, 0] }, 4);
  }
  kit.ball(0.56, PALETTE.bone, { at: [0, 1.62, 0], size: [1, 0.9, 0.55] });
  for (const x of [-0.2, 0.2]) {
    kit.ball(0.15, PALETTE.black, { at: [x, 1.66, 0.25], size: [1, 1.1, 0.5] });
    kit.ball(0.05, "#ff5a3c", { at: [x, 1.66, 0.33] }, 0);
  }
  kit.cone(0.07, 0.14, PALETTE.black, { at: [0, 1.46, 0.31] }, 3);
  for (let i = -3; i <= 3; i++) kit.box(0.1, 0.18, 0.08, PALETTE.bone, { at: [i * 0.12, 1.22, 0.16] });
  kit.box(0.98, 1.1, 0.06, PALETTE.black, { at: [0, 0.55, 0.02] });
  for (const x of [-0.24, 0.24]) kit.box(0.05, 0.05, 1.1, metal, { at: [x, 0.05, 0.5] });
  for (let i = 0; i < 4; i++) kit.box(0.74, 0.04, 0.1, woodDark, { at: [0, 0.03, 0.18 + i * 0.26] });
};

export const lighthouse: Prop = (kit) => {
  kit.tube(0.95, 1.1, 0.5, stoneDark, { at: [0, 0.05, 0], rough: 0.04 }, 12);
  for (let i = 0; i < 6; i++) {
    const [low, high] = [0.78 - i * 0.055, 0.78 - (i + 1) * 0.055];
    kit.tube(high, low, 0.62, i % 2 ? CREAM : RED, { at: [0, 0.6 + i * 0.62, 0] }, 14);
  }
  kit.box(0.34, 0.6, 0.1, woodDark, { at: [0.2, 0.62, 0.74], turn: [0, 0.26, 0] });
  for (const y of [1.7, 2.9]) kit.box(0.18, 0.26, 0.08, NIGHT, { at: [0.1, y, 0.68 - y * 0.08] });
  kit.tube(0.66, 0.6, 0.12, stoneLight, { at: [0, 4.05, 0] }, 14);
  around(10, 0.6, (x, z) => kit.beam([x, 4.1, z], [x, 4.4, z], 0.02, metalDark, 4));
  kit.ring(0.6, 0.025, metalDark, { at: [0, 4.4, 0], turn: [Math.PI / 2, 0, 0] }, 18);
  kit.tube(0.32, 0.32, 0.6, "#fff0b8", { at: [0, 4.4, 0] }, 10);
  kit.cone(0.52, 0.5, RED, { at: [0, 4.94, 0] }, 12);
  kit.ball(0.08, GOLD, { at: [0, 5.24, 0] }, 0);
};
/** Height of the lamp above the foot of the lighthouse. */
export const LAMP_HEIGHT = 4.4;

export const TENT = { radius: 2.35, eaves: 1.35, top: 3.6 };
export const bigTop: Prop = (kit) => {
  const { radius, eaves, top } = TENT;
  const colors = [RED, CREAM];
  kit.stripes(radius, radius, eaves, colors, { at: [0, eaves / 2, 0] }, 24);
  kit.stripes(0.34, radius + 0.28, top - eaves - 0.35, colors, { at: [0, (top + eaves - 0.35) / 2, 0] }, 24);
  kit.stripes(radius + 0.28, radius + 0.26, 0.22, [CREAM, RED], { at: [0, eaves - 0.05, 0] }, 24);
  kit.stripes(0, 0.36, 0.5, colors, { at: [0, top - 0.1, 0] }, 12);
  kit.beam([0, top, 0], [0, top + 0.8, 0], 0.035, woodDark, 5);
  // The way in, with the curtains tied back.
  kit.box(1, 1.12, 0.1, PALETTE.black, { at: [0, 0.56, radius - 0.02] });
  for (const side of [-1, 1]) {
    kit.beam([side * 0.42, 1.15, radius + 0.08], [side * 0.62, 0.05, radius + 0.06], 0.13, GOLD, 5, 1.1);
    kit.box(0.09, 1.3, 0.09, woodDark, { at: [side * 0.66, 0.65, radius + 0.12] });
  }
  kit.box(1.5, 0.34, 0.1, NIGHT, { at: [0, 1.42, radius + 0.24], turn: [-0.12, 0, 0] });
  around(8, radius + 0.7, (x, z) => {
    kit.beam([x * 0.86, eaves, z * 0.86], [x, 0, z], 0.018, PALETTE.rope, 3);
    kit.box(0.06, 0.2, 0.06, woodDark, { at: [x, 0.08, z] });
  });
};

export const CAROUSEL = { radius: 1.45, roof: 1.6, horses: 8 };
/** The part of the carousel that turns, without its horses. */
export const buildCarousel = once(() =>
  model((kit) => {
    const { radius, roof } = CAROUSEL;
    kit.tube(radius, radius, 0.14, woodLight, { at: [0, 0.2, 0] }, 24);
    kit.stripes(0.42, 0.42, roof, [CREAM, TEAL], { at: [0, roof / 2 + 0.2, 0] }, 12);
    kit.stripes(0.1, radius + 0.16, 0.5, [RED, CREAM], { at: [0, roof + 0.43, 0] }, 16);
    kit.stripes(radius + 0.16, radius + 0.12, 0.24, [GOLD, RED], { at: [0, roof + 0.08, 0] }, 16);
    kit.ball(0.14, GOLD, { at: [0, roof + 0.74, 0] });
    around(8, radius - 0.38, (x, z) => kit.beam([x, 0.2, z], [x, roof, z], 0.025, GOLD, 5));
  }),
);
export const horse: Prop = (kit) => {
  kit.ball(0.2, CREAM, { at: [0, 0, 0], size: [0.72, 0.8, 1.35] });
  kit.beam([0, 0.08, 0.18], [0, 0.36, 0.34], 0.09, CREAM, 6, 0.75);
  kit.ball(0.1, CREAM, { at: [0, 0.4, 0.42], size: [0.75, 0.8, 1.5], turn: [0.5, 0, 0] });
  kit.box(0.04, 0.3, 0.1, RED, { at: [0, 0.32, 0.22], turn: [0.5, 0, 0] });
  kit.box(0.3, 0.05, 0.22, RED, { at: [0, 0.16, -0.03] });
  for (const [x, z, reach] of [
    [-0.09, 0.2, 0.16],
    [0.09, 0.2, 0.05],
    [-0.09, -0.2, -0.16],
    [0.09, -0.2, -0.05],
  ] as const)
    kit.beam([x, -0.08, z], [x, -0.36, z + reach], 0.04, CREAM, 5, 0.8);
  kit.beam([0, 0.05, -0.26], [0, -0.16, -0.42], 0.05, RED, 5, 0.4);
};

/** The turning part of the big wheel: two rims, their spokes, and a pin for every cabin. */
export const buildWheel = once(() =>
  model((kit) => {
    const { radius, cabins } = WHEEL;
    for (const z of [-0.3, 0.3]) {
      kit.ring(radius, 0.055, CREAM, { at: [0, 0, z] }, 40);
      kit.ring(radius * 0.62, 0.035, TEAL, { at: [0, 0, z] }, 30);
      around(cabins, radius, (x, y, _, i) => kit.beam([0, 0, z], [x, y, z], 0.03, i % 2 ? RED : CREAM, 4));
    }
    around(cabins, radius, (x, y) => kit.beam([x, y, -0.34], [x, y, 0.34], 0.04, metalDark, 5));
    kit.tube(0.3, 0.3, 0.86, GOLD, { turn: [Math.PI / 2, 0, 0] }, 12);
    kit.tube(0.16, 0.16, 0.98, RED, { turn: [Math.PI / 2, 0, 0] }, 12);
  }),
);

/** The legs of the wheel, and the platform where people get on. */
export const wheelStand: Prop = (kit) => {
  const height = WHEEL.hub.y - 0.35;
  for (const z of [-0.62, 0.62]) {
    for (const x of [-1.5, 1.5]) kit.beam([x, -0.3, z * 1.5], [0, height, z * 0.8], 0.09, NIGHT, 6, 0.8);
    kit.beam([-0.75, height * 0.5, z * 1.15], [0.75, height * 0.5, z * 1.15], 0.05, NIGHT, 5);
  }
  kit.box(1.9, 0.24, 1.5, woodDark, { at: [0, 0.06, 0.85] });
  for (let i = 0; i < 6; i++) kit.box(0.29, 0.05, 1.5, i % 2 ? wood : woodLight, { at: [-0.78 + i * 0.31, 0.2, 0.85] });
};

/** A ship on a swing. Its pin is at the origin. */
export const PIRATE = { height: 2.7 };
export const buildPirateShip = once(() =>
  model((kit) => {
    const deck = -2;
    for (const [x, y, wide] of [
      [0, deck, 1.3],
      [0.85, deck + 0.16, 0.7],
      [-0.85, deck + 0.16, 0.7],
    ] as const)
      kit.box(wide, 0.36, 0.62, wood, { at: [x, y, 0], turn: [0, 0, x * 0.35], rough: 0.015 });
    for (const side of [-1, 1]) {
      kit.cone(0.32, 0.6, woodDark, { at: [side * 1.36, deck + 0.42, 0], turn: [0, Math.PI / 4, -side * 1.05] }, 4);
      kit.beam([side * 0.8, deck + 0.3, 0.27], [0, 0, 0.27], 0.035, metalDark, 4);
      kit.beam([side * 0.8, deck + 0.3, -0.27], [0, 0, -0.27], 0.035, metalDark, 4);
    }
    kit.box(2.2, 0.08, 0.68, GOLD, { at: [0, deck + 0.21, 0] });
    kit.beam([0, deck, 0], [0, deck + 1.25, 0], 0.045, woodDark, 5);
    kit.box(0.72, 0.5, 0.04, PALETTE.black, { at: [0.02, deck + 0.95, 0.05] });
    kit.ball(0.11, CREAM, { at: [0, deck + 0.99, 0.09], size: [1, 0.9, 0.5] }, 1);
    kit.box(0.34, 0.05, 0.03, CREAM, { at: [0, deck + 0.83, 0.09], turn: [0, 0, 0.4] });
    kit.box(0.34, 0.05, 0.03, CREAM, { at: [0, deck + 0.83, 0.09], turn: [0, 0, -0.4] });
    kit.tube(0.1, 0.1, 0.9, metal, { turn: [Math.PI / 2, 0, 0] }, 8);
  }),
);
export const pirateFrame: Prop = (kit) => {
  for (const z of [-0.52, 0.52]) {
    for (const x of [-1.05, 1.05]) kit.beam([x, 0, z], [0, PIRATE.height, z], 0.07, NIGHT, 5, 0.8);
    kit.ball(0.14, GOLD, { at: [0, PIRATE.height, z] });
  }
};

export const buildTeacup = once(() =>
  model((kit) => {
    kit.tube(0.46, 0.46, 0.05, CREAM, { at: [0, 0.03, 0] }, 14);
    kit.stripes(0.42, 0.24, 0.4, [TEAL, CREAM], { at: [0, 0.25, 0] }, 12);
    kit.tube(0.39, 0.22, 0.02, "#6b4a33", { at: [0, 0.34, 0] }, 12);
    kit.ring(0.42, 0.03, GOLD, { at: [0, 0.45, 0], turn: [Math.PI / 2, 0, 0] }, 14);
    kit.ring(0.13, 0.035, GOLD, { at: [0.45, 0.27, 0] }, 9);
  }),
);

/** The way off the island. The bow points away from the camera. */
export const buildFerry = once(() =>
  model((kit) => {
    const white = "#d8d2c6";
    kit.box(1.4, 0.55, 2.5, RED, { at: [0, 0.12, 0.2] });
    kit.cone(0.99, 1.1, RED, { at: [0, 0.12, -1.5], turn: [-Math.PI / 2, Math.PI / 4, 0], size: [1, 1, 0.39] }, 4);
    kit.box(1.5, 0.12, 2.6, white, { at: [0, 0.45, 0.2] });
    kit.box(1.04, 0.6, 1.6, white, { at: [0, 0.78, 0.35] });
    kit.box(1.16, 0.08, 1.76, NIGHT, { at: [0, 1.1, 0.35] });
    kit.box(0.76, 0.46, 0.6, white, { at: [0, 1.34, -0.1] });
    kit.box(0.86, 0.07, 0.72, RED, { at: [0, 1.6, -0.1] });
    kit.tube(0.17, 0.19, 0.75, RED, { at: [0, 1.5, 0.75], turn: [0.12, 0, 0] }, 10);
    kit.tube(0.18, 0.18, 0.18, PALETTE.black, { at: [0, 1.84, 0.79], turn: [0.12, 0, 0] }, 10);
    for (const side of [-1, 1]) {
      for (const z of [-0.15, 0.35, 0.85])
        kit.tube(0.11, 0.11, 0.04, glow, { at: [side * 0.53, 0.82, z], turn: [0, 0, Math.PI / 2] }, 9);
      kit.ring(0.15, 0.05, "#e07a2c", { at: [side * 0.74, 0.56, 1.1], turn: [0, Math.PI / 2, 0] }, 10);
    }
    for (const x of [-0.2, 0.2]) kit.box(0.24, 0.2, 0.04, glow, { at: [x, 1.38, 0.21] });
  }),
);

/** The tower of the helter-skelter, without its chute. */
export const helterSkelter: Prop = (kit) => {
  kit.stripes(0.62, 0.95, 3.1, [RED, CREAM], { at: [0, 1.5, 0] }, 12);
  kit.tube(0.8, 0.72, 0.12, woodDark, { at: [0, 3.05, 0] }, 12);
  around(8, 0.68, (x, z) => kit.beam([x, 3.1, z], [x, 3.6, z], 0.035, GOLD, 4));
  kit.stripes(0, 0.94, 0.85, [TEAL, CREAM], { at: [0, 4, 0] }, 12);
  kit.beam([0, 4.4, 0], [0, 4.95, 0], 0.03, woodDark, 4);
  kit.box(0.5, 0.26, 0.03, GOLD, { at: [0.26, 4.8, 0] });
};

/** Planks from one point to the next, with posts down to the ground and a rope on both sides. */
export function boardwalk(kit: Kit, points: readonly Triple[], { rails = true, foot = -1 } = {}) {
  const WIDE = 1.3;
  points.forEach(([x, y, z], i) => {
    kit.tube(WIDE / 2 + 0.06, WIDE / 2 + 0.06, 0.09, wood, { at: [x, y - 0.075, z] }, 12);
    if (i === 0) return;
    const [ax, ay, az] = points[i - 1]!;
    const flat = Math.hypot(x - ax, z - az);
    const [turn, slope] = [-Math.atan2(z - az, x - ax), Math.atan2(y - ay, flat)];
    const [dx, dz] = [(x - ax) / flat, (z - az) / flat];
    const spot = (t: number, across: number, lift: number): Triple => [
      ax + (x - ax) * t - dz * across,
      ay + (y - ay) * t + lift,
      az + (z - az) * t + dx * across,
    ];
    const count = Math.round(flat / 0.27);
    for (let plank = 0; plank < count; plank++) {
      kit.box(0.245, 0.09, WIDE, plank % 2 ? wood : woodLight, {
        at: spot((plank + 0.5) / count, 0, -0.07),
        turn: [0, turn, slope],
        rough: 0.02,
      });
    }
    for (const side of [-1, 1]) {
      kit.beam(spot(0, side * 0.5, -0.17), spot(1, side * 0.5, -0.17), 0.06, woodDark, 4);
      const [px, py, pz] = spot(0.5, side * (WIDE / 2 - 0.03), 0);
      kit.beam([px, foot, pz], [px, rails ? py + 0.42 : py - 0.05, pz], 0.065, woodDark, 5);
      if (!rails) continue;
      kit.beam(spot(0.06, side * (WIDE / 2 - 0.03), 0.34), [px, py + 0.38, pz], 0.022, PALETTE.rope, 4);
      kit.beam([px, py + 0.38, pz], spot(0.94, side * (WIDE / 2 - 0.03), 0.34), 0.022, PALETTE.rope, 4);
    }
  });
}

export const gateTowers: Prop = (kit) => {
  for (const z of [-0.68, 0.68]) {
    kit.box(0.34, 1.75, 0.34, NIGHT, { at: [0, 0.88, z] });
    kit.stripes(0, 0.34, 0.5, [RED, CREAM], { at: [0, 2, z] }, 8);
  }
  kit.box(0.2, 0.42, 1.3, NIGHT, { at: [0, 1.66, 0] });
  kit.box(0.22, 0.26, 1.06, GOLD, { at: [0, 1.66, 0] });
};
