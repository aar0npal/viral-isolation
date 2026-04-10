import type { GameView, LogEntry, Player, PlayerId } from "../engine";
import { isSurvivor } from "../engine";

type Moment =
  | "roll"
  | "key"
  | "item"
  | "empty"
  | "bitten"
  | "cured"
  | "block"
  | "escape"
  | "mutate"
  | "stuck"
  | "cramps";

const SURVIVOR_LINES: Record<Exclude<Moment, "mutate">, readonly string[]> = {
  roll: ["Quiet now.", "Stay close.", "Did you hear that?", "Keep moving.", "Not that way."],
  key: ["I have it!", "The keycard!", "We can leave!"],
  item: ["This will do.", "Mine now.", "Good find."],
  empty: ["Empty.", "Somebody was here before.", "Nothing. Of course."],
  bitten: ["It got me!", "No, no, no.", "I feel cold."],
  cured: ["I can breathe again.", "I owe you one."],
  block: ["Get back!", "Not today!", "Take that!"],
  escape: ["I am out!", "Do not look back!"],
  stuck: ["My leg!", "I am stuck!", "Watch your step!"],
  cramps: ["Cramp. Give me a minute.", "My calf!"],
};

const VIRAL_LINES: Partial<Record<Moment, readonly string[]>> = {
  roll: ["Hhhrr…", "Sniff… sniff…", "Fresh…", "Close…"],
  mutate: ["GRAAAH!", "Mooore…"],
  stuck: ["RAAGH!", "Grrr…"],
};

/** Who spoke, and at which moment. Most entries pass in silence. */
function momentOf(entry: LogEntry): { who: PlayerId; moment: Moment } | null {
  switch (entry.type) {
    case "roll":
      // Speaking on every roll would be noise.
      return entry.id % 3 === 0 ? { who: entry.player, moment: "roll" } : null;
    case "house":
      return {
        who: entry.player,
        moment: entry.found === "keycard" ? "key" : entry.found === "item" ? "item" : "empty",
      };
    case "item":
      return entry.item === "cure" && entry.target ? { who: entry.target, moment: "cured" } : null;
    case "block":
      return { who: entry.player, moment: "block" };
    case "infect":
      return { who: entry.player, moment: "bitten" };
    case "blocked":
      return { who: entry.player, moment: "stuck" };
    case "skill":
      return { who: entry.player, moment: "mutate" };
    case "escape":
      return { who: entry.player, moment: "escape" };
    case "event":
      return entry.event === "cramps" ? { who: entry.player, moment: "cramps" } : null;
    default:
      return null;
  }
}

/** The same entry always gives the same line, so every screen in a game reads the same. */
export function lineFor(entry: LogEntry, view: Pick<GameView, "players">): { who: Player; text: string } | null {
  const found = momentOf(entry);
  const who = found && view.players[found.who];
  if (!who) return null;
  // The infected only growl.
  const undead = !isSurvivor(who) || (who.infected && found.moment !== "bitten");
  const lines = undead ? VIRAL_LINES[found.moment] : found.moment !== "mutate" && SURVIVOR_LINES[found.moment];
  return lines ? { who, text: lines[entry.id % lines.length]! } : null;
}
