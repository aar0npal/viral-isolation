import { useSyncExternalStore } from "react";
import { useSettings } from "./settings";

/** Follows a CSS media query, for things CSS cannot reach, such as the 3D camera. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (listener) => {
      const list = matchMedia(query);
      list.addEventListener("change", listener);
      return () => list.removeEventListener("change", listener);
    },
    () => matchMedia(query).matches,
  );
}

/** True when the device or the player asks for less motion. */
export function useReducedMotion() {
  const device = useMedia("(prefers-reduced-motion: reduce)");
  return useSettings().lessMotion || device;
}
