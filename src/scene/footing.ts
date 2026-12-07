import type { SynthName } from "../audio/synth";
import { snow } from "./wind";

/** The two bridges and the platform at the exit. */
export const DECKS = new Set(["d7", "d8", "r2", "r3", "exit"]);

/** What a step onto this node sounds like. Snow does not lie on the bridges, because everybody walks there. */
export function footstep(node: string): SynthName {
  if (DECKS.has(node)) return "step-wood";
  return snow.value > 0 ? "step-snow" : "step";
}
