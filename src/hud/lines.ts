import type { Find, GameView, LogEntry, Player, PlayerId } from "../engine";
import { isActive, isSurvivor } from "../engine";

type Moment =
  | "roll"
  | "key"
  | "item"
  | "empty"
  | "bitten"
  | "cured"
  | "healed"
  | "sniff"
  | "summon"
  | "swap"
  | "thanks"
  | "entrusted"
  | "block"
  | "escape"
  | "mutate"
  | "stuck"
  | "cramps";

const SURVIVOR_LINES: Record<Exclude<Moment, "mutate" | "sniff">, readonly string[]> = {
  roll: ["Quiet now.", "Stay close.", "Did you hear that?", "Keep moving.", "Not that way."],
  key: ["I have it!", "The keycard!", "We can leave!"],
  item: ["This will do.", "Mine now.", "Good find."],
  empty: ["Empty.", "Somebody was here before.", "Nothing. Of course."],
  bitten: ["It got me!", "No, no, no.", "I feel cold."],
  healed: ["A cure! I can breathe again.", "I am myself again!", "It was on the shelf all along!"],
  cured: ["I can breathe again.", "I owe you one."],
  summon: ["To me, {name}!", "I have you, {name}!", "Over here, {name}!"],
  swap: ["Trade you, {name}!", "Sorry, {name}. I need that spot!", "Blink, {name}!"],
  thanks: ["Thank you, {name}!", "For me? Thanks, {name}!", "I owe you, {name}."],
  entrusted: [
    "I will open the exit!",
    "Leave the gate to me!",
    "Got it. Meet me at the exit!",
    "I will get us all out.",
    "The exit. On my way!",
    "Trust me, {name}. I will open it.",
  ],
  block: ["Get back!", "Not today!", "Take that!"],
  escape: ["I am out!", "Do not look back!"],
  stuck: ["My leg!", "I am stuck!", "Watch your step!"],
  cramps: ["Cramp. Give me a minute.", "My calf!"],
};

/** What a bot says on its way while a friend is infected. */
const CARING_LINES = [
  "Hold on, {name}. I am coming.",
  "Nobody leaves without {name}.",
  "Stay with me, {name}.",
  "There has to be a cure here.",
  "I will not run. Not without {name}.",
];

/** What a bot with the keycard says while the gate is still shut. */
const KEY_LINES = [
  "To the exit! Follow me!",
  "One card gets us all out.",
  "Stay close. I will open the gate.",
  "Almost there. Keep up!",
];

const VIRAL_LINES: Partial<Record<Moment, readonly string[]>> = {
  roll: ["Hhhrr…", "Sniff… sniff…", "Fresh…", "Close…"],
  sniff: ["Sniff… it comes…", "Sniff… I smell it…", "Sniff… run…"],
  mutate: ["GRAAAH!", "Mooore…"],
  stuck: ["RAAGH!", "Grrr…"],
};

const FIND_MOMENTS: Record<Find, Moment> = { keycard: "key", item: "item", nothing: "empty", cure: "healed" };

/** Who spoke, and at which moment. Most entries pass in silence. */
function momentOf(entry: LogEntry): { who: PlayerId; moment: Moment; to?: PlayerId } | null {
  switch (entry.type) {
    case "roll":
      // Speaking on every roll would be noise.
      return entry.id % 3 === 0 ? { who: entry.player, moment: "roll" } : null;
    case "house":
      return {
        who: entry.player,
        moment: FIND_MOMENTS[entry.found],
      };
    case "sniff":
      return { who: entry.player, moment: "sniff" };
    case "item":
      if (!entry.target) return null;
      if (entry.item === "summoner") return { who: entry.player, moment: "summon", to: entry.target };
      if (entry.item === "swapper") return { who: entry.player, moment: "swap", to: entry.target };
      return entry.item === "cure" ? { who: entry.target, moment: "cured" } : null;
    case "give":
      return { who: entry.target, moment: entry.what === "keycard" ? "entrusted" : "thanks", to: entry.player };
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

/** The infected friend a healthy bot worries about. People come before other bots. */
function worryOf(who: Player, players: GameView["players"]): Player | undefined {
  if (!who.bot || !isSurvivor(who) || who.infected) return undefined;
  const sick = Object.values(players).filter((other) => isSurvivor(other) && isActive(other) && other.infected);
  return sick.find((other) => !other.bot) ?? sick[0];
}

/** Whether a bot is on its way to open the gate for everybody. Whoever leaves first opens it. */
const carriesTheKey = (who: Player, players: GameView["players"]) =>
  who.bot &&
  isSurvivor(who) &&
  who.keycards > 0 &&
  !Object.values(players).some((other) => isSurvivor(other) && other.escaped);

/** The same entry always gives the same line, so every screen in a game reads the same. */
export function lineFor(entry: LogEntry, view: Pick<GameView, "players">): { who: Player; text: string } | null {
  const found = momentOf(entry);
  const who = found && view.players[found.who];
  if (!who) return null;
  // Nobody makes promises for a person.
  const moment = found.moment === "entrusted" && !who.bot ? "thanks" : found.moment;
  const worry = moment === "roll" ? worryOf(who, view.players) : undefined;
  // The infected only growl.
  const undead = !isSurvivor(who) || (who.infected && moment !== "bitten");
  const own = undead ? VIRAL_LINES[moment] : moment !== "mutate" && moment !== "sniff" && SURVIVOR_LINES[moment];
  const leading = moment === "roll" && !undead && carriesTheKey(who, view.players);
  const lines = worry ? CARING_LINES : leading ? KEY_LINES : own;
  if (!lines) return null;
  const named = worry ?? (found.to ? view.players[found.to] : undefined);
  return { who, text: lines[entry.id % lines.length]!.replace("{name}", named?.name ?? "") };
}
