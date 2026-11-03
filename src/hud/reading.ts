import type { GameState, LogEntry } from "../engine";
import { describe, explain } from "../ui/describe";
import type { Settings } from "../ui/settings";

const SHORTEST = 1900;
const LONGEST = 6500;
/** A calm reader needs about this long for one letter. */
const PER_LETTER = 48;
const START = 900;
const PATIENCE: Record<Settings["speed"], number> = { calm: 1.5, normal: 1, fast: 0.65 };

/** How long a message stays, so that everybody can read it to the end. */
export function readingTime(entry: LogEntry, state: Pick<GameState, "players">, speed: Settings["speed"]) {
  const letters = describe(entry, state).length + (explain(entry)?.length ?? 0);
  return Math.min(LONGEST, Math.max(SHORTEST, (START + letters * PER_LETTER) * PATIENCE[speed]));
}
