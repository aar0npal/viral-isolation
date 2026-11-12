import type { BoardEdge } from "../board/board";
import { getNode, NODES, SHORTCUTS, toWorld } from "../board/board";
import type { Kit } from "./kit";
import { model } from "./kit";
import type { Prop } from "./props";
import * as props from "./props";
import { onGround, RIVER } from "./terrain";
import { once } from "./once";

type Spot = [prop: Prop, x: number, y: number, turn?: number, size?: number];

/** Everything decorative, placed where the painted board shows it. */
const SCENERY: Spot[] = [
  // North-west crag
  [props.deadTree, 35, 35, 0.4, 1.1],
  [props.deadTree, 275, 35, 2.1, 0.95],
  [props.deadTree, 28, 235, 4, 0.9],
  [props.rubble, 235, 95, 0, 0.5],
  // Forest plateau
  [props.pine, 845, 235, 0, 1.05],
  [props.pine, 790, 215, 1, 0.8],
  [props.pine, 880, 290, 2, 0.75],
  [props.greenBush, 820, 280, 0, 1.2],
  [props.blueBush, 740, 195, 1, 0.9],
  [props.pine, 955, 25, 2, 1.1],
  [props.blueBush, 910, 20, 0.5, 1],
  [props.blueBush, 600, 300, 1, 0.9],
  [props.autumnBush, 1060, 130, 0, 0.9],
  [props.autumnBush, 1110, 120, 2, 0.75],
  [props.autumnBush, 755, 370, 0, 0.75],
  [props.well, 717, 300, 0.4, 0.7],
  [props.pine, 1455, 40, 1, 1.15],
  [props.pine, 1530, 85, 2, 1.25],
  [props.greenBush, 1420, 20, 0, 1],
  [props.autumnBush, 1530, 180, 1, 0.8],
  [props.grave, 1300, 135, 0.2, 0.9],
  [props.grave, 1350, 160, -0.3, 0.8],
  [props.rubble, 835, 35, 0, 0.8],
  [props.rock, 940, 395, 0, 0.6],
  // North yard
  [props.spool, 437, 510, 0.3, 0.95],
  [props.cart, 350, 572, 0.6, 0.95],
  [props.crate, 48, 505, 0.2, 0.9],
  [props.crate, 142, 535, 0.8, 0.75],
  [props.crate, 228, 675, 0.5, 0.95],
  [props.crate, 257, 640, 1.1, 0.7],
  [props.rubble, 490, 400, 0, 0.9],
  [props.signpost, 460, 440, 0.2, 1],
  // Town
  [props.radioTower, 668, 790, 0.3, 0.85],
  [props.planks, 582, 755, 0.4, 0.8],
  [props.planks, 805, 765, 1.8, 0.7],
  [props.planks, 868, 668, 0.2, 0.9],
  [props.planks, 425, 780, 1, 0.65],
  [props.planks, 408, 948, 0.2, 0.7],
  [props.rubble, 715, 712, 0, 0.8],
  [props.crate, 757, 797, 0.2, 0.8],
  [props.crate, 942, 745, 0.4, 0.7],
  [props.brickPile, 1065, 815, 0, 1],
  [props.barrel, 404, 988, 0, 0.8],
  [props.crate, 445, 985, 0.7, 0.6],
  [props.barrel, 585, 710, 0, 0.7],
  [props.grave, 905, 880, 0.2, 0.9],
  [props.grave, 950, 885, -0.2, 0.85],
  [props.well, 516, 1112, 0.3, 0.9],
  // East yard
  [props.pool, 1465, 838, 0, 1.05],
  [props.brickPile, 1240, 840, 1, 1.1],
  [props.barrel, 1535, 880, 0, 0.8],
  [props.barrel, 1560, 850, 1, 0.9],
  [props.crate, 1382, 890, 0.6, 0.6],
  [props.crate, 1515, 962, 0.2, 0.6],
  // Southern plateau
  [props.greenBush, 920, 1035, 0, 0.85],
  [props.planter, 1088, 1092, 0, 0.95],
  [props.planter, 1250, 1108, 0, 0.95],
  [props.planks, 930, 1172, 0.3, 0.7],
  [props.autumnBush, 990, 1165, 0, 0.7],
  [props.planks, 1290, 1058, 1, 0.7],
  [props.greenBush, 1350, 1205, 1, 0.95],
  [props.blueBush, 1405, 1218, 0, 0.7],
  [props.deadTree, 1565, 1150, 1.2, 0.75],
  [props.pine, 1580, 1240, 0, 1],
  [props.autumnBush, 1575, 1310, 0.4, 0.9],
  // South
  [props.rubble, 470, 1235, 0, 1.25],
  [props.rubble, 520, 1285, 1, 0.5],
  [props.rock, 715, 1300, 0, 0.7],
  [props.campfire, 955, 1280, 0, 1.1],
  [props.crate, 703, 1145, 0.3, 0.55],
  [props.crate, 730, 1178, 0.9, 0.7],
  [props.rock, 617, 1395, 0.6, 1.5],
  [props.rock, 680, 1412, 0, 0.5],
  [props.planks, 808, 1355, 0.6, 0.7],
  [props.planks, 870, 1380, 2, 0.6],
  [props.crate, 1194, 1350, 0.1, 0.75],
  [props.barrel, 1235, 1345, 0, 0.8],
  [props.barrel, 1262, 1352, 0, 0.85],
  [props.barrel, 1285, 1338, 0, 0.75],
  [props.crate, 1250, 1440, 0.1, 0.7],
  [props.rubble, 1140, 1452, 0, 1.1],
  [props.greenBush, 1440, 1370, 0.5, 0.95],
  [props.autumnBush, 1425, 1335, 0, 0.6],
  [props.pine, 1405, 1445, 0, 0.95],
  [props.blueBush, 1555, 1535, 0, 0.6],
  [props.rock, 670, 1545, 0.3, 0.5],
  // South-west
  [props.cart, 30, 1340, 1.3, 0.8],
  [props.brickPile, 290, 1572, 0, 0.8],
  [props.rock, 415, 1395, 0, 0.35],
  [props.deadTree, 215, 1240, 3, 0.7],
];

