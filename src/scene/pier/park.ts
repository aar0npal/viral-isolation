import { Matrix4, Quaternion, Vector3 } from "three";
import { getNode, MAPS, toWorld } from "../../board/board";
import type { Kit, Triple } from "../kit";
import { model } from "../kit";
import { buildLadder, buildRope, discs, houseTurn, put } from "../layout";
import { once } from "../once";
import type { Prop } from "../props";
import * as props from "../props";
import { ringed, strung } from "./Bulbs";
import { heightAt, onGround, PIER_LAMPS } from "./island";
import * as models from "./models";
import { boardwalk } from "./models";
import { CHUTE, LADDERS, onTrack, TOWER, TRACK_LENGTH, WHEEL, ZIP_LINE } from "./lines";
import { CREAM, GOLD, NIGHT, RED, TEAL } from "./vehicles";

/** Where everything at Luna Pier stands. */

type Spot = readonly [prop: Prop, x: number, y: number, turn?: number, size?: number];

export const LIGHTHOUSE = { x: 116, y: 60 };
export const CAROUSEL_AT = onGround(800, 780);
export const TENT_AT = onGround(980, 1130);
export const PIRATE_AT = onGround(500, 915);
export const TEACUPS_AT = onGround(1125, 698);
export const FERRY_AT = toWorld({ x: 1545, y: 1420, z: 0 });
const GATE_AT = toWorld({ x: 1507, y: 1524, z: 0.45 });

const SCENERY: readonly Spot[] = [
  // North beach
  [models.palm, 300, 300, 2, 1.1],
  [models.palm, 408, 214, 0.5, 1],
  [models.palm, 668, 212, 1, 1.2],
  [models.palm, 860, 206, 2.6, 0.95],
  [models.palm, 1052, 188, 0.2, 1.1],
  [models.palm, 1244, 190, 3.4, 1.15],
  [models.palm, 1432, 262, 1.2, 1],
  [models.umbrella(RED), 590, 200, 0.3],
  [models.umbrella(TEAL), 762, 240, -0.4],
  [models.umbrella(GOLD), 962, 190, 0.6],
  [models.umbrella(RED), 1150, 186, 0.1],
  [models.umbrella(TEAL), 1330, 226, -0.2, 0.9],
  [props.rock, 1420, 350, 0, 0.8],
  // Thunder Hill
  [props.pine, 600, 372, 0, 0.9],
  [props.pine, 562, 420, 1, 0.75],
  [props.rock, 450, 492, 0, 0.8],
  [props.rock, 622, 540, 1, 0.9],
  [props.pine, 505, 555, 2, 0.8],
  [props.greenBush, 700, 470, 0, 0.8],
  // Between the beach and the wheel
  [props.greenBush, 830, 340, 0, 1],
  [props.pine, 760, 440, 1, 1],
  [props.blueBush, 880, 470, 0, 0.9],
  [models.popcorn, 1046, 520, 0.3],
  [props.greenBush, 1060, 340, 1, 1.1],
  [props.pine, 1120, 320, 0, 1.05],
  [props.autumnBush, 1290, 420, 0, 0.9],
  [models.balloons, 1290, 560, -0.3],
  // West road
  [props.pine, 320, 560, 1, 1.1],
  [props.greenBush, 410, 620, 0, 1.1],
  [props.pine, 460, 640, 2, 1],
  [props.blueBush, 400, 740, 0, 0.9],
  [models.bench, 620, 712, 0.4],
  [props.pine, 190, 640, 0, 0.9],
  [props.greenBush, 200, 880, 0, 0.8],
  // The heart of the park
  [models.highStriker, 712, 560, 0.3],
  [models.bench, 1010, 690, -1.2],
  [models.popcorn, 1030, 880, -0.4],
  [models.balloons, 610, 860, 0.3],
  [models.bench, 740, 990, 0],
  [props.greenBush, 860, 1010, 0, 0.8],
  [props.blueBush, 1110, 930, 0, 0.9],
  // South
  [props.pine, 420, 1010, 0, 0.8],
  [props.greenBush, 350, 1180, 1, 0.9],
  [props.blueBush, 640, 1230, 0, 0.9],
  [props.greenBush, 700, 1210, 1, 0.8],
  [models.bench, 560, 1244, 0],
  [models.popcorn, 880, 1240, 0.3],
  [props.pine, 1130, 1190, 0, 0.85],
  [models.palm, 540, 1390, 1, 1],
  [models.palm, 770, 1310, 2.4, 1.1],
  [models.palm, 1180, 1330, 0.4, 1.15],
  [models.palm, 1440, 1240, 3, 1],
  [models.umbrella(RED), 1250, 1240, 0.4, 0.9],
  [models.umbrella(TEAL), 700, 1372, -0.3],
  [props.crate, 1392, 1240, 0.4, 0.7],
  [props.barrel, 1376, 1262, 0, 0.7],
  [props.barrel, 366, 1364, 0, 0.6],
  // Where the ghost train goes in, and where it comes out
  [models.ghostTrain, 200, 776, Math.PI / 4, 1],
  [models.ghostTrain, 1322, 1106, 0, 0.95],
];

