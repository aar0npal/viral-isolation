import type { GameView, LogEntry, Survivor, Viral } from "../engine";
import { isSurvivor, SKILL_IDS, survivors } from "../engine";
import type { IconName } from "../ui/Icon";

interface Medal<P> {
  id: string;
  name: string;
  about: string;
  icon: IconName;
  earned: (me: P, view: GameView) => boolean;
}

const entries = <T extends LogEntry["type"]>(view: GameView, type: T) =>
  view.log.filter((entry): entry is LogEntry & { type: T } => entry.type === type);

const bitten = (me: Survivor, view: GameView) => entries(view, "infect").some((entry) => entry.player === me.id);

/** Both medals for speed ask for a game this short. */
const FAST = 8;

const SURVIVOR_MEDALS: Medal<Survivor>[] = [
  {
    id: "clean",
    name: "Not a scratch",
    about: "Escape without being infected once.",
    icon: "shield",
    earned: (me, view) => me.escaped && !bitten(me, view),
  },
  {
    id: "back",
    name: "Back from the dead",
    about: "Get cured, then escape.",
    icon: "heart",
    earned: (me, view) => me.escaped && bitten(me, view),
  },
  {
    id: "runner",
    name: "Out by dinner",
    about: `Escape by round ${FAST}.`,
    icon: "bolt",
    earned: (me, view) => entries(view, "escape").some((entry) => entry.player === me.id && entry.round <= FAST),
  },
  {
    id: "first",
    name: "Hold the door",
    about: "Be the first to open the gate.",
    icon: "door",
    earned: (me, view) => entries(view, "escape")[0]?.player === me.id,
  },
  {
    id: "medic",
    name: "Field medic",
    about: "Cure two survivors in one game.",
    icon: "cross",
    earned: (me) => me.cures >= 2,
  },
  {
    id: "batter",
    name: "Heavy hitter",
    about: "Block three bites in one game.",
    icon: "bat",
    earned: (me, view) => entries(view, "block").filter((entry) => entry.player === me.id).length >= 3,
  },
  {
    id: "courier",
    name: "Special delivery",
    about: "Give your keycard to somebody else.",
    icon: "card",
    earned: (me, view) => entries(view, "give").some((entry) => entry.player === me.id && entry.what === "keycard"),
  },
  {
    id: "burglar",
    name: "Nobody home",
    about: "Search eight houses in one game.",
    icon: "house",
    earned: (me) => me.visited.length >= 8,
  },
  {
    id: "packrat",
    name: "Pack rat",
    about: "Find five items in one game.",
    icon: "search",
    earned: (me, view) =>
      entries(view, "house").filter((entry) => entry.player === me.id && entry.found === "item").length >= 5,
  },
  {
    id: "sprint",
    name: "Second wind",
    about: "Move twelve steps in one turn.",
    icon: "route",
    earned: (me, view) => entries(view, "roll").some((entry) => entry.player === me.id && entry.steps >= 12),
  },
  {
    id: "everyone",
    name: "Nobody left behind",
    about: "Escape together with every other survivor.",
    icon: "people",
    earned: (_, view) => survivors(view).every((other) => other.escaped),
  },
  {
    id: "owl",
    name: "Night owl",
    about: "Escape from a village in darkness.",
    icon: "moon",
    earned: (me, view) => me.escaped && Boolean(view.rules.dark),
  },
];

const VIRAL_MEDALS: Medal<Viral>[] = [
  {
    id: "outbreak",
    name: "Outbreak",
    about: "Win as the Viral before anyone escapes.",
    icon: "skull",
    earned: (_, view) => won(view) && survivors(view).every((other) => !other.escaped),
  },
  {
    id: "swift",
    name: "Fast food",
    about: `Win as the Viral by round ${FAST}.`,
    icon: "bolt",
    earned: (_, view) => won(view) && view.round <= FAST,
  },
  {
    id: "evolved",
    name: "Fully grown",
    about: "Learn every mutation in one game.",
    icon: "dna",
    earned: (me) => me.skills.length === SKILL_IDS.length,
  },
  {
    id: "spit",
    name: "Watch your step",
    about: "Infect somebody with vomit.",
    icon: "skull",
    earned: (_, view) => entries(view, "infect").some((entry) => entry.by === "vomit"),
  },
  {
    id: "ghost",
    name: "Bump in the night",
    about: "Win as the Viral in darkness.",
    icon: "moon",
    earned: (_, view) => won(view) && Boolean(view.rules.dark),
  },
];

const won = (view: GameView) => view.phase.kind === "over" && view.phase.winner === "viral";

export const MEDALS = [...SURVIVOR_MEDALS, ...VIRAL_MEDALS].map(({ earned: _, ...medal }) => medal);
export type MedalInfo = (typeof MEDALS)[number];

/** Medals the person at this screen earned in a finished game. */
export function medalsFor(view: GameView): string[] {
  const me = view.viewer === null ? null : view.players[view.viewer];
  if (!me || view.phase.kind !== "over") return [];
  const earned = isSurvivor(me)
    ? SURVIVOR_MEDALS.filter((medal) => medal.earned(me, view))
    : VIRAL_MEDALS.filter((medal) => medal.earned(me, view));
  return earned.map((medal) => medal.id);
}
