import { buildDecks, buildDiscs, buildHouses, buildScenery, buildShortcuts, buildWalls } from "./layout";
import { once } from "./once";
import { buildSkirt, buildTerrain } from "./terrain";

const breathe = () => new Promise((resolve) => setTimeout(resolve));

/** Builds the village one piece at a time, so a tap or a scroll never waits for all of it. */
export const warmVillage = once(async () => {
  for (const build of [
    buildTerrain,
    buildSkirt,
    buildDiscs,
    buildHouses,
    buildScenery,
    buildWalls,
    buildDecks,
    buildShortcuts,
  ]) {
    await breathe();
    build();
  }
});