/** Tall lamps with bulbs strung between them. */
const LAMPS: readonly (readonly [x: number, y: number])[][] = [
  [
    [716, 734],
    [752, 860],
    [850, 862],
    [884, 736],
    [800, 690],
    [716, 734],
  ],
  [
    [1010, 560],
    [1100, 654],
    [1230, 664],
  ],
  [
    [748, 1000],
    [744, 1100],
    [752, 1200],
  ],
  [
    [1040, 850],
    [1110, 910],
    [1122, 1010],
  ],
  [
    [326, 1296],
    [470, 1350],
    [600, 1348],
    [752, 1292],
  ],
];
/** Where the wires hang. */
const lampTop = ([x, y]: readonly [number, number]): Triple => onGround(x, y, 2.05);

/** What a ride is called, next to where people get in. */
const SIGN_SPOTS = [
  ["Coaster: get in", 452, 380],
  ["Coaster: way out", 356, 1356],
  ["Big wheel", 1112, 566],
  ["Swan boat", 300, 1040],
  ["Swan boat", 738, 1180],
] as const;
export const SIGNS = SIGN_SPOTS.map(([text, x, y]) => ({ text, at: onGround(x, y) }));
export const SIGN_HEIGHT = 1.25;

/** Where the empty train waits, in board pixels. */
const STATION = [334, 392] as const;

/** A striped roof over the train, and a platform to step on from. */
function station(kit: Kit) {
  const [x, y, z] = onGround(STATION[0], STATION[1]);
  kit.group({ at: [x, y, z] }, () => {
    kit.box(1.3, 0.16, 0.5, props.PALETTE.woodDark, { at: [0, 0.06, 0.5] });
    // At the back only, where nobody walks.
    for (const side of [-0.7, 0.7]) kit.beam([side, -0.1, -0.55], [side, 1.66, -0.3], 0.055, NIGHT, 5);
    kit.stripes(0, 1.1, 0.45, [RED, CREAM], { at: [0, 1.85, 0.05], size: [1, 1, 0.75] });
    kit.ball(0.1, GOLD, { at: [0, 2.14, 0.05] });
  });
}

