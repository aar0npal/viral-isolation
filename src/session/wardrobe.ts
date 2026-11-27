import type { Hat } from "../scene/hats";
import { HATS } from "../scene/hats";
import { SECRETS } from "../scene/hidden";
import { getSettings } from "../ui/settings";
import { seasonOn } from "../scene/season";
import { dayOf } from "./daily";
import { loadRecord } from "./record";
import { CHAPTERS, starsFor } from "./story";

/** Hats this player may wear: the free ones, those their medals opened, and the gifts. */
export function ownedHats(): readonly Hat[] {
  const record = loadRecord();
  const won = new Set(record.flatMap((game) => game.medals));
  const { petted, secrets } = getSettings();
  const gifts = {
    cat: petted,
    village: SECRETS.every(({ id }) => secrets.includes(id)),
    story: CHAPTERS.every((chapter) => starsFor(chapter, record)[0]!.earned),
    winter: seasonOn(dayOf(new Date())) === "winter",
  };
  return HATS.filter((hat) => (hat.gift ? gifts[hat.gift] : !hat.medal || won.has(hat.medal)));
}
