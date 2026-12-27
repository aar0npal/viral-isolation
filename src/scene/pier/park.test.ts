import { expect, test } from "bun:test";
import { Quaternion, Vector3 } from "three";
import { MAPS } from "../../board/board";
import { DECKS } from "../footing";
import { heightAt, SEA } from "./island";
import { LAP, onTrack, TRACK_LENGTH, trainAt, wayAt } from "./lines";
import { parkClearance } from "./park";

const { nodes } = MAPS.pier;

test("nothing in the park stands on a node", () => {
  for (const { x, y, away } of parkClearance()) expect(away, `${x} ${y}`).toBeGreaterThan(38);
});

test("every node lies on the ground, or on boards above it", () => {
  for (const { id, x, y, z } of nodes) {
    if (DECKS.has(id)) expect(heightAt(x, y), id).toBeLessThan(z + 0.05);
    else expect(Math.abs(heightAt(x, y) - z), id).toBeLessThan(0.05);
    expect(z, id).toBeGreaterThan(SEA);
  }
});

test("the coaster clears the ground and everybody under it", () => {
  const [spot, seat] = [new Vector3(), new Quaternion()];
  for (let way = 0; way < TRACK_LENGTH; way += 0.25) {
    onTrack(way, spot, seat);
    const [x, y] = [spot.x * 50 + 800, spot.z * 50 + 800];
    expect(spot.y - heightAt(x, y), `${x} ${y}`).toBeGreaterThan(0.2);
    for (const node of nodes) {
      if (Math.hypot(node.x - x, node.y - y) < 35) expect(spot.y - node.z, node.id).toBeGreaterThan(2);
    }
  }
});

test("a train only moves forward, and comes round once a lap", () => {
  let before = 0;
  for (let time = 0.1; time < LAP; time += 0.1) {
    const way = wayAt(time);
    expect(way).toBeGreaterThan(before);
    before = way;
  }
  expect(wayAt(LAP + 1)).toBeCloseTo(wayAt(1), 1);
});

test("the empty train never jumps, and stands still at the station", () => {
  const gap = (a: number, b: number) => Math.min(Math.abs(a - b), TRACK_LENGTH - Math.abs(a - b));
  for (let time = 0; time < LAP + 12; time += 0.05) expect(gap(trainAt(time + 0.05), trainAt(time))).toBeLessThan(1);
  expect(gap(trainAt(LAP + 3), 0)).toBeLessThan(0.05);
  expect(trainAt(LAP + 5)).toBe(trainAt(LAP + 3));
});
