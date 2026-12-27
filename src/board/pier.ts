import type { BoardEdge, BoardNode, NodeKind } from "./board";

/**
 * Luna Pier: an amusement park on an island, where the rides are the shortcuts.
 * Same scale as the village: pixels on a 1600×1600 board. Every id starts with P, so no two boards share one.
 */
const BEACH = 0.15;
const PARK = 0.35;
export const DECK = 0.45;
export const HILL = 2.2;
export const SKYWALK = 2.2;

type Row = [id: string, x: number, y: number, kind?: NodeKind, z?: number];
const at = (level: number, rows: Row[]): BoardNode[] =>
  rows.map(([id, x, y, kind = "regular", z = level]) => ({ id: `P${id}`, x, y, z, kind }));
const houses = (rows: [house: number, x: number, y: number, z?: number][]): BoardNode[] =>
  rows.map(([house, x, y, z = PARK]) => ({ id: `Ph${house}`, kind: "house", x, y, z, house }));

export const PIER_NODES: readonly BoardNode[] = [
  // Lighthouse rock
  ...at(1.2, [
    ["a1", 206, 240, "regular", 0.2],
    ["a2", 138, 222, "event", 0.9],
    ["a3", 68, 150],
  ]),
  // North beach
  ...at(BEACH, [
    ["b1", 352, 296],
    ["b2", 442, 258, "survivor-spawn"],
    ["b3", 536, 246],
    ["b4", 630, 262, "event"],
    ["b5", 722, 290],
    ["b6", 818, 272],
    ["b7", 912, 252],
    ["b8", 1008, 238, "event"],
    ["b9", 1104, 230, "survivor-spawn"],
    ["b10", 1200, 238],
    ["b11", 1296, 268],
    ["b12", 1382, 326, "event"],
  ]),
  // Thunder Hill, where the coaster starts
  ...at(HILL, [
    ["r1", 706, 388, "regular", 0.8],
    ["r2", 656, 474, "regular", 1.6],
    ["t1", 570, 500],
    ["t2", 494, 436, "event"],
    ["t3", 402, 426],
  ]),
  ...at(PARK, [
    // West road
    ["w1", 272, 368],
    ["w2", 246, 464, "event"],
    ["w3", 236, 564],
    ["w4", 248, 662],
    ["w5", 290, 754],
    ["w6", 372, 812],
    ["w7", 464, 806, "event"],
    ["w8", 554, 788],
    // Around the carousel
    ["c1", 645, 780],
    ["c2", 690, 670, "event"],
    ["c3", 800, 625],
    ["c4", 910, 670],
    ["c5", 955, 780, "event"],
    ["c6", 910, 890],
    ["v", 800, 935, "viral-spawn"],
    ["c8", 690, 890],
    // Up to the beach
    ["n1", 972, 584],
    ["n2", 986, 484, "event"],
    ["n3", 960, 372],
    // Under the big wheel
    ["e1", 1070, 606],
    ["e2", 1168, 612],
    ["e3", 1262, 640, "event"],
    ["e4", 1284, 734],
    ["e5", 1186, 768],
    ["e6", 1068, 786],
    ["e7", 1170, 868],
    ["e8", 1172, 966, "event"],
    // Around the big top
    ["m1", 1172, 1064],
    ["m2", 1236, 1146],
    ["m3", 1322, 1186, "event"],
    ["m4", 800, 1036],
    ["m5", 790, 1140, "event"],
    ["m6", 806, 1240],
    ["m7", 892, 1306],
    ["m8", 992, 1316, "event"],
    ["m9", 1092, 1296],
    ["m10", 1180, 1240],
    // Around the swan lake
    ["l1", 710, 1276],
    ["l2", 614, 1302],
    ["l3", 518, 1312, "event"],
    ["l4", 422, 1292],
    ["l5", 334, 1240],
    ["l6", 270, 1160, "survivor-spawn"],
    ["l7", 240, 1062],
    ["l8", 248, 956, "event"],
    ["l9", 268, 854],
    ["d1", 334, 1094],
    ["d2", 694, 1136],
  ]),
  // The skywalk, and its stairs
  ...at(SKYWALK, [
    ["k1", 1392, 500],
    ["k2", 1404, 598, "event"],
    ["k3", 1406, 698],
    ["k4", 1402, 798],
    ["k5", 1384, 896],
    ["s1", 1430, 984, "regular", 1.55],
    ["s2", 1432, 1078, "regular", 0.85],
    ["s3", 1404, 1168, "survivor-spawn", PARK],
  ]),
  // The long pier to the ferry
  ...at(DECK, [
    ["x1", 418, 1394, "regular", PARK],
    ["x2", 446, 1488],
    ["x3", 540, 1518, "event"],
    ["x4", 640, 1524],
    ["x5", 740, 1524],
    ["x6", 840, 1524, "event"],
    ["x7", 940, 1524],
    ["x8", 1040, 1524],
    ["x9", 1140, 1524, "event"],
    ["x10", 1240, 1524],
    ["x11", 1344, 1524],
    ["x12", 1448, 1524, "event"],
    ["exit", 1566, 1524, "exit"],
  ]),
  ...houses([
    [1, 176, 122, 1.2],
    [2, 536, 150, BEACH],
    [3, 912, 158, BEACH],
    [4, 508, 336, HILL],
    [5, 352, 672],
    [6, 790, 518],
    [7, 856, 392],
    [8, 1496, 506, SKYWALK],
    [9, 1284, 836],
    [10, 992, 1412],
    [11, 700, 1034],
    [12, 614, 1402],
    [13, 250, 1312],
    [14, 352, 884],
    [15, 556, 690],
    [16, 1100, 1398],
    [17, 1318, 166, BEACH],
  ]),
];

