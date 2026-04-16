import type * as z from "zod";
import { MAX_SURVIVORS, MIN_SURVIVORS } from "../engine";
import { readStored, writeStored } from "../ui/storage";
import { setupSchema } from "./save";

const KEY = "viral-isolation:cast";

/** Who played last time, so nobody has to type their name again. */
export const castSchema = setupSchema.pick({ seats: true, level: true }).refine(({ seats }) => {
  const survivors = seats.filter((seat) => seat.role === "survivor").length;
  return survivors >= MIN_SURVIVORS && survivors <= MAX_SURVIVORS && seats.length === survivors + 1;
});
export type Cast = z.infer<typeof castSchema>;

export const loadCast = () => readStored(KEY, castSchema);
export const saveCast = (cast: Cast) => writeStored(KEY, cast);
