import { PIER_NODES, PIER_SHORTCUTS, PIER_WALKS } from "./pier";

/**
 * The physical board, transcribed from `screenshots/board.png`.
 * Coordinates are pixels on a 1600×1600 scan; `toWorld` turns them into scene units.
 */
export type NodeKind = "regular" | "event" | "survivor-spawn" | "viral-spawn" | "house" | "exit";
export type NodeId = string;

/** `step` costs one step. `drain` uses up every remaining step (red and yellow arrows). */
export type EdgeCost = "step" | "drain";
export type EdgeKind =
  | "path"
  | "ladder"
  | "zipline"
  | "gondola"
  | "boat"
  | "cliff"
  | "tunnel"
  | "gate"
  | "wheel"
  | "coaster"
  | "slide";

export interface BoardNode {
  id: NodeId;
  kind: NodeKind;
  x: number;
  y: number;
  /** Ground height in scene units. */
  z: number;
  /** Printed house number, 1–17. */
  house?: number;
}

export interface BoardEdge {
  from: NodeId;
  to: NodeId;
  kind: EdgeKind;
  cost: EdgeCost;
  /** One-way edges run `from` → `to`. */
  oneWay: boolean;
}

const HIGH = 2.2;
const WALL = 1.5;

type Row = [id: string, x: number, y: number, kind?: NodeKind];

const at = (z: number, rows: Row[]): BoardNode[] => rows.map(([id, x, y, kind = "regular"]) => ({ id, x, y, z, kind }));

const houses = (rows: [house: number, x: number, y: number, z: number][]): BoardNode[] =>
  rows.map(([house, x, y, z]) => ({ id: `h${house}`, kind: "house", x, y, z, house }));

export const NODES: readonly BoardNode[] = [
  // North-west crag
  ...at(HIGH, [
    ["a1", 145, 120, "event"],
    ["a2", 98, 178],
    ["a3", 215, 128],
  ]),
  // North road
  ...at(0, [
    ["b1", 535, 110],
    ["b2", 508, 196],
    ["b3", 474, 276],
    ["b4", 443, 354],
    ["b5", 414, 430],
  ]),
  // Forest plateau
  ...at(HIGH, [
    ["c1", 652, 196],
    ["c2", 699, 134],
    ["c3", 783, 96, "event"],
    ["c4", 894, 98],
    ["c5", 971, 113],
    ["c6", 991, 230],
    ["c7", 955, 332, "event"],
    ["c8", 892, 396],
    ["c9", 776, 416],
    ["c10", 688, 367],
    ["c11", 652, 283],
    ["d1", 1065, 81],
    ["d2", 1168, 64, "event"],
    ["d3", 1273, 75],
    ["d4", 1365, 103, "survivor-spawn"],
    ["d5", 1443, 158],
    ["d6", 1494, 267, "event"],
  ]),
  // Wooden stairs down from the plateau
  { id: "d7", kind: "regular", x: 1520, y: 360, z: 1.6 },
  { id: "d8", kind: "regular", x: 1440, y: 408, z: 0.9 },
  { id: "d9", kind: "regular", x: 1349, y: 440, z: 0.25 },
  // North-east road
  ...at(0, [
    ["f1", 1259, 459],
    ["f2", 1227, 370],
    ["f3", 1148, 468],
    ["f4", 1066, 528, "event"],
    ["f5", 976, 572],
    ["f6", 871, 581],
    // Crossroads and town square
    ["g5", 773, 590],
    ["g6", 777, 672],
    ["g7", 692, 672],
    ["g8", 608, 672],
    ["i1", 492, 482, "survivor-spawn"],
    ["i2", 579, 533],
    ["i3", 672, 568, "event"],
    // West road
    ["j1", 347, 487],
    ["j2", 277, 546, "event"],
    ["j3", 204, 599],
    ["j4", 130, 638],
    ["j5", 165, 720],
    ["j6", 218, 803],
    ["j7", 256, 889, "event"],
    ["j8", 312, 971],
    ["j9", 370, 1053],
    ["j10", 436, 1124],
    ["l1", 336, 863],
    // East yard, behind the wall
    ["k1", 1306, 622],
    ["k2", 1341, 719],
    ["k3", 1450, 710],
    ["k4", 1346, 822, "event"],
    ["k5", 1357, 925],
    ["k6", 1460, 928],
    ["k7", 1260, 926],
    // Town centre
    ["m1", 1100, 901],
    ["n1", 860, 733],
    ["v", 917, 812, "viral-spawn"],
    ["n2", 1023, 768],
    ["n3", 1092, 711],
    ["n4", 1007, 862, "event"],
    ["n5", 804, 828],
    ["n6", 720, 891, "event"],
    ["n7", 669, 971],
    ["n8", 638, 1060],
    ["n9", 582, 1121],
    // South-west bank
    ["o1", 48, 1030],
    ["o2", 67, 1140, "survivor-spawn"],
    ["o3", 85, 1229, "event"],
    ["o4", 120, 1325],
    ["s6", 165, 1412],
    ["s7", 84, 1470],
    ["s8", 252, 1442],
    ["s9", 331, 1487],
    // South road
    ["q5", 514, 1192],
    ["q6", 581, 1266, "event"],
    ["q7", 649, 1327],
    ["q8", 728, 1386],
    ["q9", 782, 1292],
    ["q10", 723, 1470],
    ["r1", 513, 1338],
    ["r2", 391, 1347],
    ["r3", 277, 1367, "event"],
    ["t1", 835, 1458],
    ["t2", 921, 1415],
    ["t3", 1019, 1395],
    ["t4", 1110, 1394, "event"],
    ["t5", 1202, 1397],
    ["t6", 915, 1507],
    ["t7", 1006, 1538, "event"],
    ["t8", 1105, 1543, "survivor-spawn"],
    ["t9", 1205, 1545],
    ["t10", 1313, 1539],
    ["t11", 1418, 1523, "event"],
  ]),
  // Slope up to the southern plateau
  { id: "t12", kind: "regular", x: 1496, y: 1450, z: 0.5 },
  { id: "t13", kind: "regular", x: 1520, y: 1356, z: 1 },
  { id: "t14", kind: "event", x: 1517, y: 1254, z: 1.5 },
  { id: "t15", kind: "regular", x: 1466, y: 1186, z: 1.9 },
  ...at(HIGH, [
    ["p1", 838, 1055],
    ["p2", 910, 1090],
    ["p3", 993, 1110],
    ["p4", 1082, 1135],
    ["p5", 1177, 1144],
    ["p6", 1278, 1147, "event"],
    ["p7", 1379, 1146],
  ]),
  // The wall walk to the exit
  ...at(WALL, [
    ["w1", 1168, 1036],
    ["w2", 1168, 944],
    ["w3", 1168, 851, "event"],
    ["w4", 1168, 746],
    ["w5", 1167, 645],
    ["w6", 1166, 548],
    ["w7", 1265, 543],
    ["w8", 1352, 543, "event"],
    ["w9", 1437, 543],
    ["exit", 1568, 543, "exit"],
  ]),
  ...houses([
    [1, 135, 42, HIGH],
    [2, 543, 32, 0],
    [3, 753, 312, HIGH],
    [4, 905, 173, HIGH],
    [5, 1200, 268, 0],
    [6, 95, 542, 0],
    [7, 363, 748, 0],
    [8, 543, 670, 0],
    [9, 1547, 705, 0],
    [10, 1566, 925, 0],
    [11, 993, 1040, HIGH],
    [12, 661, 1155, 0],
    [13, 1275, 1398, 0],
    [14, 77, 1550, 0],
    [15, 365, 1550, 0],
    [16, 717, 1530, 0],
    [17, 1516, 1558, 0.3],
  ]),
];

