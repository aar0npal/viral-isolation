import { expect, test } from "bun:test";
import { getNode, linksFrom, NODES } from "./board";
import { compass } from "./compass";

const near = (id: string) => linksFrom(id).map((link) => link.to);

test("every neighbour of every node gets a key of its own", () => {
  for (const { id } of NODES) {
    for (const turn of [0, 1, 2.5, -2]) {
      const ways = compass(id, near(id), turn);
      expect(ways.size).toBe(new Set(near(id)).size);
      expect(new Set(ways.values()).size).toBe(ways.size);
    }
  }
});

test("a lone node takes the main key closest to it", () => {
  const [from, to] = ["c2", "c1"] as const;
  expect(getNode(to).y).toBeGreaterThan(getNode(from).y);
  expect(compass(from, [to], 0).get(to)).toBe("down");
});

test("the keys turn with the camera", () => {
  expect(compass("c2", ["c1"], Math.PI).get("c1")).toBe("up");
});
