import type { GameView, LogEntry } from "../engine";

/** News first, small talk last. Anything not listed is not worth a line. */
const WORTH: Partial<Record<LogEntry["type"], number>> = {
  kill: 6,
  infect: 6,
  escape: 5,
  skill: 4,
  house: 3,
  block: 3,
  event: 2,
  item: 1,
  give: 1,
};
const LINES = 4;

/** What the others did since this player's last turn: the most important lines, in the order they happened. */
export function recap(view: GameView, me: string): LogEntry[] {
  const turns = view.log.filter((entry) => entry.type === "turn");
  const [mine, now] = turns.filter((entry) => entry.player === me).slice(-2);
  if (!mine || !now) return [];
  const others = view.log.filter(
    (entry) =>
      entry.id > mine.id &&
      entry.id < now.id &&
      entry.type in WORTH &&
      "player" in entry &&
      !(entry.player === me && entry.type !== "infect") &&
      !(entry.type === "house" && entry.found === "nothing"),
  );
  const best = others.toSorted((a, b) => WORTH[b.type]! - WORTH[a.type]!).slice(0, LINES);
  return best.toSorted((a, b) => a.id - b.id);
}
