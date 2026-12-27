import type * as z from "zod";
import { MAX_SURVIVORS, MIN_SURVIVORS, STANDARD } from "../engine";
import { readStored, writeStored } from "../ui/storage";
import type { Setup } from "./setup";
import { setupSchema } from "./setup";

const KEY = "viral-isolation:cast";

/** Who played last time, so nobody has to type their name again. */
export const castSchema = setupSchema.pick({ seats: true, level: true, rules: true }).refine(isFullCast);
export type Cast = z.infer<typeof castSchema>;

/** Two to four survivors and one Viral. */
export function isFullCast({ seats }: Pick<Setup, "seats">): boolean {
  const survivors = seats.filter((seat) => seat.role === "survivor").length;
  return survivors >= MIN_SURVIVORS && survivors <= MAX_SURVIVORS && seats.length === survivors + 1;
}

export const loadCast = () => readStored(KEY, castSchema);
/** A new village for the same people. */
export const newGame = (cast: Cast): Setup => ({
  ...cast,
  rules: { ...STANDARD, ...cast.rules },
  seed: crypto.getRandomValues(new Uint32Array(1))[0]!,
});

export const saveCast = (cast: Cast) => writeStored(KEY, cast);