/** Each line is a walk, as in the village. */
export const PIER_WALKS = [
  "a1 a2 a3",
  "a2 h1",
  "b1 b2 b3 b4 b5 b6 b7 b8 b9 b10 b11 b12",
  "b3 h2",
  "b7 h3",
  "b11 h17",
  "b5 r1 r2 t1 t2 t3",
  "t2 h4",
  "b1 w1 w2 w3",
  "w4 w5 w6 w7 w8 c1",
  "w4 h5",
  "w8 h15",
  "c1 c2 c3 c4 c5 c6 v c8 c1",
  "c3 h6",
  "c4 n1 n2 n3 b7",
  "n3 h7",
  "n1 e1 e2 e3 e4 e5 e6 c5",
  "e4 h9",
  "e5 e7 e8 m1 m2 m3 s3",
  "k1 k2 k3 k4 k5 s1 s2 s3",
  "k1 h8",
  "v m4 m5 m6 m7 m8 m9 m10 m2",
  "m8 h10",
  "m9 h16",
  "m5 d2 h11",
  "m6 l1 l2 l3 l4 l5 l6 l7 l8",
  "l9 w5",
  "l2 h12",
  "l5 h13",
  "l9 h14",
  "l7 d1",

  "l4 x1 x2 x3 x4 x5 x6 x7 x8 x9 x10 x11 x12",
].map((walk) =>
  walk
    .split(" ")
    .map((id) => `P${id}`)
    .join(" "),
);

export const PIER_SHORTCUTS: readonly BoardEdge[] = [
  { from: "Pa1", to: "Pb1", kind: "boat", cost: "drain", oneWay: false },
  { from: "Pd1", to: "Pd2", kind: "boat", cost: "drain", oneWay: false },
  { from: "Pa3", to: "Pb4", kind: "zipline", cost: "drain", oneWay: true },
  { from: "Pw2", to: "Pt3", kind: "ladder", cost: "drain", oneWay: false },
  { from: "Pb12", to: "Pk1", kind: "ladder", cost: "drain", oneWay: false },
  { from: "Pe2", to: "Pk1", kind: "wheel", cost: "drain", oneWay: false },
  { from: "Pt3", to: "Pl4", kind: "coaster", cost: "drain", oneWay: true },
  { from: "Pk5", to: "Pe8", kind: "slide", cost: "step", oneWay: true },
  { from: "Pw5", to: "Pm3", kind: "tunnel", cost: "drain", oneWay: false },
];