/** A clearing in the south where somebody keeps a fire going. */
export const CAMPFIRE = onGround(955, 1280);

/** What the wind can move, and how easily. */
const SWAY = new Map<Prop, number>([
  [props.pine, 0.07],
  [props.deadTree, 0.045],
  [props.greenBush, 0.14],
  [props.blueBush, 0.14],
  [props.autumnBush, 0.16],
  [props.planter, 0.2],
  [props.reeds, 0.3],
]);

/** Both banks of the river, wherever nobody has to walk. */
const REEDS: Spot[] = RIVER.slice(1)
  .flatMap(([bx, by], i) => {
    const [ax, ay] = RIVER[i]!;
    const length = Math.hypot(bx - ax, by - ay);
    return Array.from({ length: Math.round(length / 34) }, (_, step): Spot => {
      const t = (step + 0.5) / Math.round(length / 34);
      // Uneven steps from the middle, on one bank and then the other.
      const away = (step % 2 ? 1 : -1) * (56 + ((step * 7) % 5) * 5);
      const x = ax + (bx - ax) * t - ((by - ay) / length) * away;
      const y = ay + (by - ay) * t + ((bx - ax) / length) * away;
      return [props.reeds, x, y, step, 0.8 + ((step * 3) % 4) * 0.12];
    });
  })
  .filter(([, x, y]) => x > 10 && y < 1590 && NODES.every((node) => Math.hypot(node.x - x, node.y - y) > 42));

/** Tunnels, boats and the pump house of the gondola. */
const HATCHES: Spot[] = [
  [props.hatch, 1309, 325, 0, 1],
  [props.hatch, 178, 1507, 0.5, 1],
];

const put = (kit: Kit, prop: Prop, at: [number, number, number], turn = 0, size = 1) =>
  kit.group({ at, turn: [0, turn, 0], size }, () => kit.sway(SWAY.get(prop) ?? 0, () => prop(kit)));

/** Houses face the path they belong to. */
export function houseTurn(id: string) {
  const home = getNode(id);
  const door = NODES.filter((node) => node.kind !== "house").reduce((best, node) =>
    Math.hypot(node.x - home.x, node.y - home.y) < Math.hypot(best.x - home.x, best.y - home.y) ? node : best,
  );
  const angle = Math.atan2(door.x - home.x, door.y - home.y);
  // Square to the board, so front doors stay visible from the camera.
  return Math.round(angle / (Math.PI / 2)) * (Math.PI / 2);
}

