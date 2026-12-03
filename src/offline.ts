/** Loads the other pages while nobody waits for them, so the whole game works offline after one visit. */
const PAGES = [
  () => import("./pages/Play"),
  () => import("./pages/NewGame"),
  () => import("./pages/Daily"),
  () => import("./pages/Story"),
  () => import("./pages/Games"),
  () => import("./pages/Replay"),
  () => import("./pages/Watch"),
  () => import("./pages/Challenge"),
  () => import("./pages/Print"),
  () => import("./pages/Rules"),
  () => import("./pages/Companion"),
];
const SETTLE_MS = 6000;

export function workOffline() {
  // In development a cache would only hide changes.
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      setTimeout(() => {
        for (const load of PAGES) void load();
      }, SETTLE_MS);
    } catch (error) {
      // The game works without it, as long as there is a connection.
      console.warn("Offline play is not available.", error);
    }
  });
}
