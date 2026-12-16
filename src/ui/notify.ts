import { getSettings } from "./settings";

export const canNotify = "Notification" in globalThis && "serviceWorker" in navigator;

/** Asks the player once. True if we may call them back to the game. */
export const allowNotes = async () => (await Notification.requestPermission()) === "granted";

/** Calls back a player who looks at something else. One note at a time, and none while they watch. */
export async function callBack(title: string, body: string) {
  if (!document.hidden || !getSettings().notify || !canNotify || Notification.permission !== "granted") return;
  // Phones only show notes that come from a service worker.
  const worker = await navigator.serviceWorker.ready;
  await worker.showNotification(title, { body, icon: "/icons/192.png", tag: "turn", data: location.pathname });
}

/** Takes the note away once they are back. */
export async function clearNotes() {
  if (!canNotify || Notification.permission !== "granted") return;
  const worker = await navigator.serviceWorker.ready;
  for (const note of await worker.getNotifications({ tag: "turn" })) note.close();
}