const NODE_COLORS = {
  regular: "#d3c3bc",
  event: "#7a3fd6",
  "survivor-spawn": "#3b82d6",
  "viral-spawn": "#37a34a",
  exit: "#d8cf3a",
} as const;

/** A shape per kind of node, for anyone who cannot tell the colours apart. */
function inlay(kit: Kit, kind: keyof typeof NODE_COLORS, at: readonly [number, number, number]) {
  if (kind === "event") {
    kit.tube(0.36, 0.36, 0.01, "#b58cf5", { at }, 4);
    kit.tube(0.24, 0.24, 0.014, NODE_COLORS.event, { at }, 4);
  }
  if (kind === "survivor-spawn") {
    kit.box(0.6, 0.012, 0.13, "#a9cdf5", { at });
    kit.box(0.13, 0.012, 0.6, "#a9cdf5", { at });
  }
  if (kind === "viral-spawn") kit.tube(0.38, 0.38, 0.01, "#a4e0ab", { at }, 3);
}

/** Wooden discs on every node, slightly proud of the ground. */
export const buildDiscs = once(() =>
  model((kit) => {
    for (const node of NODES) {
      if (node.kind === "house") continue;
      const [x, y, z] = toWorld(node);
      kit.tube(0.52, 0.56, 0.1, NODE_COLORS[node.kind], { at: [x, y + 0.03, z] }, 20);
      inlay(kit, node.kind, [x, y + 0.085, z]);
      kit.tube(0.59, 0.6, 0.08, "#050407", { at: [x, y + 0.01, z] }, 20);
    }
  }),
);

export const buildHouses = once(() =>
  model((kit) => {
    for (const node of NODES.filter((n) => n.kind === "house")) {
      put(kit, props.house, toWorld(node), houseTurn(node.id) === Math.PI ? 0 : houseTurn(node.id));
    }
  }),
);

/** Shutters over the windows of one house, added once nobody expects anything inside. */
export const buildShutters = (id: string) =>
  model((kit) => {
    const turn = houseTurn(id);
    kit.group({ at: toWorld(getNode(id)), turn: [0, turn === Math.PI ? 0 : turn, 0] }, () => {
      for (const x of [-0.38, 0.38]) {
        kit.box(0.2, 0.2, 0.02, "#14121a", { at: [x, 0.5, 0.56] });
        kit.box(0.26, 0.045, 0.02, props.PALETTE.wood, { at: [x, 0.54, 0.575], turn: [0, 0, 0.35] });
        kit.box(0.26, 0.045, 0.02, props.PALETTE.wood, { at: [x, 0.45, 0.575], turn: [0, 0, -0.2] });
      }
    });
  });

export const buildScenery = once(() =>
  model((kit) => {
    for (const [prop, x, y, turn, size] of [...SCENERY, ...HATCHES, ...REEDS])
      put(kit, prop, onGround(x, y), turn, size);
    for (const node of NODES.filter((n) => n.kind === "house")) {
      put(kit, props.lantern, onGround(node.x - 48, node.y + 30), 0, 0.85);
    }
  }),
);

/** Runs a row of stones between two board points. */
function stoneRow(kit: Kit, from: [number, number], to: [number, number], height: number, width: number, base = 0) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const count = Math.max(1, Math.round(length / 26));
  const turn = -Math.atan2(to[1] - from[1], to[0] - from[0]);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const [x, , z] = toWorld({ x: from[0] + (to[0] - from[0]) * t, y: from[1] + (to[1] - from[1]) * t, z: 0 });
    const lift = ((i * 7) % 5) * 0.012;
    kit.box((length / count) * 0.021, height + lift, width, i % 3 ? props.PALETTE.stone : props.PALETTE.stoneLight, {
      at: [x, base + height / 2, z],
      turn: [0, turn, 0],
      rough: 0.02,
    });
  }
}

const TOWN_WALL: [number, number][][] = [
  [
    [283, 850],
    [288, 770],
    [312, 705],
    [358, 655],
    [430, 622],
    [520, 613],
    [738, 625],
  ],
  [
    [812, 628],
    [1130, 630],
  ],
];

