import type { HotkeyChord } from "@tanstack/react-hotkeys";
import { useHotkeys } from "@tanstack/react-hotkeys";
import type { ShortcutName } from "./keymap";
import { keyFor, SHORTCUTS } from "./keymap";
import { useSettings } from "./settings";

type Run = (() => void) | null;

/** Runs an action on its key. Ignored while someone types or has a dialog open. */
export function useShortcut(name: ShortcutName, run: Run) {
  useShortcuts({ [name]: run });
}

/** The same for a changing set of actions. */
export function useShortcuts(actions: Partial<Record<ShortcutName, Run>>) {
  const { keys: chosen } = useSettings();
  useKeys(
    Object.entries(actions).flatMap(([name, run]) => {
      const shortcut = name as ShortcutName;
      return [keyFor(shortcut, chosen), SHORTCUTS[shortcut].also].flatMap((each) => (each ? [{ key: each, run }] : []));
    }),
  );
}

/** For keys that keep their meaning everywhere, such as Escape and the numbers. */
export function useKey(key: HotkeyChord, run: Run) {
  useKeys([{ key, run }]);
}

function useKeys(keys: readonly { key: HotkeyChord; run: Run }[]) {
  useHotkeys(
    keys.map(({ key, run }) => ({
      hotkey: key,
      callback: (event) => {
        if (event.repeat || document.querySelector("dialog[open]")) return;
        event.preventDefault();
        run?.();
      },
      options: { enabled: run !== null },
    })),
    // The library would hold on to the key even with a dialog open, so the callback decides that.
    { preventDefault: false },
  );
}
