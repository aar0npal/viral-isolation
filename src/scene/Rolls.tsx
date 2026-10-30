import { useState } from "react";
import type { GameView } from "../engine";
import { DiceRoll } from "./Dice3D";

/** Shows the newest roll of this visit. A roll from before a reload stays in the past. */
export function Rolls({ view }: { view: GameView }) {
  const [since] = useState(() => view.log.at(-1)?.id ?? 0);
  const roll = view.log.findLast((entry) => entry.type === "roll");
  if (!roll || roll.id <= since) return null;
  return <DiceRoll key={roll.id} dice={roll.dice} mine={roll.player === view.viewer} />;
}