/** The raised walkway survivors take to the exit, with the locked gate, plus the old town wall. */
export const buildWalls = once(() =>
  model((kit) => {
    for (const line of TOWN_WALL) {
      for (let i = 1; i < line.length; i++) stoneRow(kit, line[i - 1]!, line[i]!, 0.75, 0.36);
    }
    const top = 1.44;
    // Walkway decks with arches where the lower paths run underneath
    const north = toWorld({ x: 1383, y: 543, z: 0 });
    const west = toWorld({ x: 1168, y: 790, z: 0 });
    kit.box(9.35, 0.22, 1.25, props.PALETTE.stoneDark, { at: [north[0], top - 0.11, north[2]] });
    kit.box(1.25, 0.22, 11.1, props.PALETTE.stoneDark, { at: [west[0], top - 0.11, west[2]] });
    for (const x of [1140, 1205, 1240, 1345, 1400, 1450, 1500, 1550, 1590]) {
      const [wx, , wz] = toWorld({ x, y: 543, z: 0 });
      kit.box(0.7, top - 0.2, 1.15, props.PALETTE.stoneDark, { at: [wx, (top - 0.2) / 2, wz], rough: 0.03 });
    }
    for (const y of [600, 650, 700, 750, 800, 850, 975, 1020]) {
      const [wx, , wz] = toWorld({ x: 1168, y, z: 0 });
      kit.box(1.15, top - 0.2, 0.75, props.PALETTE.stoneDark, { at: [wx, (top - 0.2) / 2, wz], rough: 0.03 });
    }
    stoneRow(kit, [1140, 514], [1598, 514], 0.2, 0.16, top);
    stoneRow(kit, [1198, 572], [1598, 572], 0.2, 0.16, top);
    stoneRow(kit, [1138, 514], [1138, 625], 0.2, 0.16, top);
    stoneRow(kit, [1138, 665], [1138, 1065], 0.2, 0.16, top);
    stoneRow(kit, [1198, 572], [1198, 1065], 0.2, 0.16, top);
    // Gate towers
    for (const y of [512, 574]) {
      const [gx, , gz] = toWorld({ x: 1498, y, z: 0 });
      kit.box(0.42, 1.7, 0.42, props.PALETTE.stoneLight, { at: [gx, top + 0.85, gz], rough: 0.03 });
      kit.cone(0.38, 0.4, props.PALETTE.brickDark, { at: [gx, top + 1.9, gz], turn: [0, Math.PI / 4, 0] }, 4);
    }
    const [bx, , bz] = toWorld({ x: 1498, y: 543, z: 0 });
    kit.box(0.24, 0.2, 1.2, props.PALETTE.stoneLight, { at: [bx, top + 1.62, bz], rough: 0.02 });
  }),
);

export const buildGate = once(() =>
  model((kit) => {
    for (let i = -3; i <= 3; i++) kit.box(0.07, 1.3, 0.07, props.PALETTE.metalDark, { at: [0, 0.65, i * 0.14] });
    for (const y of [0.25, 1.05]) kit.box(0.09, 0.09, 0.95, props.PALETTE.metal, { at: [0, y, 0] });
    kit.box(0.14, 0.22, 0.2, props.PALETTE.blood, { at: [0, 0.65, 0] });
  }),
);

export const GATE_AT = toWorld({ x: 1498, y: 543, z: 1.44 });

