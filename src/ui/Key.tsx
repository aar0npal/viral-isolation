import type { ShortcutName } from "./keymap";
import { keyLabel, SHORTCUTS } from "./keymap";

/** The shortcut for a button. */
export const Key = ({ name }: { name: ShortcutName }) => <KeyCap>{keyLabel(SHORTCUTS[name].key)}</KeyCap>;

/** Hidden on touch screens, which have no keys to press. */
export const KeyCap = ({ children }: { children: string }) => (
  <kbd
    aria-hidden
    className="hidden rounded-sm border border-current/40 px-1.5 font-sans text-base leading-tight opacity-70 pointer-fine:inline"
  >
    {children}
  </kbd>
);
