import { BufferGeometry, Float32BufferAttribute, PlaneGeometry } from "three";
import type { BoardEdge, NodeId } from "../board/board";
import { BOARD_SIZE, getNode } from "../board/board";

/** What both boards need to turn lines on a map into ground. All of it is in board pixels. */
export type Point = readonly [number, number];
/** Ground height at a board pixel. */
export type HeightAt = (x: number, y: number) => number;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);

interface Segment {
  a: Point;
  b: Point;
}

/** Board pixels between a spot and the nearest point of a segment. */
export function distanceToSegment(px: number, py: number, { a, b }: Segment) {
  const t = along(px, py, a, b);
  const dx = px - a[0] - (b[0] - a[0]) * t;
  const dy = py - a[1] - (b[1] - a[1]) * t;
  // Math.hypot guards against overflow, and costs ten times as much.
  return Math.sqrt(dx * dx + dy * dy);
}

/** Where on the segment that nearest point is: 0 at `a`, 1 at `b`. */
function along(px: number, py: number, [ax, ay]: Point, [bx, by]: Point) {
  const dx = bx - ax;
  const dy = by - ay;
  return clamp01(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
}

/** A box around some points. Most of the board is far from most shapes, so this spares nearly all the work. */
export const boxAround = (points: readonly Point[], reach: number) => ({
  left: Math.min(...points.map(([x]) => x)) - reach,
  right: Math.max(...points.map(([x]) => x)) + reach,
  top: Math.min(...points.map(([, y]) => y)) - reach,
  bottom: Math.max(...points.map(([, y]) => y)) + reach,
});
export const holds = ({ left, right, top, bottom }: ReturnType<typeof boxAround>, x: number, y: number) =>
  x > left && x < right && y > top && y < bottom;

export const segments = (points: readonly Point[]): Segment[] => points.slice(1).map((b, i) => ({ a: points[i]!, b }));

export function insidePolygon(px: number, py: number, polygon: readonly Point[]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]!;
    const [xj, yj] = polygon[j]!;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function nearest(px: number, py: number, sides: readonly Segment[]) {
  let least = Infinity;
  for (const side of sides) least = Math.min(least, distanceToSegment(px, py, side));
  return least;
}

export interface Hill {
  height: number;
  /** How wide the cliff face around the top is. */
  band: number;
  top: readonly Point[];
}

/** The highest of some hills, and never lower than `ground`. */
export function hills(list: readonly Hill[]) {
  const ready = list.map((hill) => ({
    ...hill,
    sides: segments([...hill.top, hill.top[0]!]),
    box: boxAround(hill.top, hill.band),
  }));
  return (x: number, y: number, ground: number) => {
    let height = ground;
    for (const { top, band, sides, box, height: peak } of ready) {
      if (!holds(box, x, y)) continue;
      const away = insidePolygon(x, y, top) ? 0 : nearest(x, y, sides) / band;
      if (away < 1) height = Math.max(height, ground + (peak - ground) * (1 - smooth(away)));
    }
    return height;
  };
}

/** A path levels the ground this far around it. */
const PATH_REACH = 60;

/** Paths always win over the land, so pieces never float or sink. Raised ones hang in the air instead. */
export function levelled(edges: readonly BoardEdge[], isRaised: (id: NodeId) => boolean) {
  const paths = edges
    .filter((edge) => edge.kind === "path" && !isRaised(edge.from) && !isRaised(edge.to))
    .map((edge) => {
      const [from, to] = [getNode(edge.from), getNode(edge.to)];
      const a: Point = [from.x, from.y];
      const b: Point = [to.x, to.y];
      return { a, b, low: from.z, high: to.z, box: boxAround([a, b], PATH_REACH) };
    });
  return (x: number, y: number, height: number) => {
    let away = Infinity;
    let pathHeight = 0;
    for (const path of paths) {
      if (!holds(path.box, x, y)) continue;
      const distance = distanceToSegment(x, y, path);
      if (distance < away) {
        away = distance;
        pathHeight = path.low + (path.high - path.low) * along(x, y, path.a, path.b);
      }
    }
    const pull = 1 - smooth(clamp01((away - 26) / (PATH_REACH - 26)));
    return height + (pathHeight - height) * pull;
  };
}

const DETAIL = 200;

/** The flat board, pushed up into real ground. */
export function buildLand(heightAt: HeightAt) {
  const geometry = new PlaneGeometry(BOARD_SIZE, BOARD_SIZE, DETAIL, DETAIL).rotateX(-Math.PI / 2);
  const position = geometry.getAttribute("position");
  const scale = 1600 / BOARD_SIZE;
  for (let i = 0; i < position.count; i++) {
    position.setY(i, heightAt(position.getX(i) * scale + 800, position.getZ(i) * scale + 800));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Walls around the edge of the board, from one height up to another, so the diorama has no gaps. */
export function buildWall(from: number, topAt: HeightAt) {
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
      return { x: x * scale - half, z: y * scale - half, top: topAt(x, y) };
    };
    for (let i = 0; i < steps; i++) {
      const [a, b] = [edge(i), edge(i + 1)];
      vertices.push(a.x, from, a.z, b.x, from, b.z, b.x, b.top, b.z);
      vertices.push(a.x, from, a.z, b.x, b.top, b.z, a.x, a.top, a.z);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