/** Bridge over the river and the wooden stairs by the north-east cliff. */
export const buildDecks = once(() =>
  model((kit) => {
    const deck = (from: string, to: string, count: number, reach = 0) => {
      const [a, b] = [toWorld(getNode(from)), toWorld(getNode(to))];
      const angle = -Math.atan2(b[2] - a[2], b[0] - a[0]);
      const slope = Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]));
      for (let i = -reach; i < count + reach; i++) {
        const t = (i + 0.5) / count;
        kit.box(0.27, 0.1, 1.3, i % 2 ? props.PALETTE.wood : props.PALETTE.woodLight, {
          at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.07, a[2] + (b[2] - a[2]) * t],
          turn: [0, angle, slope],
          rough: 0.025,
        });
      }
    };
    deck("r3", "r2", 8, 3);
    deck("d6", "d7", 7);
    deck("d7", "d8", 7, 1);
    deck("d8", "d9", 7, 1);
    for (const [x, y, z] of [
      [1560, 300, 2],
      [1560, 385, 1.5],
      [1490, 440, 1.1],
      [1400, 470, 0.5],
      [1480, 350, 1.3],
    ] as const) {
      const [px, , pz] = toWorld({ x, y, z: 0 });
      kit.box(0.14, z + 0.5, 0.14, props.PALETTE.woodDark, { at: [px, (z + 0.5) / 2, pz] });
    }
    for (const [x, y] of [
      [245, 1335],
      [470, 1305],
      [255, 1405],
      [475, 1375],
    ] as const) {
      const [px, , pz] = toWorld({ x, y, z: 0 });
      kit.tube(0.1, 0.12, 0.9, props.PALETTE.woodDark, { at: [px, 0.1, pz] });
    }
  }),
);

function spanLadder(kit: Kit, { from, to }: BoardEdge) {
  const [a, b] = [toWorld(getNode(from)), toWorld(getNode(to))];
  const [low, high] = a[1] < b[1] ? [a, b] : [b, a];
  // Start and stop short of the nodes so nobody stands inside the ladder.
  const lerp = (t: number, i: 0 | 1 | 2) => low[i] + (high[i] - low[i]) * t;
  const foot = [lerp(0.3, 0), low[1], lerp(0.3, 2)] as const;
  const head = [lerp(0.72, 0), high[1] + 0.35, lerp(0.72, 2)] as const;
  const flat = Math.hypot(head[0] - foot[0], head[2] - foot[2]);
  const rise = head[1] - foot[1];
  const length = Math.hypot(flat, rise);
  const heading = Math.atan2(head[0] - foot[0], head[2] - foot[2]);
  kit.group({ at: [foot[0], foot[1], foot[2]], turn: [0, heading, 0] }, () =>
    kit.group({ turn: [Math.atan2(flat, rise), 0, 0] }, () => props.ladder(length)(kit)),
  );
}

export const ROPE_HEIGHT = 1.35;

/** Where the two boats lie moored, and which way they point. */
export const MOORINGS = [
  { at: toWorld({ x: 118, y: 838, z: -0.12 }), turn: 0.7 },
  { at: toWorld({ x: 62, y: 928, z: -0.12 }), turn: 0.45 },
];

export const buildBoat = once(() => model((kit) => kit.group({ size: 1.05 }, () => props.boat(kit))));

/** Ladders and ropes: the shortcuts printed on the board. */
export const buildShortcuts = once(() =>
  model((kit) => {
    for (const edge of SHORTCUTS) {
      if (edge.kind === "ladder") spanLadder(kit, edge);
      if (edge.kind === "zipline" || edge.kind === "gondola") {
        const [a, b] = [toWorld(getNode(edge.from)), toWorld(getNode(edge.to))];
        const sag = 14;
        let last: [number, number, number] | null = null;
        for (let i = 0; i <= sag; i++) {
          const t = i / sag;
          const dip = Math.sin(t * Math.PI) * 0.45;
          const point: [number, number, number] = [
            a[0] + (b[0] - a[0]) * t,
            a[1] + (b[1] - a[1]) * t + ROPE_HEIGHT - dip,
            a[2] + (b[2] - a[2]) * t,
          ];
          if (last) kit.beam(last, point, 0.035, props.PALETTE.rope, 5);
          last = point;
        }
        for (const end of [a, b]) {
          const turn = Math.atan2(b[0] - a[0], b[2] - a[2]);
          put(kit, props.post, [end[0] - Math.cos(turn) * 0.5, end[1], end[2] + Math.sin(turn) * 0.5], turn, 0.95);
        }
      }
    }
    put(kit, props.gondola, toWorld({ x: 322, y: 292, z: 1.05 }), -0.85, 0.85);
  }),
);

/** Distance from each decoration to its nearest node, in board pixels. */
export const sceneryClearance = () =>
  SCENERY.map(([, x, y]) => Math.min(...NODES.map((node) => Math.hypot(node.x - x, node.y - y))));
