import type { GameView } from "../engine";
import type { Roll } from "./useRoll";

/** The sum pops up under the dice once they lie still. */
export function RollTotal({ roll, view }: { roll: Roll; view: GameView }) {
  const total = roll.dice.reduce((sum, die) => sum + die, 0);
  const mine = roll.player === view.viewer;
  return (
    <output
      className={`animate-total pointer-events-none absolute inset-x-0 text-center ${mine ? "top-[52%]" : "top-[34%]"}`}
    >
      <span className="sr-only">
        {view.players[roll.player]!.name} rolled {roll.dice.join(" and ")}.
      </span>
      <strong
        className={`font-title text-gate block leading-none tabular-nums [text-shadow:0_4px_0_#000,0_0_12px_#000] ${mine ? "text-7xl sm:text-8xl" : "text-5xl"}`}
      >
        {roll.steps}
      </strong>
      <span className="text-2xl font-bold [text-shadow:0_2px_0_#000,0_0_8px_#000]">
        {roll.steps === 1 ? "step" : "steps"}
        {roll.steps !== total && ` instead of ${total}`}
      </span>
    </output>
  );
}
