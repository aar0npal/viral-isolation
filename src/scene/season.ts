import { dateOf } from "../session/daily";
import type { Settings } from "../ui/settings";

export type Season = "winter" | "pumpkins" | null;

/** The last evening of the year and the first day of the next. */
export const isNewYear = (day: string) => day.endsWith("-12-31") || day.endsWith("-01-01");

/** What the calendar brings to the village: snow in December, pumpkins in the last week of October. */
export function seasonOn(day: string): Season {
  const [month, date] = [dateOf(day).getMonth() + 1, dateOf(day).getDate()];
  if (month === 12 || (month === 1 && date <= 6)) return "winter";
  if ((month === 10 && date >= 24) || (month === 11 && date <= 2)) return "pumpkins";
  return null;
}

/** The season to show: the player's choice, or else what the calendar says. */
export function seasonFor(day: string, village: Settings["village"]): Season {
  if (village === "date") return seasonOn(day);
  return village === "plain" ? null : village;
}
