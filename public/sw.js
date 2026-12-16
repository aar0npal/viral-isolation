/**
 * Keeps the game playable without a connection.
 * Files with a hash in their name never change, so the first copy is good for ever.
 * Pages and pictures come from the network when there is one, and from the last copy when there is not.
 */
const CACHE = "viral-isolation-2";
const FOR_EVER = /^\/assets\//;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(["/", "/board.webp", "/board-small.webp", "/fonts/HouseOfTerror.woff2"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(clean());
});

async function clean() {
  for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
  await self.clients.claim();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  // Every page is the same document, so one copy serves them all.
  const key = request.mode === "navigate" ? "/" : request;
  event.respondWith(FOR_EVER.test(url.pathname) ? cacheFirst(key) : networkFirst(request, key));
});

// A click on "It is your turn" goes back to the game that sent it.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(goBack(event.notification.data));
});

async function goBack(path) {
  const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const tab = tabs.find((client) => new URL(client.url).pathname === path);
  if (tab) await tab.focus();
  else await self.clients.openWindow(path);
}

async function cacheFirst(request) {
  return (await caches.match(request)) ?? save(request, await fetch(request));
}

async function networkFirst(request, key) {
  try {
    return await save(key, await fetch(request));
  } catch (error) {
    const copy = await caches.match(key);
    if (copy) return copy;
    throw error;
  }
}

async function save(key, response) {
  // Browsers ask for sounds in pieces, and a piece cannot be stored.
  if (response.status === 200) {
    const cache = await caches.open(CACHE);
    await cache.put(key, response.clone());
  }
  return response;
}
