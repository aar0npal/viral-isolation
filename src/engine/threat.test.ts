import { expect, test } from "bun:test";
import { linksFrom, MAPS } from "../board/board";
import { createGame, viral, viralStepsTo } from "./index";

const game = () =>
  createGame(
    [
      { id: "a", name: "A", role: "survivor", look: 1, bot: false },
      { id: "b", name: "B", role: "survivor", look: 2, bot: false },
      { id: "z", name: "Z", role: "viral", look: 1, bot: false },
    ],
    1,
  );

test("counts steps from the Viral", () => {
  const state = game();
  expect(viralStepsTo(state, MAPS.village.viralSpawn)).toBe(0);
  const next = linksFrom(MAPS.village.viralSpawn).find((link) => link.kind === "path")!.to;
  expect(viralStepsTo(state, next)).toBe(1);
});

test("houses are out of reach until Apex", () => {
  const state = game();
  expect(viralStepsTo(state, "h8")).toBeNull();
  viral(state).skills.push("apex");
  expect(viralStepsTo(state, "h8")).toBeGreaterThan(0);
});
