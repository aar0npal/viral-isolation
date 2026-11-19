import type { GameView, LogEntry, PlayerId } from "../engine";
import type { IconName } from "../ui/Icon";

interface Award {
  title: string;
  icon: IconName;
  /** What it takes, after the number: "5 houses searched". */
  unit: [one: string, many: string];
  /** The fewest that deserve a mention. */
  least: number;
  points: (entry: LogEntry) => { who: PlayerId; worth: number } | null;
}

const one = (who: PlayerId) => ({ who, worth: 1 });

const AWARDS: readonly Award[] = [
  {
    title: "Explorer",
    icon: "house",
    unit: ["house searched", "houses searched"],
    least: 3,
    points: (entry) => (entry.type === "house" ? one(entry.player) : null),
  },
  {
    title: "Longest legs",
    icon: "route",
    unit: ["step rolled", "steps rolled"],
    least: 20,
    points: (entry) => (entry.type === "roll" ? { who: entry.player, worth: entry.steps } : null),
  },
  {
    title: "Batter",
    icon: "bat",
    unit: ["bite blocked", "bites blocked"],
    least: 1,
    points: (entry) => (entry.type === "block" && !entry.tanked ? one(entry.player) : null),
  },
  {
    title: "Good heart",
    icon: "heart",
    unit: ["gift or cure", "gifts and cures"],
    least: 1,
    points: (entry) =>
      entry.type === "give" || (entry.type === "item" && entry.item === "cure" && entry.target)
        ? one(entry.player)
        : null,
  },
  {
    title: "Trouble magnet",
    icon: "bolt",
    unit: ["random event", "random events"],
    least: 2,
    points: (entry) => (entry.type === "event" ? one(entry.player) : null),
  },
];

export interface Won {
  title: string;
  icon: IconName;
  who: PlayerId;
  reason: string;
}

/** Small prizes for whoever did something most. A tie wins nothing. */
export function awards({ log }: Pick<GameView, "log">): Won[] {
  return AWARDS.flatMap(({ title, icon, unit, least, points }) => {
    const totals = new Map<PlayerId, number>();
    for (const { who, worth } of log.flatMap((entry) => points(entry) ?? []))
      totals.set(who, (totals.get(who) ?? 0) + worth);
    const [first, second] = [...totals].toSorted(([, a], [, b]) => b - a);
    if (!first || first[1] < least || first[1] === second?.[1]) return [];
    const [who, total] = first;
    return [{ title, icon, who, reason: `${total} ${unit[total === 1 ? 0 : 1]}` }];
  });
}
