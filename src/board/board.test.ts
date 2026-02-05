import { describe, expect, test } from "bun:test";
import { EDGES, EXIT, getNode, HOUSE_COUNT, linksFrom, NODES, SURVIVOR_SPAWNS } from "./board";
import { distancesTo } from "./distance";

describe("board", () => {
  test("has unique nodes and 17 numbered houses", () => {
    expect(new Set(NODES.map((n) => n.id)).size).toBe(NODES.length);
    expect(NODES.flatMap((n) => n.house ?? []).toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: HOUSE_COUNT }, (_, i) => i + 1),
    );
    expect(SURVIVOR_SPAWNS).toHaveLength(4);
  });

  test("every edge joins two real nodes, once", () => {
    const seen = new Set<string>();
    for (const edge of EDGES) {
      expect(() => [getNode(edge.from), getNode(edge.to)]).not.toThrow();
      const key = [edge.from, edge.to].toSorted().join("-");
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  test("every house hangs off exactly one path", () => {
    for (const node of NODES.filter((n) => n.kind === "house")) expect(linksFrom(node.id)).toHaveLength(1);
  });

  test("path neighbours sit close together, which catches transcription slips", () => {
    for (const { from, to, kind } of EDGES.filter((e) => e.kind === "path")) {
      const [a, b] = [getNode(from), getNode(to)];
      expect(Math.hypot(a.x - b.x, a.y - b.y), `${from}-${to} (${kind})`).toBeLessThan(190);
    }
  });

  test("a survivor can reach the exit and every house from anywhere", () => {
    const travel = { shortcuts: true, climbs: false, houses: true };
    for (const goal of [EXIT, ...NODES.filter((n) => n.kind === "house").map((n) => n.id)]) {
      expect(distancesTo(goal, travel).size, goal).toBe(NODES.length);
    }
  });

  test("the Viral can roam most of the map without shortcuts", () => {
    const travel = { shortcuts: false, climbs: false, houses: false };
    const reach = distancesTo("v", travel);
    expect(reach.has("c1")).toBe(true);
    expect(reach.has("a1")).toBe(false);
  });
});
