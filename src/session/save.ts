import * as z from "zod";
import type { Move } from "./local";
import { actionSchema } from "./protocol";

const KEY = "viral-isolation:game";

export const setupSchema = z.object({
  seed: z.number(),
  level: z.enum(["relaxed", "sharp"]),
  seats: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      role: z.enum(["survivor", "viral"]),
      look: z.number(),
      bot: z.boolean(),
    }),
  ),
});
export type Setup = z.infer<typeof setupSchema>;

const savedSchema = setupSchema.extend({ moves: z.array(z.object({ by: z.string(), action: actionSchema })) });
export type SavedGame = z.infer<typeof savedSchema>;

/** Null when there is no save, or when it is damaged. */
export function parseGame(text: string | null): SavedGame | null {
  if (!text) return null;
  try {
    return savedSchema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

export function loadGame(): SavedGame | null {
  try {
    return parseGame(localStorage.getItem(KEY));
  } catch {
    // Private windows may refuse storage.
    return null;
  }
}

/** Keeps one game. It stores the moves, not the board, so a save can never hold an impossible position. */
export function saveGame(setup: Setup, moves: readonly Move[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...setup, moves }));
  } catch {
    // Storage may be full or blocked. The game goes on, it just cannot be continued later.
  }
}

export function forgetGame() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored either.
  }
}
