import { useEffect, useState } from "react";
import * as z from "zod";
import type { CompanionAction, CompanionGame } from "./companion";
import { companionReducer, companionSchema } from "./companion";

const KEY = "viral-isolation:companion";
const UNDO_LIMIT = 30;

const savedSchema = z.object({ game: companionSchema.nullable(), past: z.array(companionSchema).max(UNDO_LIMIT) });
type Saved = z.infer<typeof savedSchema>;

const EMPTY: Saved = { game: null, past: [] };

/** Bad or outdated saves start a new game instead of crashing the page. */
export function parseSaved(text: string | null): Saved {
  if (!text) return EMPTY;
  try {
    return savedSchema.parse(JSON.parse(text));
  } catch {
    return EMPTY;
  }
}

function load(): Saved {
  try {
    return parseSaved(localStorage.getItem(KEY));
  } catch {
    return EMPTY;
  }
}

/** The companion game, saved after every change, with undo. */
export function useCompanion() {
  const [saved, setSaved] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      // Storage may be full or blocked. The game still works, it just will not survive a reload.
    }
  }, [saved]);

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
