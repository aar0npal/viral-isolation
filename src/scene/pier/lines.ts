import { CatmullRomCurve3, MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import type { NodeId } from "../../board/board";
import { RIDE_SECONDS, toWorld } from "../../board/board";
import type { Hop } from "../hops";
import type { Ladder } from "../spans";
import { climb, hang, slide } from "../spans";
import { onGround } from "./island";

/** The lines every ride at Luna Pier follows, for the models and for whoever rides them. */

const at = (x: number, y: number, z: number) => new Vector3(...toWorld({ x, y, z }));
const UP = new Vector3(0, 1, 0);

type Ride = Pick<Hop, "path" | "seconds" | "strides" | "lean"> & Partial<Pick<Hop, "turn" | "vehicle">>;

/** The same way, from the other end. */
const backwards = ({ path, turn, ...ride }: Ride): Ride => ({
  ...ride,
  path: (out, from, to, t) => path(out, to, from, 1 - t),
  ...(turn && { turn: (out: Quaternion, t: number) => turn(out, 1 - t) }),
});

/** Leaves the node, follows `line`, and steps off at the other node. `ends` is the part of the time that takes. */
const aboard =
  (line: (out: Vector3, t: number) => void, ends: number): Hop["path"] =>
  (out, from, to, t) => {
    const riding = MathUtils.clamp((t - ends) / (1 - 2 * ends), 0, 1);
    line(out, riding);
    const [node, share] = t < 0.5 ? [from, t / ends] : [to, (1 - t) / ends];
    if (share >= 1) return;
    const step = out.y;
    out.lerpVectors(node, out, share);
    out.y = MathUtils.lerp(node.y, step, share) + Math.sin(share * Math.PI) * 0.35;
  };

/* The big wheel */

export const WHEEL = { hub: at(1168, 500, 4.65), radius: 3.35, cabins: 10 };
/** From the pin a cabin hangs on down to its floor. */
export const CABIN_DROP = 0.95;
/** The express cabin runs on a rail of its own, in front of the slow ones. */
const EXPRESS = 0.75;
const FROM = -Math.PI / 2;
/** The long way round, over the top. */
const ROUND = -MathUtils.degToRad(296);

const wheel: Ride = {
  seconds: RIDE_SECONDS.wheel,
  strides: 0,
  lean: 0,
  vehicle: "cabin",
  path: aboard((out, t) => {
    const angle = FROM + ROUND * MathUtils.smoothstep(t, 0, 1);
    out.copy(WHEEL.hub);
    out.x += Math.cos(angle) * WHEEL.radius;
    out.y += Math.sin(angle) * WHEEL.radius - CABIN_DROP;
    out.z += EXPRESS;
  }, 0.12),
  turn: (out) => out.identity(),
};

/* The coaster */

/** Board pixels, height, and which way is up when that is not the sky. */
type Stop = readonly [x: number, y: number, z: number, up?: readonly [number, number, number]];

const LOOP = { y: 800, z: 0.75, radius: 1.45 };
const loop = Array.from({ length: 9 }, (_, i): Stop => {
  const angle = (i / 8) * Math.PI * 2;
  return [
    78 + (i / 8) * 42,
    LOOP.y + Math.sin(angle) * LOOP.radius * 50,
    LOOP.z + LOOP.radius * (1 - Math.cos(angle)),
    [0, Math.cos(angle), -Math.sin(angle)],
  ];
});

const UPPER: Stop = [352, 392, 2.5];
const LOWER: Stop = [336, 1412, 0.75];
const TRACK: readonly Stop[] = [
  UPPER,
  [290, 396, 2.6],
  [215, 392, 3.5],
  [140, 398, 4.7],
  [92, 450, 4.8],
  [76, 530, 3.3],
  [74, 620, 1.4],
  [75, 705, 0.75],
  ...loop,
  [122, 890, 0.95],
  [112, 960, 2.2],
  [112, 1030, 2.3],
  [122, 1100, 1.1],
  [130, 1170, 0.9],
  [122, 1240, 1.7],
  [126, 1320, 1.4],
  [168, 1390, 0.9],
  [250, 1414, 0.75],
  LOWER,
  [378, 1430, 0.8],
  [372, 1466, 0.85],
  [300, 1484, 0.9],
  [180, 1486, 0.9],
  [80, 1460, 0.95],
  [34, 1380, 1],
  [26, 1200, 1.2],
  [24, 1000, 1.45],
  [24, 800, 1.7],
  [26, 600, 2],
  [34, 440, 2.4],
  [80, 336, 2.8],
  [190, 314, 3],
  [300, 318, 2.8],
  [376, 328, 2.55],
  [396, 360, 2.5],
];

const line = new CatmullRomCurve3(
  TRACK.map(([x, y, z]) => at(x, y, z)),
  true,
  "catmullrom",
  0.5,
);
line.arcLengthDivisions = 1200;
const skies = new CatmullRomCurve3(
  TRACK.map(([, , , up]) => new Vector3(...(up ?? UP.toArray()))),
  true,
);
export const TRACK_LENGTH = line.getLength();

const [ahead, sky, side] = [new Vector3(), new Vector3(), new Vector3()];
const basis = new Matrix4();

/** The place on the track `way` units from its start, and how a car stands there. */
export function onTrack(way: number, spot: Vector3, turn: Quaternion) {
  const u = MathUtils.euclideanModulo(way / TRACK_LENGTH, 1);
  line.getPointAt(u, spot);
  line.getTangentAt(u, ahead);
  skies.getPoint(line.getUtoTmapping(u, 0), sky);
  side.crossVectors(sky, ahead).normalize();
  sky.crossVectors(ahead, side);
  turn.setFromRotationMatrix(basis.makeBasis(side, sky, ahead));
}

const TICKS = 600;
const TALLEST = Math.max(...TRACK.map(([, , z]) => z));
/** Seconds since the start at each of many places: the track falls fast and climbs at the speed of its chain. */
const clock = (() => {
  const times = [0];
  const spot = new Vector3();
  let speed = 2;
  for (let i = 1; i <= TICKS; i++) {
    line.getPointAt(i / TICKS, spot);
    const wanted = Math.max(2.6, Math.sqrt(2 * 9.8 * Math.max(0, TALLEST + 0.2 - spot.y)) * 1.15);
    const pulled = i / TICKS > 0.62;
    speed += ((pulled ? 3.6 : wanted) - speed) * 0.09;
    times.push(times[i - 1]! + TRACK_LENGTH / TICKS / speed);
  }
  return times;
})();
export const LAP = clock.at(-1)!;

/** How far along the track a train is, some seconds after it left the upper station. */
export function wayAt(seconds: number) {
  const now = MathUtils.euclideanModulo(seconds, LAP);
  let [low, high] = [0, TICKS];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (clock[middle]! <= now) low = middle;
    else high = middle;
  }
  const share = (now - clock[low]!) / (clock[high]! - clock[low]!);
  return ((low + share) / TICKS) * TRACK_LENGTH;
}

