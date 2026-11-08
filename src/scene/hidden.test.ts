import { expect, test } from "bun:test";
import { NODES } from "../board/board";
import { SECRETS } from "./hidden";

test("no secret hides under a node, where it would steal the click", () => {
  for (const { id, x, y } of SECRETS) {
    const nearest = Math.min(...NODES.map((node) => Math.hypot(node.x - x, node.y - y)));
    expect(nearest, id).toBeGreaterThan(38);
  }
});

test("every secret has its own name", () => {
  expect(new Set(SECRETS.map(({ id }) => id)).size).toBe(SECRETS.length);
});
