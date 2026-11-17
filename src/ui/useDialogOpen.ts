import { useSyncExternalStore } from "react";

let open = 0;
const listeners = new Set<() => void>();
const change = (by: 1 | -1) => {
  open += by;
  for (const listener of listeners) listener();
};

/** Every dialog reports itself while it is on screen. */
export function countDialog() {
  change(1);
  return () => change(-1);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Whether something covers the page, so the page can wait. */
export const useDialogOpen = () => useSyncExternalStore(subscribe, () => open > 0);
