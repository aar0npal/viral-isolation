import type { PlayerId } from "../src/engine";

/** The time somebody has for their next move. */
export interface Clock {
  who: PlayerId;
  /** When a bot steps in. Null once it has, until they move themselves or their turn ends. */
  at: number | null;
}

/** Keeps a running clock for the same person, and starts a new one for anybody else. */
export function wind(clock: Clock | null, who: PlayerId | undefined, limit: number, now: number): Clock | null {
  if (who === undefined || limit === 0) return null;
  return clock?.who === who ? clock : { who, at: now + limit * 1000 };
}

/** Hands the turn of somebody who ran out of time to a bot. */
export const ring = (clock: Clock | null, now: number): Clock | null =>
  clock?.at != null && clock.at <= now ? { ...clock, at: null } : clock;
