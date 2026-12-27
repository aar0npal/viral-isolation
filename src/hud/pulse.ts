import type { LogEntry, PlayerId } from "../engine";

/** Buzzes and pauses in milliseconds, starting with a buzz. */
const PULSE = {
  turn: [35],
  hurt: [90, 50, 160],
  held: [60, 40, 60],
  found: [20, 60, 20, 60, 70],
  gift: [25, 80, 25],
  free: [50, 60, 50, 60, 50, 60, 220],
  trouble: [15, 40, 15, 40, 15],
};

/** How a phone should buzz in the hand of `me` when this happens, so nobody has to watch the screen. */
export function pulseFor(entry: LogEntry, me: PlayerId | null): number[] | null {
  if (!("player" in entry) || me === null) return null;
  if (entry.type === "give" || entry.type === "item")
    return entry.target === me && entry.player !== me ? PULSE.gift : null;
  if (entry.player !== me) return null;
  switch (entry.type) {
    case "turn":
      return PULSE.turn;
    case "infect":
    case "kill":
      return PULSE.hurt;
    case "block":
      return PULSE.held;
    case "blocked":
    case "event":
      return PULSE.trouble;
    case "house":
      return entry.found === "keycard" || entry.found === "cure" ? PULSE.found : null;
    case "escape":
      return PULSE.free;
    default:
      return null;
  }
}
