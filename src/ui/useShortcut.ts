import type { RegisterableHotkey } from "@tanstack/react-hotkeys";
import { useHotkeys } from "@tanstack/react-hotkeys";

/** Runs `action` on a key press. Ignored while someone types or has a dialog open. */
export function useShortcut(key: RegisterableHotkey, action: (() => void) | null) {
  const run = (event: KeyboardEvent) => {
    if (event.repeat || document.querySelector("dialog[open]")) return;
    event.preventDefault();
    action?.();
  };
  // The library would hold on to the key even with a dialog open, so `run` decides that.
  useHotkeys([{ hotkey: key, callback: run, options: { enabled: action !== null } }], { preventDefault: false });
}
