/** Anything holding the generator's position. Keeping it in game state makes every match replayable. */
export interface RngHolder {
  rng: number;
}

/** mulberry32: tiny, fast, and good enough for dice. Returns [0, 1). */
export function random(holder: RngHolder): number {
  holder.rng = (holder.rng + 0x6d2b79f5) | 0;
  let t = holder.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const randomInt = (holder: RngHolder, min: number, max: number) =>
  min + Math.floor(random(holder) * (max - min + 1));

export const rollDie = (holder: RngHolder) => randomInt(holder, 1, 6);

/** Fisher–Yates. Returns a new array. */
export function shuffle<T>(holder: RngHolder, items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(holder, 0, i);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Picks one entry of a table whose `chance` values add up to 1. */
export function pickWeighted<T extends { chance: number }>(holder: RngHolder, table: readonly T[]): T {
  let left = random(holder);
  for (const row of table) {
    left -= row.chance;
    if (left < 0) return row;
  }
  return table[table.length - 1]!;
}
