import type { GameState, LogEntry, ObstacleKind } from "../engine";
import { EVENT_INFO, ITEMS, SKILLS } from "../engine";

const OBSTACLE_NAMES: Record<ObstacleKind, string> = {
  trap: "a bear trap",
  vomit: "a pool of vomit",
  boulder: "a boulder",
  tree: "a fallen tree",
};

const itemName = (item: keyof typeof ITEMS | "keycard") => (item === "keycard" ? "Keycard" : ITEMS[item].name);

/** What an entry means for the game, for the ones that need it. */
export function explain(entry: LogEntry): string | null {
  switch (entry.type) {
    case "event":
      return EVENT_INFO[entry.event].text;
    case "skill":
      return SKILLS[entry.skill].effect;
    case "item":
      return ITEMS[entry.item].effect;
    case "give":
      return entry.what === "keycard" ? "One keycard opens the gate for everybody." : null;
    case "sniff":
      return "Every survivor now knows how far it goes next.";
    case "house":
      return entry.found === "cure" ? "A cure on the shelf works at once." : null;
    case "infect":
      return "They roll one die and cannot leave, until somebody cures them.";
    case "blocked":
      return entry.tanked ? null : "The walk ends here.";
    default:
      return null;
  }
}

/** One plain sentence per log entry, for the feed and for screen readers. */
export function describe(entry: LogEntry, state: Pick<GameState, "players">): string {
  const name = (id: string) => state.players[id]?.name ?? "Someone";
  switch (entry.type) {
    case "round":
      return `Round ${entry.round}`;
    case "turn":
      return `${name(entry.player)}'s turn`;
    case "roll":
      return `${name(entry.player)} rolled ${entry.dice.join(" + ")} and moves ${entry.steps}`;
    case "event":
      return `${EVENT_INFO[entry.event].name}: ${name(entry.player)}`;
    case "house":
      if (entry.found === "nothing") return `${name(entry.player)} searched house ${entry.house}. Empty.`;
      if (entry.found === "cure")
        return `${name(entry.player)} found a cure in house ${entry.house} and is healthy again`;
      return `${name(entry.player)} found ${entry.found === "keycard" ? "a keycard" : "an item"} in house ${entry.house}`;
    case "sniff":
      return `${name(entry.player)} sniffed out the Viral`;
    case "item":
      return `${name(entry.player)} used ${itemName(entry.item)}${entry.target ? ` on ${name(entry.target)}` : ""}`;
    case "give":
      return `${name(entry.player)} gave ${entry.what === "keycard" ? "the keycard" : itemName(entry.what)} to ${name(entry.target)}`;
    case "block":
      return entry.tanked
        ? `${name(entry.player)} swung a ${itemName(entry.item)}, but the Viral shrugged it off`
        : `${name(entry.player)} hit the Viral with a ${itemName(entry.item)}`;
    case "infect":
      return `${name(entry.player)} was infected by ${entry.by === "bite" ? "a bite" : "vomit"}`;
    case "kill":
      return `${name(entry.player)} was killed`;
    case "blocked":
      return `${name(entry.player)} ${entry.tanked ? "smashed through" : "was stopped by"} ${OBSTACLE_NAMES[entry.obstacle]}`;
    case "skill":
      return `${name(entry.player)} learned ${SKILLS[entry.skill].name}`;
    case "escape":
      return `${name(entry.player)} escaped`;
    case "announce":
      return `Keycards: ${entry.houses.map((h) => `${name(h.player)}, house ${h.house}`).join("; ")}`;
    case "over":
      return entry.winner === "viral" ? "The Viral wins" : "The survivors win";
  }
}
