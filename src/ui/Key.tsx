import type { ShortcutName } from "./keymap";
import { keyFor, keyLabel } from "./keymap";
import { useSettings } from "./settings";

/** The shortcut for a button. */
export function Key({ name }: { name: ShortcutName }) {
  const { keys } = useSettings();
  return <KeyCap>{keyLabel(keyFor(name, keys))}</KeyCap>;
}

/** Hidden on touch screens, which have no keys to press. */
export const KeyCap = ({ children }: { children: string }) => (
  <kbd
    aria-hidden
    className="hidden rounded-sm border border-current/40 px-1.5 font-sans text-base leading-tight opacity-70 pointer-fine:inline"
  >
    {children}
  </kbd>
);