/** Rails, ties and legs of the coaster. */
function track(kit: Kit) {
  const spot = new Vector3();
  const seat = new Quaternion();
  const frame = new Matrix4();
  const [one, scratch] = [new Vector3(1, 1, 1), new Vector3()];
  const local = (x: number, y: number): Triple => scratch.set(x, y, 0).applyMatrix4(frame).toArray();
  const count = Math.round(TRACK_LENGTH / 0.42);
  const rows = Array.from({ length: count + 1 }, (_, i) => {
    onTrack((i / count) * TRACK_LENGTH, spot, seat);
    frame.compose(spot, seat, one);
    return {
      left: local(-0.24, 0),
      right: local(0.24, 0),
      spine: local(0, -0.22),
      up: new Vector3(0, 1, 0).applyQuaternion(seat).y,
    };
  });
  rows.forEach(({ left, right, spine, up }, i) => {
    if (i === count) return;
    const next = rows[i + 1]!;
    kit.beam(left, next.left, 0.035, RED, 4);
    kit.beam(right, next.right, 0.035, RED, 4);
    kit.beam(spine, next.spine, 0.06, CREAM, 4);
    if (i % 2 === 0) {
      kit.beam(left, spine, 0.025, CREAM, 3);
      kit.beam(right, spine, 0.025, CREAM, 3);
    }
    // Legs stand wherever there is nobody to trip over them.
    const [x, y] = [spine[0] * 50 + 800, spine[2] * 50 + 800];
    if (i % 6 || up < 0.6 || MAPS.pier.nodes.some((node) => Math.hypot(node.x - x, node.y - y) < 48)) return;
    kit.beam([spine[0], heightAt(x, y) - 0.1, spine[2]], spine, 0.055, NIGHT, 5);
  });
}

function chute(kit: Kit) {
  const [spot, ahead] = [new Vector3(), new Vector3()];
  const PARTS = 46;
  const rows = Array.from({ length: PARTS + 1 }, (_, i) => {
    CHUTE.getPointAt(i / PARTS, spot);
    CHUTE.getTangentAt(i / PARTS, ahead)
      .setY(0)
      .normalize();
    const rail = (side: number, lift: number): Triple => [
      spot.x - ahead.z * side,
      spot.y + lift,
      spot.z + ahead.x * side,
    ];
    return { left: rail(-0.3, 0.1), right: rail(0.3, 0.1), middle: rail(0, -0.06), turn: Math.atan2(ahead.x, ahead.z) };
  });
  rows.forEach(({ left, right, middle, turn }, i) => {
    const next = rows[i + 1];
    if (!next) return;
    kit.beam(left, next.left, 0.05, GOLD, 4);
    kit.beam(right, next.right, 0.05, GOLD, 4);
    const drop = Math.atan2(
      middle[1] - next.middle[1],
      Math.hypot(next.middle[0] - middle[0], next.middle[2] - middle[2]),
    );
    kit.group({ at: middle, turn: [0, turn, 0] }, () =>
      kit.box(0.6, 0.05, 0.26, i % 2 ? TEAL : "#246d70", { at: [0, 0, 0.1], turn: [drop, 0, 0] }),
    );
  });
}

const walk = (ids: string) => ids.split(" ").map((id): Triple => toWorld(getNode(`P${id}`)));

export const buildDiscs = once(() => discs(MAPS.pier.nodes));

const HOMES = MAPS.pier.nodes.filter((node) => node.kind === "house");
export const buildStalls = once(() =>
  model((kit) => {
    for (const { id, house, ...at } of HOMES) put(kit, models.stall(house!), toWorld(at), houseTurn(id));
  }),
);

export const buildScenery = once(() =>
  model((kit) => {
    for (const [prop, x, y, turn, size] of SCENERY) put(kit, prop, onGround(x, y), turn, size);
    for (const at of PIER_LAMPS) put(kit, props.lantern, at, 0, 0.85);
    const posts = new Map(LAMPS.flat().map(([x, y]) => [`${x} ${y}`, onGround(x, y)]));
    for (const at of posts.values()) put(kit, models.lamp, at);
    put(kit, models.lighthouse, onGround(LIGHTHOUSE.x, LIGHTHOUSE.y));
    put(kit, models.bigTop, TENT_AT);
    put(kit, models.pirateFrame, PIRATE_AT);
    kit.tube(1.95, 2, 0.12, NIGHT, { at: [CAROUSEL_AT[0], CAROUSEL_AT[1] + 0.05, CAROUSEL_AT[2]] }, 24);
    kit.tube(1.32, 1.36, 0.1, NIGHT, { at: [TEACUPS_AT[0], TEACUPS_AT[1] + 0.04, TEACUPS_AT[2]] }, 20);
  }),
);