/** Each line is a walk: consecutive nodes are joined by an ordinary path. */
const WALKS = [
  "h1 a1 a2",
  "a1 a3",
  "h2 b1 b2 b3 b4 b5",
  "c1 c2 c3 c4 c5 c6 c7 c8 c9 c10 c11 c1",
  "c10 h3",
  "c5 h4",
  "c5 d1 d2 d3 d4 d5 d6 d7 d8 d9 f1",
  "f1 f2 h5",
  "f1 f3 f4 f5 f6 g5",
  "f1 k1 k2 k3 h9",
  "k2 k4 k5 k6 h10",
  "k5 k7 m1 n4 v",
  "b5 i1 i2 i3 g5 g6 g7 g8 h8",
  "b5 j1 j2 j3 j4 j5 j6 j7 j8 j9 j10 q5",
  "j4 h6",
  "j8 l1 h7",
  "g6 n1 v n2 n3",
  "v n5 n6 n7 n8 n9 q5",
  "n8 h12",
  "q5 q6 q7 q8 q10 h16",
  "q8 q9",
  "q7 r1 r2 r3 s6",
  "o1 o2 o3 o4 s6 s7 h14",
  "s6 s8 s9 h15",
  "q8 t1 t2 t3 t4 t5 h13",
  "t1 t6 t7 t8 t9 t10 t11 t12 t13 t14 t15 p7 p6 p5 p4 p3 p2 p1",
  "t12 h17",
  "p3 h11",
  "p5 w1 w2 w3 w4 w5 w6 w7 w8 w9",
];

const pathsAlong = (walks: readonly string[]) =>
  walks.flatMap((walk): BoardEdge[] => {
    const ids = walk.split(" ");
    return ids.slice(1).map((to, i) => ({ from: ids[i]!, to, kind: "path", cost: "step", oneWay: false }));
  });

