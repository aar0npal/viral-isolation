import type { Hat } from "../scene/hats";
import { HATS } from "../scene/hats";
import { getSettings } from "../ui/settings";
import { loadRecord } from "./record";

/** Hats this player may wear: the free ones, those their medals opened, and the cat's gift. */
export function ownedHats(): readonly Hat[] {
  const won = new Set(loadRecord().flatMap((game) => game.medals));
  return HATS.filter((hat) => (hat.secret ? getSettings().petted : !hat.medal || won.has(hat.medal)));
}
