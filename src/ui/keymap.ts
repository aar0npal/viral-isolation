import type { HotkeyChord } from "@tanstack/react-hotkeys";
import type { Way } from "../board/compass";

interface Shortcut {
  name: string;
  key: HotkeyChord;
  /** Another key that always works too. */
  also?: HotkeyChord;
}

const shortcuts = <Name extends string>(all: Record<Name, Shortcut>) => all;

/** Everything a key can do in a game. */
export const SHORTCUTS = shortcuts({
  up: { name: "Walk up", key: "W", also: "ArrowUp" },
  left: { name: "Walk left", key: "A", also: "ArrowLeft" },
  down: { name: "Walk down", key: "S", also: "ArrowDown" },
  right: { name: "Walk right", key: "D", also: "ArrowRight" },
  upLeft: { name: "Walk up and left", key: "Q" },
  upRight: { name: "Walk up and right", key: "E" },
  downLeft: { name: "Walk down and left", key: "Z" },
  downRight: { name: "Walk down and right", key: "C" },
  roll: { name: "Roll the dice", key: "R" },
  stay: { name: "Stay put", key: "X" },
  end: { name: "End your turn", key: "F" },
  next: { name: "Close the message", key: "Space" },
  undo: { name: "Take back a step", key: "U" },
  advice: { name: "Ask for advice", key: "H" },
  turnLeft: { name: "Turn the view left", key: "," },
  turnRight: { name: "Turn the view right", key: "." },
  closer: { name: "Come closer", key: "=" },
  further: { name: "Step back from the board", key: "-" },
  centre: { name: "Find your character", key: "V" },
  board: { name: "Show the whole board", key: "M" },
  shout: { name: "Call out to the others, online", key: "T" },
  log: { name: "Open the game log", key: "L" },
  mute: { name: "Turn the sound off or on", key: "N" },
  keys: { name: "Show the keys", key: "?" },
} satisfies Record<Way, Shortcut> & Record<string, Shortcut>);
export type ShortcutName = keyof typeof SHORTCUTS;

export const SHORTCUT_NAMES = Object.keys(SHORTCUTS) as ShortcutName[];

/** The keys a player chose, by shortcut name. */
export type ChosenKeys = Readonly<Record<string, string>>;

export const keyFor = (name: ShortcutName, chosen: ChosenKeys) =>
  (chosen[name] as HotkeyChord | undefined) ?? SHORTCUTS[name].key;

/** Gives `name` a new key. Whoever had that key takes the old one, so no key ever does two things. */
export function rebind(name: ShortcutName, key: string, chosen: ChosenKeys): ChosenKeys {
  const before = keyFor(name, chosen);
  const holder = SHORTCUT_NAMES.find((other) => other !== name && keyFor(other, chosen) === key);
  const next = { ...chosen, [name]: key, ...(holder && { [holder]: before }) };
  return Object.fromEntries(
    Object.entries(next).filter(([other, value]) => SHORTCUTS[other as ShortcutName].key !== value),
  );
}

/** Keys with a fixed meaning. */
const FIXED = new Set(["Escape", "Enter", "Tab", ...SHORTCUT_NAMES.map((name) => SHORTCUTS[name].also)]);
/** Single keys only. The numbers play cards, and browsers own most combinations. */
export const mayBind = (key: string) => !FIXED.has(key) && !key.includes("+") && !/^\d$/.test(key);

const SYMBOLS: Partial<Record<string, string>> = {
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
};
/** What to print on a key cap. */
export const keyLabel = (key: string) => SYMBOLS[key] ?? key;
