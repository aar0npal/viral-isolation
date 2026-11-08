import type { Hat } from "../scene/hats";
import { HATS } from "../scene/hats";
import { SECRETS } from "../scene/hidden";
import { getSettings } from "../ui/settings";
import { loadRecord } from "./record";

/** Hats this player may wear: the free ones, those their medals opened, and the gifts. */
export function ownedHats(): readonly Hat[] {
  const won = new Set(loadRecord().flatMap((game) => game.medals));
  const { petted, secrets } = getSettings();
  const gifts = { cat: petted, village: SECRETS.every(({ id }) => secrets.includes(id)) };
  return HATS.filter((hat) => (hat.gift ? gifts[hat.gift] : !hat.medal || won.has(hat.medal)));
}
