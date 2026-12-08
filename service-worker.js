const CACHE_NAME = "ash07-shell-v7";
const BASE_URL = new URL("./", self.registration.scope);
const APP_SHELL = [
  BASE_URL.href,
  new URL("index.html", BASE_URL).href, new URL("ash07-platform.js", BASE_URL).href,
  new URL("manifest.webmanifest", BASE_URL).href,
  new URL("ash07-icon-192.png", BASE_URL).href,
  new URL("ash07-icon-512.png", BASE_URL).href
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith("ash07-shell-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(BASE_URL.href, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request) || await caches.match(BASE_URL.href);
        if (cached) return cached;
        throw error;
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