export const buildDecks = once(() =>
  model((kit) => {
    boardwalk(kit, walk("k1 k2 k3 k4 k5 s1 s2 s3"));
    boardwalk(kit, walk("k1 h8"), { rails: false });
    const [hx, hy, hz] = toWorld(getNode("Ph8"));
    kit.box(2, 0.14, 1.7, props.PALETTE.woodDark, { at: [hx, hy - 0.12, hz] });
    for (const x of [-0.85, 0.85])
      for (const z of [-0.7, 0.7])
        kit.beam([hx + x, -1, hz + z], [hx + x, hy - 0.1, hz + z], 0.09, props.PALETTE.woodDark, 5);
    boardwalk(kit, walk("x1 x2 x3 x4 x5 x6 x7 x8 x9 x10 x11 x12"));
    boardwalk(kit, walk("x12 exit"), { rails: false });
    put(kit, models.gateTowers, GATE_AT);
  }),
);

export const buildRides = once(() =>
  model((kit) => {
    track(kit);
    chute(kit);
    station(kit);
    for (const { at } of SIGNS) kit.beam(at, [at[0], at[1] + SIGN_HEIGHT - 0.2, at[2]], 0.045, NIGHT, 5);
    put(kit, models.helterSkelter, onGround(TOWER.x, TOWER.y));
    const { x, z } = WHEEL.hub;
    put(kit, models.wheelStand, [x, 0.3, z]);
    for (const ladder of LADDERS) buildLadder(kit, ladder);
    buildRope(kit, ZIP_LINE);
  }),
);

/** Every bulb that stands still. */
export const buildBulbs = once((): Triple[] => {
  const { radius, eaves } = models.TENT;
  const [tx, ty, tz] = TENT_AT;
  const wires = LAMPS.flatMap((line) => line.slice(1).flatMap((to, i) => strung(lampTop(line[i]!), lampTop(to), 9)));
  const pier = walk("x2 x3 x4 x5 x6 x7 x8 x9 x10 x11 x12");
  const rails = pier.slice(1).flatMap((to, i) => {
    const from = pier[i]!;
    return [-0.62, 0.62].flatMap((side) =>
      strung([from[0], from[1] + 0.45, from[2] + side], [to[0], to[1] + 0.45, to[2] + side], 5, 0.04),
    );
  });
  const ridge = Array.from({ length: 6 }, (_, i) => {
    const angle = (i / 6) * Math.PI * 2 + 0.3;
    return strung(
      [tx, ty + models.TENT.top - 0.1, tz],
      [tx + Math.cos(angle) * (radius + 0.3), ty + eaves + 0.05, tz + Math.sin(angle) * (radius + 0.3)],
      8,
      -0.06,
    );
  }).flat();
  const [sx, sy, sz] = onGround(TOWER.x, TOWER.y);
  const [gx, gy, gz] = GATE_AT;
  return [
    ...wires,
    ...rails,
    ...ridge,
    ...ringed([tx, ty + eaves + 0.02, tz], radius + 0.32, 34),
    ...ringed([sx, sy + 3.62, sz], 0.96, 14),
    ...strung([gx, gy + 1.95, gz - 0.6], [gx, gy + 1.95, gz + 0.6], 7, 0),
    ...HOMES.flatMap((node) => ringed([toWorld(node)[0], node.z + 0.8, toWorld(node)[2]], 0.98, 12)),
  ];
});

/** Distance from each decoration to its nearest node, in board pixels. */
export const parkClearance = () =>
  [
    ...SCENERY.map(([, x, y]) => [x, y] as const),
    ...SIGN_SPOTS.map(([, x, y]) => [x, y] as const),
    ...LAMPS.flat(),
  ].map(([x, y]) => ({
    x,
    y,
    away: Math.min(...MAPS.pier.nodes.map((node) => Math.hypot(node.x - x, node.y - y))),
  }));
