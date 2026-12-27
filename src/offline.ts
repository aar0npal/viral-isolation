import { useSyncExternalStore } from "react";

/** How many files of the game this browser holds. */
interface Kept {
  have: number;
  of: number;
}

/** The first visit needs the connection for itself. */
const SETTLE_MS = 6000;

let kept: Kept | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
/** Null until the service worker has looked. */
export const useKept = () => useSyncExternalStore(subscribe, () => kept);

export function workOffline() {
  // In development a cache would only hide changes.
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const { serviceWorker } = navigator;
  serviceWorker.addEventListener("message", ({ data }: MessageEvent<Kept>) => {
    kept = data;
    for (const listener of listeners) listener();
  });
  // A new version of the game comes with a new worker, and with new files.
  serviceWorker.addEventListener("controllerchange", keepEverything);
  window.addEventListener("load", async () => {
    try {
      await serviceWorker.register("/sw.js");
      if (!savesData()) setTimeout(keepEverything, SETTLE_MS);
    } catch (error) {
      // The game works without it, as long as there is a connection.
      console.warn("Offline play is not available.", error);
    }
  });
}

/** Asks the service worker to fetch whatever is still missing. */
export function keepEverything() {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- Workers take no origin.
  void navigator.serviceWorker?.ready.then(({ active }) => active?.postMessage("keep"));
}

const savesData = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
