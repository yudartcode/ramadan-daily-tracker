import { JUZ_STARTS, PAGE_STARTS, SURAH_ROWS } from "./quranMeta";
import type { AyahRef, Habit } from "./types";

export type Surah = { number: number; name: string; meaning: string; arabic: string; ayahs: number };

export const SURAHS: readonly Surah[] = SURAH_ROWS.map(([name, meaning, arabic, ayahs], i) => ({
  number: i + 1,
  name,
  meaning,
  arabic,
  ayahs,
}));

export const TOTAL_PAGES = PAGE_STARTS.length;
export const TOTAL_JUZ = JUZ_STARTS.length;

/** Number of ayahs before each surah; the last entry is the total. */
const OFFSETS = SURAHS.reduce<number[]>((acc, s) => [...acc, acc[acc.length - 1] + s.ayahs], [0]);
const TOTAL_AYAHS = OFFSETS[SURAHS.length];

export const isAyahRef = (surah: unknown, ayah: unknown): boolean =>
  Number.isInteger(surah) && Number.isInteger(ayah) && (ayah as number) >= 1 && (ayah as number) <= (SURAHS[(surah as number) - 1]?.ayahs ?? 0);

export const sameAyah = (a: AyahRef | null, b: AyahRef) => a?.surah === b.surah && a.ayah === b.ayah;

const indexOf = ({ surah, ayah }: AyahRef) => OFFSETS[surah - 1] + ayah;

function refAt(index: number): AyahRef {
  const surah = OFFSETS.findLastIndex((offset) => offset < index) + 1;
  return { surah, ayah: index - OFFSETS[surah - 1] };
}

const countUpTo = (starts: readonly number[], index: number) => starts.findLastIndex((start) => start <= index) + 1;

export const pageOf = (ref: AyahRef) => countUpTo(PAGE_STARTS, indexOf(ref));
export const juzOf = (ref: AyahRef) => countUpTo(JUZ_STARTS, indexOf(ref));
export const pageStart = (page: number) => refAt(PAGE_STARTS[page - 1]);
export const juzStart = (juz: number) => refAt(JUZ_STARTS[juz - 1]);
export const isPageStart = (ref: AyahRef) => PAGE_STARTS.includes(indexOf(ref));

/** Pages read in full once everything up to and including this ayah is read. */
export function pagesDone(ref: AyahRef): number {
  const next = indexOf(ref) + 1;
  return next > TOTAL_AYAHS ? TOTAL_PAGES : countUpTo(PAGE_STARTS, next) - 1;
}

export const ayahLabel = ({ surah, ayah }: AyahRef) => `${SURAHS[surah - 1].name}: ${ayah}`;

export const readerHref = ({ surah, ayah }: AyahRef) => `/quran/baca?surat=${surah}${ayah > 1 ? `&ayat=${ayah}` : ""}`;

/** Total pages over all rounds, when the current round stands at `pages` (0 to 604). */
export function totalAtPage(total: number, times: number, pages: number): number {
  let round = Math.min(times - 1, Math.floor(total / TOTAL_PAGES));
  // Just after finishing a round, a page near the end is a correction, not a nearly finished next round.
  if (round > 0 && total === round * TOTAL_PAGES && pages > TOTAL_PAGES / 2) round--;
  return round * TOTAL_PAGES + pages;
}

/**
 * Moves the total to `total` by changing the pages of `day`. Going back takes from `day` first, then
 * from earlier days, then from `start` (pages read before tracking). Day 0 is before Ramadan.
 */
export function moveTotal(row: number[], start: number, day: number, total: number): { row: number[]; start: number } {
  const next = [...row];
  let delta = total - start - sum(next);
  if (delta >= 0) {
    if (day < 1) return { row: next, start: start + delta };
    for (let i = next.length; i < day; i++) next[i] = 0;
    next[day - 1] += delta;
    return { row: next, start };
  }
  for (let i = Math.min(day, next.length) - 1; i >= 0 && delta < 0; i--) {
    const taken = Math.min(next[i], -delta);
    next[i] -= taken;
    delta += taken;
  }
  return { row: next, start: Math.max(0, start + delta) };
}

export const sum = (row: number[] = []) => row.reduce((a, b) => a + b, 0);

export type KhatamProgress = {
  /** Pages read over all rounds, never more than `goal`. */
  total: number;
  goal: number;
  /** 1-based round being read, and the pages done in it. */
  round: number;
  page: number;
  /** Pages to read today (or per day, before Ramadan) to finish on time. Fixed during the day. */
  quota: number;
  today: number;
  finished: boolean;
};

/** `day` is 0 before Ramadan. */
export function khatamProgress(khatam: { times: number; start: number }, row: number[] = [], day: number, totalDays: number): KhatamProgress {
  const goal = khatam.times * TOTAL_PAGES;
  const total = Math.min(goal, khatam.start + sum(row));
  const today = day > 0 ? (row[day - 1] ?? 0) : 0;
  const round = Math.min(khatam.times, Math.floor(total / TOTAL_PAGES) + 1);
  const daysLeft = totalDays - Math.max(1, day) + 1;
  return {
    total,
    goal,
    round,
    page: total - (round - 1) * TOTAL_PAGES,
    quota: Math.max(0, Math.ceil((goal - Math.max(0, total - today)) / daysLeft)),
    today,
    finished: total >= goal,
  };
}

/** Where to go on: after the last ayah read when that is inside the unfinished page, else at that page. */
export function resumeAt(last: AyahRef | null, page: number): AyahRef {
  if (last && pagesDone(last) === page && page < TOTAL_PAGES) return refAt(indexOf(last) + 1);
  return pageStart(page >= TOTAL_PAGES ? 1 : page + 1);
}

/** The habit a khatam plan is recorded in: an existing tilawah habit, unless it counts something other than pages. */
export function findTilawahHabit(habits: Habit[]): Habit | undefined {
  return habits.find(
    (h) => /tilawah|qur.?an|khatam/i.test(h.name) && (h.kind !== "target" || /^(hal|halaman)\.?$/i.test(h.unit ?? "")),
  );
}
