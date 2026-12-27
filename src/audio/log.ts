import type { Find, GameView, LogEntry } from "../engine";
import { EVENT_INFO } from "../engine";
import type { SoundName } from "./sfx";
import { isSoundName, sfx } from "./sfx";
import { announce } from "./speech";

const FIND_SOUNDS: Record<Find, SoundName[]> = { nothing: [], keycard: ["gate"], item: ["card"], cure: ["cure"] };

/** What a log entry sounds like. Kept apart from playback so it can be tested without audio. */
export function soundsFor(entry: LogEntry, view: Pick<GameView, "viewer" | "players">): SoundName[] {
  switch (entry.type) {
    case "round":
      return ["round"];
    case "turn":
      // Only your own turn chimes, otherwise bot turns become noise.
      return entry.player === view.viewer ? ["turn"] : [];
    case "roll":
      return ["dice"];
    case "event": {
      const name = EVENT_INFO[entry.event].sfx;
      // setRain owns the looping rain.
      return name !== "rain" && isSoundName(name) ? [name] : [];
    }
    case "house":
      return ["door", ...FIND_SOUNDS[entry.found]];
    case "sniff":
      return ["sniff"];
    case "item":
      return [entry.item === "cure" ? "cure" : entry.item === "trap" ? "trap" : "card"];
    case "give":
      return ["card"];
    case "block":
      return ["hit"];
    case "infect":
      return [entry.by === "vomit" ? "vomit" : "bite"];
    case "kill":
      return ["kill"];
    case "blocked":
      return [entry.obstacle === "trap" ? "trap" : entry.obstacle === "vomit" ? "vomit" : "crash"];
    case "skill":
      return ["skill"];
    case "escape":
      return ["gate"];
    case "announce":
      return ["alarm"];
    case "over": {
      const viewer = view.viewer === null ? null : view.players[view.viewer];
      if (!viewer) return [entry.winner === "survivors" ? "win" : "lose"];
      // An escapee wins even when the Viral does.
      const won = viewer.role === "viral" ? entry.winner === "viral" : viewer.escaped;
      return [won ? "win" : "lose"];
    }
  }
}

export function playLog(entry: LogEntry, view: GameView) {
  for (const name of soundsFor(entry, view)) sfx.play(name);
  if (entry.type === "announce") {
    const places = entry.houses.map(({ player, house }) => `${view.players[player]?.name ?? player}, house ${house}`);
    announce(`Attention. Keycard locations. ${places.join(". ")}. I repeat. ${places.join(". ")}.`);
  }
}
