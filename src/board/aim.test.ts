import { expect, test } from "bun:test";
import { nextNode } from "./aim";
import { getNode, NODES } from "./board";

const ids = NODES.map((node) => node.id);
const middle = ids.reduce((best, id) => {
  const off = (node: string) => Math.hypot(getNode(node).x - 800, getNode(node).y - 800);
  return off(id) < off(best) ? id : best;
});

test("moves the way you press", () => {
  expect(getNode(nextNode(middle, ids, "up")!).y).toBeLessThan(getNode(middle).y);
  expect(getNode(nextNode(middle, ids, "down")!).y).toBeGreaterThan(getNode(middle).y);
  expect(getNode(nextNode(middle, ids, "left")!).x).toBeLessThan(getNode(middle).x);
  expect(getNode(nextNode(middle, ids, "right")!).x).toBeGreaterThan(getNode(middle).x);
});

test("stays put when nothing lies that way", () => {
  expect(nextNode(middle, [middle], "up")).toBeNull();
  const above = ids.filter((id) => getNode(id).y < getNode(middle).y);
  expect(nextNode(middle, above, "down")).toBeNull();
});
