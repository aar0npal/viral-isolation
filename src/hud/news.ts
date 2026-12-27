import type { LogEntry } from "../engine";

/** What the interface shows in other ways already. */
const QUIET: ReadonlySet<LogEntry["type"]> = new Set(["round", "turn", "roll", "over"]);
export const isNews = (entry: LogEntry) => !QUIET.has(entry.type);

/** The id of the turn this player finished last, so the log can mark what they missed. */
export function lastSeen(log: readonly LogEntry[], me: string): number {
  const turns = log.filter((entry) => entry.type === "turn");
  const mine = turns.findLastIndex((entry, i) => entry.player === me && i < turns.length - 1);
  return turns[mine + 1]?.id ?? 0;
}

/** The newest on top, in every round and between them. */
export function byRound(log: readonly LogEntry[]): { round: number; entries: LogEntry[] }[] {
  const shown = log.filter((entry) => entry.type !== "round" && entry.type !== "turn");
  return [...Map.groupBy(shown, (entry) => entry.round)]
    .map(([round, entries]) => ({ round, entries: entries.toReversed() }))
    .toSorted((a, b) => b.round - a.round);
}
