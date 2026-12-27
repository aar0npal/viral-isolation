import type { GameView, LogEntry } from "../engine";
import type { GameRecord } from "./record";

/** What may happen in a round, the loudest first. */
const SQUARES: readonly [square: string, happened: (entry: LogEntry) => boolean][] = [
  ["🟦", (entry) => entry.type === "escape"],
  ["⬛", (entry) => entry.type === "kill"],
  ["🟥", (entry) => entry.type === "infect"],
  ["🟨", (entry) => entry.type === "house" && entry.found === "keycard"],
  [
    "🟩",
    (entry) => (entry.type === "item" && entry.item === "cure") || (entry.type === "house" && entry.found === "cure"),
  ],
];
const QUIET = "⬜";

/** One square for each round, so friends can compare games without giving anything away. */
export function squaresOf({ log, round }: Pick<GameView, "log" | "round">): string {
  const rounds = Map.groupBy(log, (entry) => entry.round);
  return Array.from({ length: round }, (_, i) => {
    const entries = rounds.get(i + 1) ?? [];
    return SQUARES.find(([, happened]) => entries.some(happened))?.[0] ?? QUIET;
  }).join("");
}

const count = (rounds: number) => `${rounds} ${rounds === 1 ? "round" : "rounds"}`;

export function sentence({ role, won, rounds }: Pick<GameRecord[number], "role" | "won" | "rounds">): string {
  const time = count(rounds);
  if (role === "viral") return won ? `You overran the village in ${time}.` : `They got away after ${time}.`;
  return won ? `You escaped in ${time}.` : `The Viral stopped you after ${time}.`;
}

/** The same in the words of the one who shares it. */
export function brag(game: GameRecord[number], title = "Viral Isolation"): string {
  const { role, won, rounds, squares } = game;
  const time = count(rounds);
  const text =
    role === "viral"
      ? won
        ? `I overran the village in ${time}.`
        : `They got away from me after ${time}.`
      : won
        ? `I escaped in ${time}.`
        : `The Viral stopped me after ${time}.`;
  return [title, text, squares].filter(Boolean).join("\n");
}
