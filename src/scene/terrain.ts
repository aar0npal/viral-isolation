import { EDGES, toWorld } from "../board/board";
import { DECKS } from "./footing";
import { once } from "./once";
import type { Hill, Point } from "./shape";
import {
  boxAround,
  buildLand,
  buildWall,
  clamp01,
  distanceToSegment,
  hills,
  holds,
  levelled,
  segments,
  smooth,
} from "./shape";

const PLATEAU_HEIGHT = 2.2;

/** Cliff tops traced from the painted board, in board pixels. `band` is how wide the painted cliff face is. */
const PLATEAUS: Hill[] = [
  {
    height: PLATEAU_HEIGHT,
    band: 130,
    top: [
      [-80, -80],
      [330, -80],
      [290, 60],
      [250, 150],
      [190, 210],
      [70, 235],
      [-80, 250],
    ],
  },
  {
    height: PLATEAU_HEIGHT,
    band: 85,
    top: [
      [625, 190],
      [690, 80],
      [770, -80],
      [1680, -80],
      [1680, 290],
      [1545, 295],
      [1470, 285],
      [1420, 205],
      [1335, 165],
      [1265, 112],
      [1180, 105],
      [1105, 165],
      [1075, 285],
      [1000, 400],
      [925, 450],
      [790, 465],
      [700, 435],
      [630, 370],
      [605, 280],
    ],
  },
  {
    height: PLATEAU_HEIGHT,
    band: 85,
    top: [
      [798, 1035],
      [850, 985],
      [935, 1010],
      [1100, 1020],
      [1230, 1070],
      [1330, 1055],
      [1420, 1065],
      [1680, 1090],
      [1680, 1300],
      [1500, 1260],
      [1400, 1205],
      [1010, 1200],
      [905, 1150],
      [825, 1110],
    ],
  },
];

export const RIVER: Point[] = [
  [-60, 745],
  [40, 800],
  [130, 880],
  [205, 1080],
  [285, 1270],
  [420, 1440],
  [560, 1610],
  [600, 1700],
];
const RIVER_HALF_WIDTH = 62;
export const WATER_LEVEL = -0.16;

const PIT = { x: 530, y: 830, rx: 82, ry: 145, depth: 1.8 };

const cliffs = hills(PLATEAUS);
const REACHES = segments(RIVER).map(({ a, b }) => ({
  a,
  b,
  box: boxAround([a, b], RIVER_HALF_WIDTH * 1.15),
}));
/** The wall walk starts on the cliff, at w1. */
const level = levelled(EDGES, (id) => DECKS.has(id) || /^w[2-9]$/.test(id));

/** Ground height at a board pixel. */
export function heightAt(x: number, y: number): number {
  let height = cliffs(x, y, 0);

  let river = Infinity;
  for (const reach of REACHES) if (holds(reach.box, x, y)) river = Math.min(river, distanceToSegment(x, y, reach));
  height -= 0.55 * (1 - smooth(clamp01((river - RIVER_HALF_WIDTH * 0.55) / (RIVER_HALF_WIDTH * 0.6))));

  const pit = Math.hypot((x - PIT.x) / PIT.rx, (y - PIT.y) / PIT.ry);
  height -= PIT.depth * (1 - smooth(clamp01((pit - 0.75) / 0.3)));

  return level(x, y, height);
}

/** Scene position on the ground at a board pixel. */
export const onGround = (x: number, y: number, lift = 0): [number, number, number] =>
  toWorld({ x, y, z: heightAt(x, y) + lift });

/** The painted board, with real cliffs, a river bed and a pit. */
export const buildTerrain = once(() => buildLand(heightAt));

export const FLOOR = -2.1;

export const buildSkirt = once(() => buildWall(FLOOR, heightAt));
