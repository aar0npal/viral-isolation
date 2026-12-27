import { describe, expect, test } from "bun:test";
import { getNode, HOUSE_COUNT, linksFrom, MAPS } from "./board";
import { distancesTo } from "./distance";

test("no two boards share a node, so an id says where you are", () => {
  const ids = Object.values(MAPS).flatMap(({ nodes }) => nodes.map((node) => node.id));
  expect(new Set(ids).size).toBe(ids.length);
});

describe.each(Object.values(MAPS))("$name", ({ nodes, edges, survivorSpawns, viralSpawn, exit }) => {
  test("has 17 numbered houses, four blue nodes, a green one and an exit", () => {
    expect(nodes.flatMap((n) => n.house ?? []).toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: HOUSE_COUNT }, (_, i) => i + 1),
    );
    expect(survivorSpawns).toHaveLength(4);
    expect([getNode(viralSpawn).kind, getNode(exit).kind]).toEqual(["viral-spawn", "exit"]);
  });

  test("every edge joins two real nodes, once", () => {
    const seen = new Set<string>();
    for (const edge of edges) {
      expect(() => [getNode(edge.from), getNode(edge.to)]).not.toThrow();
      const key = [edge.from, edge.to].toSorted().join("-");
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  test("every house hangs off exactly one path", () => {
    for (const node of nodes.filter((n) => n.kind === "house")) expect(linksFrom(node.id)).toHaveLength(1);
  });

  test("path neighbours sit close together, and no two nodes touch", () => {
    for (const { from, to } of edges.filter((e) => e.kind === "path")) {
      const [a, b] = [getNode(from), getNode(to)];
      expect(Math.hypot(a.x - b.x, a.y - b.y), `${from}-${to}`).toBeLessThan(190);
    }
    for (const a of nodes) {
      const nearest = Math.min(...nodes.map((b) => (a === b ? Infinity : Math.hypot(a.x - b.x, a.y - b.y))));
      expect(nearest, a.id).toBeGreaterThan(60);
    }
  });

  test("a survivor can reach the exit and every house from anywhere", () => {
    const travel = { shortcuts: true, climbs: false, houses: true };
    for (const goal of nodes.filter((n) => n.kind === "house" || n.kind === "exit")) {
      expect(distancesTo(goal.id, travel).size, goal.id).toBe(nodes.length);
    }
  });
});

test("the Viral can roam most of the village without shortcuts", () => {
  const travel = { shortcuts: false, climbs: false, houses: false };
  const reach = distancesTo("v", travel);
  expect(reach.has("c1")).toBe(true);
  expect(reach.has("a1")).toBe(false);
});
