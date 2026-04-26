import type { NodeId } from "../board/board";
import { currentPlayer, viral, viralDice } from "./queries";
import { viralStepsTo } from "./threat";
import type { GameState } from "./types";

/** Chance that `count` dice add up to at least `goal`. */
export function chanceToRoll(goal: number, count: number): number {
  // ways[n] is how many throws add up to n.
  let ways = [1];
  for (let die = 0; die < count; die++) {
    const next = Array.from({ length: ways.length + 6 }, () => 0);
    ways.forEach((amount, sum) => {
      for (let face = 1; face <= 6; face++) next[sum + face]! += amount;
    });
    ways = next;
  }
  return ways.slice(Math.max(0, goal)).reduce((sum, amount) => sum + amount, 0) / 6 ** count;
}

/** Chance that the Viral's next roll reaches `node`. Counts the roll it is walking on now, if there is one. */
export function chanceOfVisit(state: GameState, node: NodeId): number {
  const steps = viralStepsTo(state, node);
  if (steps === null) return 0;
  const hunter = viral(state);
  if (state.phase.kind === "moving" && currentPlayer(state).id === hunter.id) return steps <= state.phase.steps ? 1 : 0;
  // Rain halves every roll, rounded down, so the dice must show twice as much.
  return chanceToRoll(state.rain && steps > 1 ? steps * 2 : steps, viralDice(hunter));
}
