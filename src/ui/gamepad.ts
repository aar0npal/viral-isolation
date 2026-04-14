/** Standard gamepad buttons, and the key each one stands for. */
const KEYS: Record<number, string> = {
  0: "Enter",
  1: "Escape",
  2: "r",
  3: "m",
  4: "s",
  5: "e",
  8: "l",
  12: "ArrowUp",
  13: "ArrowDown",
  14: "ArrowLeft",
  15: "ArrowRight",
};
/** How far a stick must lean before it counts as a press. */
const LEAN = 0.6;

/** The keys a controller holds down right now. The left stick works like the arrows. */
export function heldKeys({ buttons, axes }: Pick<Gamepad, "buttons" | "axes">): Set<string> {
  const held = new Set(buttons.flatMap((button, i) => (button.pressed && KEYS[i] ? [KEYS[i]] : [])));
  const [x = 0, y = 0] = axes;
  if (x < -LEAN) held.add("ArrowLeft");
  if (x > LEAN) held.add("ArrowRight");
  if (y < -LEAN) held.add("ArrowUp");
  if (y > LEAN) held.add("ArrowDown");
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
