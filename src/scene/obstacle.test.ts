import { expect, test } from "bun:test";
import { getNode, linksFrom, MAPS } from "../board/board";
import { acrossRoad } from "./Obstacle";

/** How much of the tree lies along the way to `to`: 0 is straight across, 1 is along the road. */
function along(node: string, to: string) {
  const [a, b] = [getNode(node), getNode(to)];
  const way = Math.atan2(b.y - a.y, b.x - a.x);
  // Turning around y moves x towards -z, which is up on the board.
  return Math.abs(Math.cos(way + acrossRoad(node)));
}

test("a fallen tree lies across the road, and splits the corner where it bends", () => {
  for (const { id } of Object.values(MAPS).flatMap((map) => map.nodes)) {
    const ways = linksFrom(id).filter((link) => link.kind === "path" && getNode(link.to).kind !== "house");
    if (ways.length !== 2) continue;
    const [one, other] = ways.map(({ to }) => along(id, to));
    expect(one).toBeCloseTo(other!);
    expect(one).toBeLessThan(0.75);
  }
});
