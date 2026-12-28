const TIMEOUT_MS = 20_000;

/** Null when the browser has no Cache API (plain http) or refuses access. */
async function openCache(name: string): Promise<Cache | null> {
  try {
    return typeof caches === "undefined" ? null : await caches.open(name);
  } catch {
    return null;
  }
}

/**
 * Parsed reply of `url`: from this device when it was loaded before, otherwise from the network.
 * `parse` must throw on anything incomplete, because its result is kept for good. Do not start
 * `cacheName` with "ramadan-daily-": the service worker clears those on every deploy.
 */
export async function cachedJson<T>(cacheName: string, url: string, parse: (x: unknown) => T): Promise<T> {
  const cache = await openCache(cacheName);
  try {
    const hit = await cache?.match(url);
    if (hit) return (await hit.json()) as T;
  } catch {
    // Unreadable copy: fetch it again.
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), referrerPolicy: "no-referrer", credentials: "omit" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = parse(await res.json());
  try {
    await cache?.put(url, new Response(JSON.stringify(data), { headers: { "Content-Type": "application/json" } }));
  } catch {
    // No room: it still works, only not offline.
  }
  return data;
}
