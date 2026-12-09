import type { Hat } from "../scene/hats";
import { HATS } from "../scene/hats";
import { SECRETS } from "../scene/hidden";
import { getSettings } from "../ui/settings";
import { isNewYear, seasonOn } from "../scene/season";
import { dayOf } from "./daily";
import { loadRecord } from "./record";
import { CHAPTERS, starsFor } from "./story";

/** Hats this player may wear: the free ones, those their medals opened, and the gifts. */
export function ownedHats(): readonly Hat[] {
  const record = loadRecord();
  const today = dayOf(new Date());
  const won = new Set(record.flatMap((game) => game.medals));
  const { petted, secrets } = getSettings();
  const gifts = {
    cat: petted,
    village: SECRETS.every(({ id }) => secrets.includes(id)),
    story: CHAPTERS.every((chapter) => starsFor(chapter, record)[0]!.earned),
    winter: seasonOn(today) === "winter",
    newYear: isNewYear(today),
  };
  return HATS.filter((hat) => (hat.gift ? gifts[hat.gift] : !hat.medal || won.has(hat.medal)));
}
