import type { GameState } from "../src/engine";
import { applyAction, createGame, hasWon, RuleError } from "../src/engine";
import { dailySetup } from "../src/session/daily";
import type { Move } from "../src/session/setup";

export interface Verdict {
  won: boolean;
  rounds: number;
}

/** Plays a daily game again to see how it ended. Null if somebody broke a rule or never finished. */
export function judge(day: string, moves: readonly Move[]): Verdict | null {
  const { seats, seed, rules } = dailySetup(day);
  const me = seats.find((seat) => !seat.bot)!.id;
  let state: GameState = createGame(seats, seed, rules);
  try {
    for (const { by, action } of moves) state = applyAction(state, by, action);
  } catch (error) {
    if (error instanceof RuleError) return null;
    throw error;
  }
  return state.phase.kind === "over" ? { won: hasWon(state, me), rounds: state.round } : null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Whether it is this day anywhere on Earth. */
export const isToday = (day: string, now: number) => day >= isoDay(now - DAY_MS) && day <= isoDay(now + DAY_MS);
