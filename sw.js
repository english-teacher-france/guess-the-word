const CACHE_NAME = "guess-the-word-v3";
const LIST_INDEX_URL = "lists/index.json";
const CORE_ASSETS = [
  "./",
  "index.html",
  "style.css",
  "js/main.js",
  "manifest.json",
  LIST_INDEX_URL,
  "js/i18n.js",
  "js/audio.js",
  "js/lists.js",
  "lists/A1_level.txt",
  "lists/A2_level.txt",
  "lists/B1_level.txt",
  "lists/B2_level.txt",
  "lists/B2+_level.txt",
  "lists/C1_level.txt"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache available assets individually: a missing optional list must not
    // prevent the app shell from being installed for offline classroom use.
    await Promise.all(CORE_ASSETS.map(async (asset) => {
      try {
        const response = await fetch(asset);
        if (response.ok) await cache.put(asset, response);
      } catch (_) { /* unavailable during installation; fetch handler can retry */ }
    }));
  })());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const networkUpdate = fetch(event.request, { signal: controller.signal }).then((response) => {
      clearTimeout(timeout);
      if (response.ok) cache.put(event.request, response.clone());
      return response;
    }).catch((error) => { clearTimeout(timeout); throw error; });
    if (cached) {
      event.waitUntil(networkUpdate.catch(() => {}));
      return cached;
    }
    try {
      return await networkUpdate;
    } catch (_) {
      return new Response("Offline and no cached copy is available.", {
        status: 503,
        statusText: "Offline"
      });
    }
  })());
});
