import { useEffect, useState } from "react";
import * as z from "zod";
import { readStored, writeStored } from "../ui/storage";
import type { CompanionAction, CompanionGame } from "./companion";
import { companionReducer, companionSchema } from "./companion";

const KEY = "viral-isolation:companion";
const UNDO_LIMIT = 30;

export const savedSchema = z.object({
  game: companionSchema.nullable(),
  past: z.array(companionSchema).max(UNDO_LIMIT),
});
type Saved = z.infer<typeof savedSchema>;

const EMPTY: Saved = { game: null, past: [] };

/** The companion game, saved after every change, with undo. */
export function useCompanion() {
  const [saved, setSaved] = useState(() => readStored(KEY, savedSchema) ?? EMPTY);

  useEffect(() => void writeStored(KEY, saved), [saved]);

  return {
    game: saved.game,
    canUndo: saved.past.length > 0,
    setGame: (game: CompanionGame | null) => setSaved({ game, past: [] }),
    undo: () => setSaved(({ game, past }) => ({ game: past.at(-1) ?? game, past: past.slice(0, -1) })),
    /** Returns the new state so the caller can play a sound for it. */
    act(action: CompanionAction): CompanionGame | null {
      if (!saved.game) return null;
      const next = companionReducer(saved.game, action);
      if (next === saved.game) return next;
      setSaved({ game: next, past: [...saved.past, saved.game].slice(-UNDO_LIMIT) });
      return next;
    },
  };
}
