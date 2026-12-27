import type { MapId } from "../board/board";
import type { Seat } from "../engine";
import { STANDARD } from "../engine";
import { random, randomInt, shuffle } from "../engine/rng";
import { LOOKS as LOOK_COUNT } from "./protocol";
import type { Setup } from "./setup";

const NAMES = ["Mara", "Theo", "Ines", "Cole", "Vera", "Otto", "Lida", "Bram"];
const LOOKS = [1, 2, 3, 4, 5, 6, 7, 8];
const SUNDAY = 0;
/** From this day the daily game moves between the boards. Earlier days stay as people played them. */
const TRAVELS_FROM = "2026-12-28";
/** From this day the infected search houses in the daily game. */
const SCAVENGES_FROM = "2026-12-29";

const pad = (n: number) => String(n).padStart(2, "0");

/** A calendar day in the player's own time zone, such as "2026-04-09". */
export function dayOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Noon, so that no change of clocks can move it to another day. */
export const dateOf = (day: string) => new Date(`${day}T12:00:00`);

export function daysBefore(day: string, count: number): string {
  const date = dateOf(day);
  date.setDate(date.getDate() - count);
  return dayOf(date);
}

/** Whole minutes until the next daily game, on the player's own clock. */
export function minutesLeft(now: Date): number {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.ceil((midnight.getTime() - now.getTime()) / 60_000);
}

/** Every day of the month that `day` is in. */
export function monthOf(day: string): string[] {
  const [year, month] = [Number(day.slice(0, 4)), Number(day.slice(5, 7))];
  const last = new Date(year, month, 0).getDate();
  return Array.from({ length: last }, (_, i) => `${day.slice(0, 8)}${pad(i + 1)}`);
}

/** Every second day is spent at the other board, so both get Sundays. */
function mapFor(day: string): MapId {
  if (day < TRAVELS_FROM) return "village";
  const days = Math.round((Date.parse(day) - Date.parse(TRAVELS_FROM)) / 86_400_000);
  return days % 2 === 0 ? "pier" : "village";
}

/** The same game for everyone on the same day. On Sundays you are the Viral. */
export function dailySetup(day: string): Setup {
  const rng = { rng: Number(day.replaceAll("-", "")) };
  // The first numbers of close seeds are alike.
  for (let i = 0; i < 5; i++) random(rng);
  const hunting = dateOf(day).getDay() === SUNDAY;
  const [names, looks] = [shuffle(rng, NAMES), shuffle(rng, LOOKS)];
  const survivors = Array.from({ length: randomInt(rng, 2, 4) }, (_, i): Seat => ({
    id: `s${i + 1}`,
    name: names[i]!,
    role: "survivor",
    look: looks[i]!,
    bot: hunting || i > 0,
  }));
  const viral: Seat = {
    id: "viral",
    name: "The Viral",
    role: "viral",
    look: randomInt(rng, 1, LOOK_COUNT.viral),
    bot: !hunting,
  };
  return {
    seats: [...survivors, viral],
    seed: randomInt(rng, 1, 2 ** 31),
    level: "sharp",
    rules: { ...(day >= SCAVENGES_FROM && STANDARD), map: mapFor(day) },
    daily: day,
  };
}

interface Played {
  daily?: string | undefined;
}

/** Only the first try of a day counts. */
export const dailyResult = <T extends Played>(record: readonly T[], day: string): T | null =>
  record.find((game) => game.daily === day) ?? null;

/** Days in a row with a finished daily game. Today only adds to it, so an unplayed morning breaks nothing. */
export function dailyStreak(record: readonly Played[], today: string): number {
  const played = new Set(record.map((game) => game.daily));
  let count = played.has(today) ? 1 : 0;
  for (let back = 1; played.has(daysBefore(today, back)); back++) count++;
  return count;
}