export const SHORTCUTS: readonly BoardEdge[] = [
  { from: "b2", to: "c1", kind: "ladder", cost: "drain", oneWay: false },
  { from: "n3", to: "w5", kind: "ladder", cost: "drain", oneWay: false },
  { from: "a2", to: "p1", kind: "zipline", cost: "drain", oneWay: true },
  { from: "a3", to: "b5", kind: "gondola", cost: "step", oneWay: false },
  { from: "j6", to: "o1", kind: "boat", cost: "step", oneWay: false },
  { from: "c9", to: "g5", kind: "cliff", cost: "step", oneWay: true },
  { from: "p2", to: "q9", kind: "cliff", cost: "step", oneWay: true },
  { from: "p7", to: "k5", kind: "cliff", cost: "step", oneWay: true },
  { from: "f2", to: "s6", kind: "tunnel", cost: "drain", oneWay: false },
];

export const EDGES: readonly BoardEdge[] = [
  ...pathsAlong(WALKS),
  ...SHORTCUTS,
  { from: "w9", to: "exit", kind: "gate", cost: "step", oneWay: false },
];

export const isShortcut = (kind: EdgeKind) => kind !== "path" && kind !== "gate";

export const MAP_IDS = ["village", "pier"] as const;
export type MapId = (typeof MAP_IDS)[number];

/** Everything the rules need to know about one board. Both have 17 houses. */
export interface BoardMap {
  id: MapId;
  name: string;
  nodes: readonly BoardNode[];
  edges: readonly BoardEdge[];
  survivorSpawns: readonly NodeId[];
  viralSpawn: NodeId;
  exit: NodeId;
}

function board(id: MapId, name: string, nodes: readonly BoardNode[], edges: readonly BoardEdge[]): BoardMap {
  const of = (kind: NodeKind) => nodes.filter((node) => node.kind === kind).map((node) => node.id);
  return {
    id,
    name,
    nodes,
    edges,
    survivorSpawns: of("survivor-spawn"),
    viralSpawn: of("viral-spawn")[0]!,
    exit: of("exit")[0]!,
  };
}

export const MAPS: Record<MapId, BoardMap> = {
  village: board("village", "The village", NODES, EDGES),
  pier: board("pier", "Luna Pier", PIER_NODES, [
    ...pathsAlong(PIER_WALKS),
    ...PIER_SHORTCUTS,
    { from: "Px12", to: "Pexit", kind: "gate", cost: "step", oneWay: false },
  ]),
};

const EVERYWHERE = Object.values(MAPS);
const nodeById = new Map(EVERYWHERE.flatMap(({ nodes }) => nodes.map((node) => [node.id, node])));

/** Finds a node on any board: no two share an id. */
export function getNode(id: NodeId): BoardNode {
  const node = nodeById.get(id);
  if (!node) throw new Error(`Unknown board node: ${id}`);
  return node;
}

export const isExit = (id: NodeId) => getNode(id).kind === "exit";

export const houseNode = (map: MapId, house: number): BoardNode =>
  MAPS[map].nodes.find((node) => node.house === house)!;

export interface Link {
  to: NodeId;
  kind: EdgeKind;
  cost: EdgeCost;
  /** True when this link climbs a one-way edge backwards. Only the Pathfinder Viral may do that. */
  reverse: boolean;
}

const links = new Map<NodeId, Link[]>([...nodeById.keys()].map((id) => [id, []]));
for (const { from, to, kind, cost, oneWay } of EVERYWHERE.flatMap(({ edges }) => edges)) {
  links.get(from)!.push({ to, kind, cost, reverse: false });
  links.get(to)!.push({ to: from, kind, cost, reverse: oneWay });
}

export const linksFrom = (id: NodeId): readonly Link[] => links.get(id) ?? [];

/** Rides long enough to watch, in seconds. Everything else takes no longer than a few steps. */
export const RIDE_SECONDS = { wheel: 3, coaster: 4, slide: 1.9 };
const rideTimes: Partial<Record<EdgeKind, number>> = RIDE_SECONDS;

/** Seconds a piece needs on its ride between two nodes, or 0 if there is none to wait for. */
export const rideTime = (from: NodeId, to: NodeId) =>
  rideTimes[linksFrom(from).find((link) => link.to === to)?.kind ?? "path"] ?? 0;

export const HOUSE_COUNT = 17;

export const BOARD_SIZE = 32;
const SCALE = BOARD_SIZE / 1600;

/** Scene position of a node: x right, y up, z towards the viewer. */
export function toWorld(node: Pick<BoardNode, "x" | "y" | "z">): [number, number, number] {
  return [(node.x - 800) * SCALE, node.z, (node.y - 800) * SCALE];
}
