import { SURAHS } from "./quran";

export type Ayah = { arabic: string; latin: string; translation: string };

const API = "https://equran.id/api/v2/surat";
/** Not named "ramadan-daily-…": the service worker clears those on every deploy. Raise the version to refetch. */
const CACHE = "quran-text-v1";
const TIMEOUT_MS = 20_000;

/** Null when the browser has no Cache API (plain http) or refuses access. */
async function openCache(): Promise<Cache | null> {
  try {
    return typeof caches === "undefined" ? null : await caches.open(CACHE);
  } catch {
    return null;
  }
}

/** Keeps the text only (the reply is mostly audio links). Throws unless every ayah is there, in order. */
export function parseSurah(x: unknown, surah: number): Ayah[] {
  const rows = (x as { data?: { ayat?: unknown } } | null)?.data?.ayat;
  if (!Array.isArray(rows) || rows.length !== SURAHS[surah - 1].ayahs) throw new Error("incomplete surah");
  return rows.map((row: Record<string, unknown> | null, i) => {
    const { nomorAyat, teksArab, teksLatin, teksIndonesia } = row ?? {};
    if (nomorAyat !== i + 1 || typeof teksArab !== "string" || !teksArab.trim()) throw new Error("invalid ayah");
    if (typeof teksLatin !== "string" || typeof teksIndonesia !== "string") throw new Error("invalid ayah");
    return { arabic: teksArab.trim(), latin: teksLatin.trim(), translation: teksIndonesia.trim() };
  });
}

/** Text of a surah: from this device when it was opened before, otherwise from EQuran.id. */
export async function loadSurah(surah: number): Promise<Ayah[]> {
  const url = `${API}/${surah}`;
  const cache = await openCache();
  try {
    const hit = await cache?.match(url);
    if (hit) return (await hit.json()) as Ayah[];
  } catch {
    // Unreadable copy: fetch it again.
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), referrerPolicy: "no-referrer", credentials: "omit" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ayahs = parseSurah(await res.json(), surah);
  try {
    await cache?.put(url, new Response(JSON.stringify(ayahs), { headers: { "Content-Type": "application/json" } }));
  } catch {
    // No room: reading still works, only not offline.
  }
  return ayahs;
}
