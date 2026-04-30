import { useSyncExternalStore } from "react";

/** Chrome's offer to install the game. TypeScript does not know the event, because other browsers lack it. */
interface InstallOffer extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

let offer: InstallOffer | null = null;
const listeners = new Set<() => void>();
const setOffer = (next: InstallOffer | null) => {
  offer = next;
  for (const listener of listeners) listener();
};

/** Must run before the browser makes its offer, which happens once and soon after the page loads. */
export function catchInstallOffer() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setOffer(event as InstallOffer);
  });
  window.addEventListener("appinstalled", () => setOffer(null));
}

/** Null where the game cannot be installed, or already is. */
export function useInstall(): (() => Promise<void>) | null {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => offer,
  );
  if (!current) return null;
  return async () => {
    await current.prompt();
    // An offer works only once.
    setOffer(null);
  };
}