/** Seconds a train waits at the upper station, so people see that they may get in. */
const BOARDING = 5;
const BRAKING = 2;

/** How far along the track the empty train is. It rolls out, comes round, brakes and waits. */
export function trainAt(seconds: number) {
  const now = seconds % (LAP + BRAKING + BOARDING);
  const half = BRAKING / 2;
  if (now < BRAKING) return wayAt((now / BRAKING) ** 2 * half);
  if (now < LAP) return wayAt(now - half);
  const slowing = Math.min(1, (now - LAP) / BRAKING);
  return wayAt(LAP - (1 - slowing) ** 2 * half);
}

const ARRIVAL = (() => {
  const goal = at(LOWER[0], LOWER[1], LOWER[2]);
  const spot = new Vector3();
  let best = { away: Infinity, tick: 0 };
  for (let tick = 0; tick <= TICKS; tick++) {
    const away = line.getPointAt(tick / TICKS, spot).distanceTo(goal);
    if (away < best.away) best = { away, tick };
  }
  return clock[best.tick]!;
})();

/** The floor of a car lies this far above the rails. */
export const CAR_FLOOR = 0.2;
const seat = new Quaternion();
const floor = new Vector3();

const coaster: Ride = {
  seconds: RIDE_SECONDS.coaster,
  strides: 0,
  lean: 0,
  vehicle: "car",
  path: aboard((out, t) => {
    onTrack(wayAt(t * ARRIVAL), out, seat);
    out.add(floor.set(0, CAR_FLOOR, 0).applyQuaternion(seat));
  }, 0.07),
  turn: (out, t) => onTrack(wayAt(MathUtils.clamp((t - 0.07) / 0.86, 0, 1) * ARRIVAL), side, out),
};

