/**
 * daily: expected every day. optional: never lowers the score, only counts when done.
 * target: like daily, done once the day's amount reaches `target`.
 */
export type HabitKind = "daily" | "optional" | "target";

export type Habit = {
  id: string;
  name: string;
  kind: HabitKind;
  /** Only used by kind "target". Kept when the kind changes, so switching back loses nothing. */
  target?: number;
  unit?: string;
};

export type Settings = {
  year: number;
  /** ISO date (yyyy-mm-dd) of 1 Ramadan */
  startDate: string;
  totalDays: 29 | 30;
};

/** habitId -> array of booleans, index = day - 1 */
export type Checks = Record<string, boolean[]>;

/** habitId -> array of amounts, index = day - 1. Whether a day counts as done is still in `checks`. */
export type Amounts = Record<string, number[]>;

/** What the statistics need. */
export type Log = {
  habits: Habit[];
  checks: Checks;
  /** Days (1-based) with a valid reason not to do everything. The reason itself is never stored. */
  excused: number[];
};

export type RamadanData = Log & {
  settings: Settings;
  amounts: Amounts;
};

/** A finished Ramadan, kept read-only for comparison. */
export type Season = RamadanData & { id: string };

/** Where prayer times are calculated for. `timeZone` is an IANA name. */
export type Place = { label: string; lat: number; lng: number; timeZone: string };

/** Everything persisted in this browser. */
export type AppData = RamadanData & {
  archives: Season[];
  /** Stays in this browser: it is left out of exports. */
  place: Place | null;
  /** ISO timestamps, or null when it never happened. */
  lastExportAt: string | null;
  backupSnoozedAt: string | null;
  /** False until first-run setup is finished or skipped. */
  onboarded: boolean;
};

export const MAX_HABIT_NAME = 60;
export const MAX_UNIT = 15;
export const MAX_AMOUNT = 9999;

export const PHASES = [
  { label: "10 Hari Pertama", from: 1, to: 10 },
  { label: "10 Hari Kedua", from: 11, to: 20 },
  { label: "10 Hari Terakhir", from: 21, to: 30 },
] as const;
