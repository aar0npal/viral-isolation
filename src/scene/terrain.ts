import { BufferGeometry, Float32BufferAttribute, PlaneGeometry } from "three";
import { BOARD_SIZE, EDGES, getNode, toWorld } from "../board/board";

type Point = readonly [number, number];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

const PLATEAU_HEIGHT = 2.2;

/** Cliff tops traced from the painted board, in board pixels. `band` is how wide the painted cliff face is. */
const PLATEAUS: { band: number; top: Point[] }[] = [
  {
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

function distanceToSegment(px: number, py: number, [ax, ay]: Point, [bx, by]: Point): [distance: number, t: number] {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp01(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
  return [Math.hypot(px - ax - dx * t, py - ay - dy * t), t];
}

function insidePolygon(px: number, py: number, polygon: Point[]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]!;
    const [xj, yj] = polygon[j]!;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distanceToPolygon(px: number, py: number, polygon: Point[]) {
  if (insidePolygon(px, py, polygon)) return 0;
  return Math.min(
    ...polygon.map((point, i) => distanceToSegment(px, py, point, polygon[(i + 1) % polygon.length]!)[0]),
  );
}

/** Paths that hang in the air instead of lying on the ground. The wall walk starts on the cliff, at w1. */
const RAISED = new Set(["d7", "d8", "r2", "r3", "exit"]);
const isRaised = (id: string) => RAISED.has(id) || /^w[2-9]$/.test(id);

const GROUND_PATHS = EDGES.filter((edge) => edge.kind === "path" && !isRaised(edge.from) && !isRaised(edge.to)).map(
  (edge) => ({ a: getNode(edge.from), b: getNode(edge.to) }),
);

/** Ground height at a board pixel. Paths always win, so pieces never float or sink. */
export function heightAt(x: number, y: number): number {
  let height = 0;
  for (const { top, band } of PLATEAUS) {
    const away = distanceToPolygon(x, y, top) / band;
    if (away < 1) height = Math.max(height, PLATEAU_HEIGHT * (1 - smooth(away)));
  }

  let river = Infinity;
  for (let i = 1; i < RIVER.length; i++) river = Math.min(river, distanceToSegment(x, y, RIVER[i - 1]!, RIVER[i]!)[0]);
  height -= 0.55 * (1 - smooth(clamp01((river - RIVER_HALF_WIDTH * 0.55) / (RIVER_HALF_WIDTH * 0.6))));

  const pit = Math.hypot((x - PIT.x) / PIT.rx, (y - PIT.y) / PIT.ry);
  height -= PIT.depth * (1 - smooth(clamp01((pit - 0.75) / 0.3)));

  let nearest = Infinity;
  let pathHeight = 0;
  for (const { a, b } of GROUND_PATHS) {
    const [distance, t] = distanceToSegment(x, y, [a.x, a.y], [b.x, b.y]);
    if (distance < nearest) {
      nearest = distance;
      pathHeight = a.z + (b.z - a.z) * t;
    }
  }
  const pull = 1 - smooth(clamp01((nearest - 26) / 34));
  return height + (pathHeight - height) * pull;
}

/** Scene position on the ground at a board pixel. */
export const onGround = (x: number, y: number, lift = 0): [number, number, number] =>
  toWorld({ x, y, z: heightAt(x, y) + lift });

const DETAIL = 200;

/** The painted board, pushed up into real cliffs, a river bed and a pit. */
export function buildTerrain() {
  const geometry = new PlaneGeometry(BOARD_SIZE, BOARD_SIZE, DETAIL, DETAIL).rotateX(-Math.PI / 2);
  const position = geometry.getAttribute("position");
  const scale = 1600 / BOARD_SIZE;
  for (let i = 0; i < position.count; i++) {
    position.setY(i, heightAt(position.getX(i) * scale + 800, position.getZ(i) * scale + 800));
  }
  geometry.computeVertexNormals();
  return geometry;
}

export const FLOOR = -2.1;

/** Earth walls from the edge of the board down to the floor, so the diorama has no gaps. */
export function buildSkirt() {
  const steps = 160;
  const half = BOARD_SIZE / 2;
  const scale = BOARD_SIZE / 1600;
  const corners = [
    [0, 1600],
    [1600, 1600],
    [1600, 0],
    [0, 0],
  ] as const;
  const vertices: number[] = [];
  corners.forEach(([ax, ay], side) => {
    const [bx, by] = corners[(side + 1) % 4]!;
    const edge = (i: number) => {
      const x = ax + ((bx - ax) * i) / steps;
      const y = ay + ((by - ay) * i) / steps;
      return { x: x * scale - half, z: y * scale - half, top: heightAt(x, y) };
    };
    for (let i = 0; i < steps; i++) {
      const [a, b] = [edge(i), edge(i + 1)];
      vertices.push(a.x, FLOOR, a.z, b.x, FLOOR, b.z, b.x, b.top, b.z);
      vertices.push(a.x, FLOOR, a.z, b.x, b.top, b.z, a.x, a.top, a.z);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
