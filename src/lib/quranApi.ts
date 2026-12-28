import { cachedJson } from "./cachedJson";
import { SURAHS } from "./quran";

export type Ayah = { arabic: string; latin: string; translation: string };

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

/** Text of a surah. */
export const loadSurah = (surah: number): Promise<Ayah[]> =>
  cachedJson("quran-text-v1", `https://equran.id/api/v2/surat/${surah}`, (x) => parseSurah(x, surah));

/** Tafsir text per ayah. Throws unless every ayah has one, in order. */
export function parseTafsir(x: unknown, surah: number): string[] {
  const rows = (x as { data?: { tafsir?: unknown } } | null)?.data?.tafsir;
  if (!Array.isArray(rows) || rows.length !== SURAHS[surah - 1].ayahs) throw new Error("incomplete tafsir");
  return rows.map((row: Record<string, unknown> | null, i) => {
    if (row?.ayat !== i + 1 || typeof row.teks !== "string") throw new Error("invalid tafsir");
    return row.teks.trim();
  });
}

export const loadTafsir = (surah: number): Promise<string[]> =>
  cachedJson("tafsir-v1", `https://equran.id/api/v2/tafsir/${surah}`, (x) => parseTafsir(x, surah));
