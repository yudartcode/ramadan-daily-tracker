import { addDays, differenceInCalendarDays, parseISO } from "date-fns";
import { DEFAULT_QARI } from "./recitation";
import type { AppData, Habit, Quran, Settings } from "./types";

export const DEFAULT_HABIT_NAMES = [
  "Sahur",
  "Puasa",
  "Sholat Qobliyah Subuh",
  "Sholat Subuh",
  "Dzikir Pagi",
  "Sholat Dhuha",
  "Sholat Dzuhur",
  "Sholat Ashar",
  "Dzikir Petang",
  "Sholat Maghrib",
  "Sholat Isya",
  "Tarawih",
  "Witir",
  "Tilawah Al-Qur'an",
  "Sedekah",
  "Tahajud",
  "Kajian / Belajar",
];

/** Preselected in first-run setup; the rest are suggestions. */
export const CORE_HABIT_NAMES = [
  "Puasa",
  "Sholat Subuh",
  "Sholat Dzuhur",
  "Sholat Ashar",
  "Sholat Maghrib",
  "Sholat Isya",
  "Tarawih",
  "Tilawah Al-Qur'an",
];

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function defaultHabits(): Habit[] {
  return DEFAULT_HABIT_NAMES.map((name, i) => ({ id: `default-${i + 1}`, name, kind: "daily" }));
}

/** Approximate 1 Ramadan dates, Umm al-Qura based (may differ by a day or two from official announcements). */
const RAMADAN_STARTS = [
  "2025-03-01", "2026-02-18", "2027-02-08", "2028-01-28", "2029-01-16", "2030-01-06",
  "2030-12-26", "2031-12-16", "2032-12-04", "2033-11-23", "2034-11-12", "2035-11-01",
  "2036-10-21", "2037-10-10", "2038-09-30", "2039-09-19", "2040-09-08",
];

/**
 * Current Ramadan if ongoing, otherwise the next upcoming one, by local calendar date.
 * Pass `after` (a start date) to skip that Ramadan and everything before it.
 */
export function defaultStartDate(now: Date = new Date(), after?: string): string {
  const minStart = after ? addDays(parseISO(after), 30) : null;
  const found = RAMADAN_STARTS.find((d) => {
    const start = parseISO(d);
    return differenceInCalendarDays(now, start) < 30 && (!minStart || start >= minStart);
  });
  return found ?? `${now.getFullYear()}-03-01`;
}

export function settingsFor(startDate: string): Settings {
  return { year: Number(startDate.slice(0, 4)), startDate, totalDays: 30 };
}

export function defaultQuran(): Quran {
  return { khatam: null, last: null, bookmarks: [], showLatin: true, showTranslation: true, qari: DEFAULT_QARI };
}

export function defaultData(): AppData {
  return {
    settings: settingsFor(defaultStartDate()),
    habits: defaultHabits(),
    checks: {},
    amounts: {},
    excused: [],
    archives: [],
    quran: defaultQuran(),
    place: null,
    lastExportAt: null,
    backupSnoozedAt: null,
    onboarded: false,
  };
}
