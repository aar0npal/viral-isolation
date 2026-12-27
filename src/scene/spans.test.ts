import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { BOARD_SIZE, NODES, toWorld } from "../board/board";
import { ladders, ropes } from "./spans";
import { heightAt } from "./terrain";

const spot = new Vector3();
const PIXELS = 1600 / BOARD_SIZE;
const ground = ({ x, z }: Vector3) => heightAt(x * PIXELS + 800, z * PIXELS + 800);

test("no ladder cuts into the cliff it leans on", () => {
  for (const [name, { foot, head }] of ladders)
    for (let t = 0; t <= 1; t += 0.05) {
      spot.lerpVectors(foot, head, t);
      expect(spot.y - ground(spot), name).toBeGreaterThan(-0.01);
    }
});

test("ropes are tied to their posts and pass over everybody's head", () => {
  for (const [name, { posts, over, at }] of ropes) {
    for (const [post, t] of [
      [posts[0], -over],
      [posts[1], 1 + over],
    ] as const) {
      at(spot, t);
      expect(Math.hypot(spot.x - post.x, spot.z - post.z), name).toBeLessThan(0.01);
      const gaps = NODES.map((node) => new Vector3(...toWorld(node)).distanceTo(post));
      expect(Math.min(...gaps), name).toBeGreaterThan(0.7);
    }
    for (const t of [0, 1]) expect(at(spot, t).y - ground(spot), name).toBeGreaterThan(1.8);
  }
});
