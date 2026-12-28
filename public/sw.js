// Offline support. Registered as /sw.js?v=<build id>, so every deploy installs a fresh cache.
const CACHE = `ramadan-daily-${new URL(self.location.href).searchParams.get("v") ?? "0"}`;
// "/" or "/<repository>/": wherever this file is served from.
const BASE = new URL("./", self.location.href).pathname;
const PAGES = ["", "today/", "quran/", "quran/baca/", "doa/", "jadwal/", "settings/"].map((p) => BASE + p);
const EXTRA = ["manifest.webmanifest", "icon.svg", "icon-192.png"].map((p) => BASE + p);
const STATIC = `${BASE}_next/static/`;
const NETWORK_TIMEOUT_MS = 4000;

const assetsIn = (text) =>
  (text.match(/\/_next\/static\/[^"'\\\s)<>]+?\.(?:js|css|woff2)/g) ?? []).map((p) => BASE + p.slice(1));

async function precache() {
  const cache = await caches.open(CACHE);
  const assets = new Set(EXTRA);
  for (const page of PAGES) {
    const res = await fetch(page, { cache: "reload" });
    if (!res.ok) throw new Error(`${page}: ${res.status}`);
    for (const url of assetsIn(await res.clone().text())) assets.add(url);
    await cache.put(page, res);
  }
  await cache.addAll([...assets]);
}

self.addEventListener("install", (event) => event.waitUntil(precache()));

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("ramadan-daily-") && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

// Pages: network first, so updates show up; the cached copy when offline or too slow.
async function page(request, pathname) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(pathname);
  const network = fetch(request).then(async (res) => {
    if (res.ok && !res.redirected) await cache.put(pathname, res.clone());
    return res;
  });
  if (!cached) return network;
  network.catch(() => {});
  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS, cached));
  return Promise.race([network, timeout]).catch(() => cached);
}

// Build assets have a content hash in their name, so a cached copy is always right.
async function asset(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) await cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const pathname = url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`;
  if (request.mode === "navigate" && PAGES.includes(pathname)) event.respondWith(page(request, pathname));
  else if (url.pathname.startsWith(STATIC)) event.respondWith(asset(request));
  else if (EXTRA.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(url.pathname)) ?? Response.error()));
  }
});