/* The helter-skelter */

export const TOWER = { x: 1285, y: 940, radius: 1.12, top: 2.55, foot: 0.62 };
const HELIX_FROM = MathUtils.degToRad(-24);
const HELIX_TURNS = MathUtils.degToRad(77 + 360 + 24);
/** Around the tower, then straight out to the path. */
export const CHUTE = new CatmullRomCurve3([
  ...Array.from({ length: 21 }, (_, i) => {
    const angle = HELIX_FROM + (i / 20) * HELIX_TURNS;
    const spot = at(TOWER.x, TOWER.y, TOWER.top + (TOWER.foot - TOWER.top) * (i / 20));
    spot.x += Math.cos(angle) * TOWER.radius;
    spot.z += Math.sin(angle) * TOWER.radius;
    return spot;
  }),
  at(1240, 988, 0.5),
  at(1212, 980, 0.44),
]);

const chute: Ride = {
  seconds: RIDE_SECONDS.slide,
  strides: 0,
  lean: 0.9,
  path: aboard((out, t) => CHUTE.getPointAt(t ** 1.3, out), 0.12),
  turn: (out, t) => {
    CHUTE.getTangentAt(MathUtils.clamp((t - 0.12) / 0.76, 0, 1) ** 1.3, ahead);
    out.setFromAxisAngle(UP, Math.atan2(ahead.x, ahead.z));
  },
};

/* Ladders, a rope and boats, as in the village */

export const LADDERS: readonly Ladder[] = [
  { foot: at(292, 453, 0.32), head: at(352, 438, 2.5) },
  { foot: at(1384, 408, 0.15), head: at(1391, 462, 2.5) },
];
const [hillLadder, skyLadder] = LADDERS as [Ladder, Ladder];
export const ZIP_LINE = hang("Pa3", "Pb4", onGround);

const RUNGS = { seconds: 0.95, strides: 4, lean: 0.12 };

function float(out: Vector3, from: Vector3, to: Vector3, t: number) {
  out.lerpVectors(from, to, MathUtils.smoothstep(t, 0, 1));
  out.y += Math.sin(t * Math.PI * 6) * 0.03 - Math.min(1, Math.min(t, 1 - t) * 6) * 0.16;
}

const RIDES = new Map<string, Ride>([
  ["Pe2-Pk1", wheel],
  ["Pt3-Pl4", coaster],
  ["Pk5-Pe8", chute],
  ["Pw2-Pt3", { ...RUNGS, path: climb(hillLadder) }],
  ["Pb12-Pk1", { ...RUNGS, path: climb(skyLadder) }],
  ["Pa3-Pb4", { seconds: 1.8, strides: 0.5, lean: 0.4, path: slide(ZIP_LINE, false) }],
  ["Pd1-Pd2", { seconds: 2, strides: 0, lean: 0, vehicle: "swan", path: float }],
]);

/** The ride between two nodes, if there is one that way. */
export function rideBetween(from: NodeId, to: NodeId): Ride | undefined {
  const back = RIDES.get(`${to}-${from}`);
  return RIDES.get(`${from}-${to}`) ?? (back && backwards(back));
}
