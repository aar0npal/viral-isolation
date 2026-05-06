import { DICE, useSettings } from "./settings";

/** Pip positions on a 3×3 grid, by face value. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

interface DiceProps {
  /** Changes with every throw, so the same numbers tumble again. */
  id: number;
  dice: readonly number[];
  /** Shown when rain or a card made the steps differ from the pips. */
  steps?: number;
}

export function Dice({ id, dice, steps }: DiceProps) {
  const { body, pip } = DICE[useSettings().dice];
  const total = dice.reduce((sum, die) => sum + die, 0);
  return (
    <div className="flex items-center gap-2">
      <span className="sr-only">Rolled {dice.join(", ")}</span>
      {dice.map((die, i) => (
        <span
          // Dice in a roll never reorder, so position is their identity. The id restarts the tumble.
          // oxlint-disable-next-line react/no-array-index-key
          key={`${id}-${i}`}
          style={{ animationDelay: `${i * 70}ms`, backgroundColor: body, color: pip }}
          className="animate-tumble shadow-ink grid size-10 grid-cols-3 rounded-md border-2 border-black p-1"
        >
          {CELLS.map((cell) => (
            <span
              key={cell}
              className={`m-auto size-1.75 rounded-full ${PIPS[die]!.includes(cell) ? "bg-current" : ""}`}
            />
          ))}
        </span>
      ))}
      {steps !== undefined && steps !== total && (
        <span className="text-gate text-2xl font-bold tabular-nums">= {steps}</span>
      )}
    </div>
  );
}
