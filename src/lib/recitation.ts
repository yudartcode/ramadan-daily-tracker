import type { AyahRef } from "./types";

/** Folder names on the EQuran.id audio server. The id is what is stored. */
export const QARIS = [
  { id: "05", name: "Misyari Rasyid Al-Afasi", folder: "Misyari-Rasyid-Al-Afasi" },
  { id: "01", name: "Abdullah Al-Juhany", folder: "Abdullah-Al-Juhany" },
  { id: "02", name: "Abdul Muhsin Al-Qasim", folder: "Abdul-Muhsin-Al-Qasim" },
  { id: "03", name: "Abdurrahman as-Sudais", folder: "Abdurrahman-as-Sudais" },
  { id: "04", name: "Ibrahim Al-Dossari", folder: "Ibrahim-Al-Dossari" },
  { id: "06", name: "Yasser Al-Dosari", folder: "Yasser-Al-Dosari" },
] as const;

export const DEFAULT_QARI: string = QARIS[0].id;
export const isQari = (x: unknown): x is string => QARIS.some((q) => q.id === x);

const pad = (n: number) => String(n).padStart(3, "0");

export function audioUrl(qari: string, { surah, ayah }: AyahRef): string {
  const { folder } = QARIS.find((q) => q.id === qari) ?? QARIS[0];
  return `https://cdn.equran.id/audio-partial/${folder}/${pad(surah)}${pad(ayah)}.mp3`;
}
