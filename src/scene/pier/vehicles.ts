import type { Prop } from "../props";
import { PALETTE } from "../props";
import { CABIN_DROP, CAR_FLOOR } from "./lines";

/** What people sit in. All of it faces +z and has its floor at 0. */

export const RED = "#b8352d";
export const CREAM = "#e4d3ac";
export const TEAL = "#2b8286";
export const GOLD = "#d9a63a";
export const NIGHT = "#2b2638";

/** A gondola of the big wheel, hung from a pin above the floor. */
export const wheelCabin =
  (main: string): Prop =>
  (kit) => {
    kit.tube(0.38, 0.27, 0.34, main, { at: [0, 0.12, 0] }, 10);
    kit.tube(0.42, 0.42, 0.06, CREAM, { at: [0, 0.3, 0] }, 10);
    for (const x of [-0.34, 0.34]) kit.beam([x, 0.3, 0], [x * 0.75, CABIN_DROP + 0.62, 0], 0.028, PALETTE.metalDark, 4);
    kit.stripes(0, 0.5, 0.26, [main, CREAM], { at: [0, CABIN_DROP + 0.72, 0] }, 10);
    kit.ball(0.06, GOLD, { at: [0, CABIN_DROP + 0.88, 0] }, 0);
  };

export const car: Prop = (kit) => {
  kit.box(0.62, 0.14, 0.72, NIGHT, { at: [0, 0.03 - CAR_FLOOR / 2, 0] });
  for (const x of [-0.31, 0.31]) kit.box(0.07, 0.3, 0.72, RED, { at: [x, 0.17, 0] });
  kit.box(0.62, 0.52, 0.08, RED, { at: [0, 0.26, -0.33], turn: [-0.15, 0, 0] });
  kit.box(0.62, 0.3, 0.08, GOLD, { at: [0, 0.16, 0.36], turn: [0.3, 0, 0] });
  for (const x of [-0.18, 0.18]) kit.ball(0.065, PALETTE.glow, { at: [x, 0.2, 0.43] }, 0);
  for (const [x, z] of [
    [-0.33, -0.22],
    [0.33, -0.22],
    [-0.33, 0.22],
    [0.33, 0.22],
  ] as const)
    kit.tube(0.08, 0.08, 0.06, PALETTE.metalDark, { at: [x, -0.12, z], turn: [0, 0, Math.PI / 2] }, 8);
};

export const swan: Prop = (kit) => {
  const [white, shade] = ["#ece8e0", "#c9c5cf"];
  kit.ball(0.5, white, { at: [0, 0.1, 0], size: [0.95, 0.55, 1.35] });
  kit.box(0.5, 0.06, 0.6, RED, { at: [0, 0.33, -0.1] });
  for (const side of [-1, 1]) {
    kit.ball(0.34, white, { at: [side * 0.42, 0.32, -0.12], size: [0.3, 0.75, 1.35], turn: [-0.2, 0, 0] });
    kit.ball(0.2, shade, { at: [side * 0.45, 0.42, -0.5], size: [0.3, 0.6, 1.1], turn: [-0.5, 0, 0] });
  }
  kit.beam([0, 0.2, 0.5], [0, 0.62, 0.78], 0.13, white, 7, 0.75);
  kit.beam([0, 0.58, 0.78], [0, 1.08, 0.62], 0.1, white, 7, 0.85);
  kit.ball(0.15, white, { at: [0, 1.14, 0.68], size: [0.85, 0.85, 1.15] });
  kit.cone(0.065, 0.2, "#e07a2c", { at: [0, 1.1, 0.9], turn: [Math.PI / 2 + 0.2, 0, 0] }, 5);
  for (const x of [-0.09, 0.09]) kit.ball(0.028, PALETTE.black, { at: [x, 1.17, 0.78] }, 0);
};
