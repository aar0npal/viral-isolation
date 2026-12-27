import { useLayoutEffect, useState } from "react";
import { dayOf } from "../session/daily";
import type { VillageLook } from "../session/villages";
import { useSettings } from "../ui/settings";
import { NewYear } from "./Fireworks";
import { isNewYear, seasonFor } from "./season";
import { snow } from "./wind";

export interface Dress {
  /** Dresses the board for another day than today. */
  day?: string | undefined;
  /** What the board wears, instead of what the settings say. */
  look?: VillageLook | undefined;
}

/** What the board wears today, and the snow that comes with it. */
export function useSeason({ day, look }: Dress) {
  const [now] = useState(() => dayOf(new Date()));
  const today = day ?? now;
  const { village } = useSettings();
  const wanted = look ?? village;
  const season = seasonFor(today, wanted);
  useLayoutEffect(() => void (snow.value = Number(season === "winter")), [season]);
  return { season, party: wanted !== "plain" && isNewYear(today) && <NewYear /> };
}
