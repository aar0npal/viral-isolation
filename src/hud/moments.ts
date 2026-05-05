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
