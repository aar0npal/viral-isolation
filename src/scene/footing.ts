import type { SynthName } from "../audio/synth";
import { snow } from "./wind";

/** Boards underfoot: the bridges and the exit of the village, then the skywalk and the pier of the park. */
export const DECKS = new Set(
  "d7 d8 r2 r3 exit Pk1 Pk2 Pk3 Pk4 Pk5 Ps1 Ps2 Ph8 Px2 Px3 Px4 Px5 Px6 Px7 Px8 Px9 Px10 Px11 Px12 Pexit".split(" "),
);

/** What a step onto this node sounds like. Snow does not lie on the bridges, because everybody walks there. */
export function footstep(node: string): SynthName {
  if (DECKS.has(node)) return "step-wood";
  return snow.value > 0 ? "step-snow" : "step";
}
