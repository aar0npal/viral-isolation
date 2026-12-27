/**
 * Keeps the game playable without a connection.
 * Files with a hash in their name never change, so the first copy is good for ever.
 * Pages and pictures come from the network when there is one, and from the last copy when there is not.
 */
const CACHE = "viral-isolation-2";
const FOR_EVER = /^\/assets\//;
/** Every file of this version, written by the build. */
const LIST = "/offline.json";
/** Wi-Fi without internet can leave a request hanging. After this long, a copy is better. */
const PATIENCE_MS = 3000;
const AT_ONCE = 6;
/** A copy is good for whoever asks, even when a server says that answers vary by origin. */
const ANY = { ignoreVary: true };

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

self.addEventListener("message", (event) => {
  if (event.data === "keep") event.waitUntil(keepAll(event.source));
});

let keeping = Promise.resolve();

/** Fetches what is missing, one request at a time from the page, and tells it how far along we are. */
function keepAll(page) {
  keeping = keeping.then(() => fetchMissing(page)).catch(() => {});
  return keeping;
}

async function fetchMissing(page) {
  const files = await (await networkFirst(LIST, LIST)).json();
  const cache = await caches.open(CACHE);
  const held = new Set((await cache.keys()).map((request) => new URL(request.url).pathname));
  for (const path of held) if (FOR_EVER.test(path) && !files.includes(path)) await cache.delete(path);
  const missing = files.filter((path) => !held.has(path));
  const report = () => {
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- A page of our own takes no origin.
    page?.postMessage({ have: files.length - missing.length, of: files.length });
  };
  report();
  while (missing.length > 0) {
    await Promise.all(missing.slice(0, AT_ONCE).map((path) => cache.add(path)));
    missing.splice(0, AT_ONCE);
    report();
  }
}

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
  return (await caches.match(request, ANY)) ?? save(request, await fetch(request));
}

async function networkFirst(request, key) {
  const fresh = fetch(request).then((response) => save(key, response));
  const copy = await caches.match(key, ANY);
  if (!copy) return fresh;
  const late = new Promise((done) => setTimeout(done, PATIENCE_MS, copy));
  return Promise.race([fresh.catch(() => copy), late]);
}

async function save(key, response) {
  // Browsers ask for sounds in pieces, and a piece cannot be stored.
  if (response.status === 200) {
    const cache = await caches.open(CACHE);
    await cache.put(key, response.clone());
  }
  return response;
}
