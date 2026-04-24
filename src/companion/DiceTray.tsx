import { useState } from "react";
import { sfx } from "../audio/audio";
import { Dice } from "../ui/Dice";
import { Button } from "../ui/Button";

const rollDie = () => (crypto.getRandomValues(new Uint32Array(1))[0]! % 6) + 1;

/** For tables that lost their dice. Food, cramps and mutations change how many you roll. */
export function DiceTray({ usual }: { usual: number }) {
  const [roll, setRoll] = useState<{ id: number; dice: number[] }>({ id: 0, dice: [] });
  const throwDice = (count: number) => {
    sfx.play("dice");
    setRoll({ id: roll.id + 1, dice: Array.from({ length: count }, rollDie) });
  };
  const total = roll.dice.reduce((sum, die) => sum + die, 0);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="flex gap-2">
        {[1, 2, 3].map((count) => (
          <Button key={count} variant={count === usual ? "primary" : "ghost"} onClick={() => throwDice(count)}>
            {count} {count === 1 ? "die" : "dice"}
          </Button>
        ))}
      </div>
      <output className="flex min-h-10 items-center gap-3">
        {total > 0 && (
          <>
            <Dice id={roll.id} dice={roll.dice} />
            <span className="text-2xl font-bold tabular-nums">
              {total} {total === 1 ? "step" : "steps"}
            </span>
          </>
        )}
      </output>
    </div>
  );
}
