import type { ShortcutName } from "./keymap";
import { keyFor } from "./keymap";
import { getSettings } from "./settings";

const KEYS: Record<number, string> = {
  0: "Enter",
  1: "Escape",
  12: "ArrowUp",
  13: "ArrowDown",
  14: "ArrowLeft",
  15: "ArrowRight",
};
/** Standard gamepad buttons, and the shortcut each one stands for. */
const ACTIONS: Record<number, ShortcutName> = {
  2: "roll",
  3: "board",
  4: "stay",
  5: "end",
  6: "undo",
  7: "next",
  8: "log",
};
/** The eight ways a stick can lean, clockwise from the right. */
const STICK: ShortcutName[] = ["right", "downRight", "down", "downLeft", "left", "upLeft", "up", "upRight"];
/** How far a stick must lean before it counts as a press. */
const LEAN = 0.6;

/** The keys a controller holds down right now. The left stick walks. */
export function heldKeys({ buttons, axes }: Pick<Gamepad, "buttons" | "axes">): Set<string> {
  const chosen = getSettings().keys;
  const held = new Set<string>();
  buttons.forEach(({ pressed }, i) => {
    const key = KEYS[i] ?? (ACTIONS[i] && keyFor(ACTIONS[i], chosen));
    if (pressed && key) held.add(key);
  });
  const [x = 0, y = 0] = axes;
  if (Math.hypot(x, y) > LEAN) held.add(keyFor(STICK[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8]!, chosen));
  return held;
}

const FOCUSABLE = "a[href], button:not(:disabled), input:not(:disabled)";

/** What a press does when no shortcut took it: arrows walk through the controls, Enter presses one. */
function actOnPage(key: string) {
  const area = document.querySelector("dialog[open]") ?? document;
  const controls = [...area.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((control) => control.checkVisibility());
  const at = controls.indexOf(document.activeElement as HTMLElement);
  if (key === "Enter") return controls[at]?.click();
  if (key === "Escape") return document.querySelector<HTMLElement>("dialog[open] [aria-label=Close]")?.click();
  const step = key === "ArrowDown" || key === "ArrowRight" ? 1 : key === "ArrowUp" || key === "ArrowLeft" ? -1 : 0;
  if (step !== 0) controls.at((Math.max(at, step > 0 ? -1 : 0) + step) % controls.length)?.focus();
}

function press(key: string) {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  const free = (document.activeElement ?? document.body).dispatchEvent(event);
  if (free) actOnPage(key);
}

/** Lets a game controller do everything the keyboard can. Costs nothing until one is connected. */
export function listenToGamepads() {
  let before = new Set<string>();
  let running = false;
  const poll = () => {
    const pads = navigator.getGamepads().filter((pad) => pad !== null);
    running = pads.length > 0;
    if (!running) return;
    const now = pads.map(heldKeys).reduce((all, held) => all.union(held));
    for (const key of now) if (!before.has(key)) press(key);
    before = now;
    requestAnimationFrame(poll);
  };
  window.addEventListener("gamepadconnected", () => {
    if (!running) poll();
  });
}
