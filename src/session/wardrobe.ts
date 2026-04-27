import type { Hat } from "../scene/hats";
import { HATS } from "../scene/hats";
import { loadRecord } from "./record";

/** Hats this player may wear: the free ones, and those their medals opened. */
export function ownedHats(): readonly Hat[] {
  const won = new Set(loadRecord().flatMap((game) => game.medals));
  return HATS.filter((hat) => !hat.medal || won.has(hat.medal));
}
