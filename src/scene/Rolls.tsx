import { useState } from "react";
import type { GameState } from "../engine";
import { DiceRoll } from "./Dice3D";

/** Shows the newest roll of this visit. A roll from before a reload stays in the past. */
export function Rolls({ state }: { state: GameState }) {
  const [since] = useState(() => state.log.at(-1)?.id ?? 0);
  const roll = state.log.findLast((entry) => entry.type === "roll");
  const start = "trail" in state.phase ? state.phase.trail[0] : undefined;
  if (!roll || roll.id <= since || !start) return null;
  return <DiceRoll key={roll.id} dice={roll.dice} node={start} />;
}
