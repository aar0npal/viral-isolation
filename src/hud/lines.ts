import type { GameView, LogEntry, Player, PlayerId } from "../engine";
import { isActive, isSurvivor } from "../engine";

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

const WITNESS_LINES: Partial<Record<LogEntry["type"], readonly string[]>> = {
  infect: ["{name}, no!", "It bit {name}!", "Hold on, {name}!"],
  kill: ["{name}…", "We have to go. Now.", "Not {name}!"],
  escape: ["Wait for us, {name}!", "Go, {name}, go!", "One out!"],
  block: ["Nice swing, {name}!", "Hit it again!"],
};

/** What a healthy friend calls out when something happens to somebody else. */
export function witnessFor(entry: LogEntry, view: Pick<GameView, "players" | "order">) {
  const lines = WITNESS_LINES[entry.type];
  if (!lines || !("player" in entry)) return null;
  const friends = view.order
    .map((id) => view.players[id]!)
    .filter((player) => player.id !== entry.player && isSurvivor(player) && isActive(player) && !player.infected);
  const who = friends[entry.id % Math.max(1, friends.length)];
  if (!who) return null;
  return { who, text: lines[entry.id % lines.length]!.replace("{name}", view.players[entry.player]!.name) };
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
