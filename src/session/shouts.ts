/** What a player can call out during an online game. Fixed words, so nobody has to read insults. */
export const SHOUTS = {
  help: "Help!",
  run: "Run!",
  wait: "Wait for me!",
  here: "Over here!",
  mine: "I have a key!",
  nice: "Nice one!",
  thanks: "Thank you!",
  oops: "Oops.",
} as const;

export type ShoutId = keyof typeof SHOUTS;
export const SHOUT_IDS = Object.keys(SHOUTS) as [ShoutId, ...ShoutId[]];

/** Somebody has to catch their breath this long. */
export const SHOUT_REST_MS = 1500;

/** Words hang in the air this long. */
export const SHOUT_LASTS_MS = 2200;

export interface Shout {
  /** Counts up, so the same words can be shown again. */
  id: number;
  who: string;
  text: string;
}
