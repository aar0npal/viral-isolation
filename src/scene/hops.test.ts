import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { EDGES, getNode, MAPS, toWorld } from "../board/board";
import { hopBetween } from "./hops";

test("every way over the board starts and ends on its nodes", () => {
  const out = new Vector3();
  for (const { from, to, kind } of Object.values(MAPS).flatMap((map) => map.edges)) {
    const [a, b] = [new Vector3(...toWorld(getNode(from))), new Vector3(...toWorld(getNode(to)))];
    const hop = hopBetween(from, to, b);
    hop.path(out, a, b, 0);
    expect(out.distanceTo(a), `${kind} ${from}`).toBeLessThan(0.05);
    hop.path(out, a, b, 1);
    expect(out.distanceTo(b), `${kind} ${to}`).toBeLessThan(0.05);
  }
});

test("a climber gains height only on the ladder", () => {
  const ladder = EDGES.find((edge) => edge.kind === "ladder")!;
  const ends = [toWorld(getNode(ladder.from)), toWorld(getNode(ladder.to))].toSorted((a, b) => a[1] - b[1]);
  const [low, high] = ends.map((end) => new Vector3(...end)) as [Vector3, Vector3];
  const { path } = hopBetween(ladder.from, ladder.to, high);
  const out = new Vector3();
  path(out, low, high, 0.1);
  expect(out.y).toBeCloseTo(low.y);
  path(out, low, high, 0.95);
  expect(out.y).toBeCloseTo(high.y);
});
