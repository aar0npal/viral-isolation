import { useEffect, useEffectEvent } from "react";

/** Runs `action` on a key press. Ignored while someone types, holds a modifier or has a dialog open. */
export function useShortcut(key: string, action: (() => void) | null) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (!action || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.toLowerCase() !== key || document.querySelector("dialog[open]")) return;
    if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
    event.preventDefault();
    action();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
