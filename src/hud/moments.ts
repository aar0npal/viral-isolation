import type { GameView, LogEntry, PlayerId } from "../engine";
import type { IconName } from "../ui/Icon";

export interface Moment {
  id: number;
  round: number;
  icon: IconName;
  tone: "good" | "bad" | "plain";
  entry: LogEntry;
}

/** Which log entries mark a player's row, and how. */
function mark(entry: LogEntry): { who: PlayerId; icon: IconName; tone: Moment["tone"] } | null {
  switch (entry.type) {
    case "infect":
      return { who: entry.player, icon: "skull", tone: "bad" };
    case "kill":
      return { who: entry.player, icon: "cross", tone: "bad" };
    case "escape":
      return { who: entry.player, icon: "door", tone: "good" };
    case "house":
      if (entry.found === "cure") return { who: entry.player, icon: "heart", tone: "good" };
      return entry.found === "keycard" ? { who: entry.player, icon: "card", tone: "good" } : null;
    case "item":
      return entry.item === "cure" && entry.target ? { who: entry.target, icon: "heart", tone: "good" } : null;
    case "block":
      return { who: entry.player, icon: "bat", tone: "plain" };
    case "skill":
      return { who: entry.player, icon: "dna", tone: "plain" };
    default:
      return null;
  }
}

/** The moments that decided a game, for each player in turn order. */
export function timeline(view: Pick<GameView, "log" | "order">): { id: PlayerId; moments: Moment[] }[] {
  const marks = view.log.flatMap((entry) => {
    const found = mark(entry);
    return found ? [{ ...found, id: entry.id, round: entry.round, entry }] : [];
  });
  return view.order.map((id) => ({
    id,
    moments: marks.filter(({ who }) => who === id).map(({ who: _, ...moment }) => moment),
  }));
}

/** Fewer dice than this say nothing about luck. */
const ENOUGH_DICE = 6;

/** Who rolled best, and what a die was worth to them on average. 3.5 is fair. */
export function luckiest(view: Pick<GameView, "log">): { id: PlayerId; average: number } | null {
  const rolls = view.log.filter((entry) => entry.type === "roll");
  const players = [...Map.groupBy(rolls, (entry) => entry.player)].flatMap(([id, mine]) => {
    const dice = mine.flatMap((entry) => entry.dice);
    return dice.length < ENOUGH_DICE ? [] : [{ id, average: dice.reduce((sum, die) => sum + die, 0) / dice.length }];
  });
  return players.toSorted((a, b) => b.average - a.average)[0] ?? null;
}
