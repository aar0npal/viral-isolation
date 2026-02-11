import { expect, test } from "bun:test";
import { NODES } from "../board/board";
import { sceneryClearance } from "./layout";
import { heightAt } from "./terrain";

/** A printed node is about 25 board pixels from centre to edge. */
const NODE_RADIUS = 25;

test("no decoration covers a node", () => {
  expect(Math.min(...sceneryClearance())).toBeGreaterThan(NODE_RADIUS);
});

test("no node is buried in the ground", () => {
  for (const node of NODES) expect(heightAt(node.x, node.y) - node.z, node.id).toBeLessThan(0.05);
});
