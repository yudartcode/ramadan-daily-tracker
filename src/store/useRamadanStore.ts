"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { defaultData, defaultStartDate, newId, settingsFor } from "@/lib/defaults";
import { findTilawahHabit, moveTotal, pagesDone, sameAyah, sum, totalAtPage, TOTAL_PAGES } from "@/lib/quran";
import { MAX_AMOUNT, MAX_HABIT_NAME, type AppData, type AyahRef, type Habit, type Place, type Quran, type Settings } from "@/lib/types";
import { khatamFor, type ImportedData } from "@/lib/validate";
import { safeStorage, STORAGE_KEY, STORAGE_VERSION } from "./safeStorage";

type Actions = {
  toggle: (habitId: string, day: number) => void;
  /** For target habits: the day counts as done once the target is reached. */
  setAmount: (habitId: string, day: number, amount: number) => void;
  toggleExcused: (day: number) => void;
  addHabit: (name: string) => void;
  renameHabit: (habitId: string, name: string) => void;
  updateHabit: (habitId: string, patch: Partial<Pick<Habit, "kind" | "target" | "unit">>) => void;
  removeHabit: (habitId: string) => void;
  moveHabit: (habitId: string, dir: -1 | 1) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setPlace: (place: Place | null) => void;
  finishSetup: (setup?: { settings: Settings; habits: Habit[] }) => void;
  startNextSeason: () => void;
  removeArchive: (id: string) => void;
  /** Links a plan to the tilawah habit (made when missing). `page`: pages already read; `dailyPages`: the habit's target. */
  startKhatam: (plan: { times: number; page: number; dailyPages: number }) => void;
  stopKhatam: () => void;
  /** `day` is 0 before Ramadan. `page`: pages done in the current round. */
  setKhatamPage: (page: number, day: number) => void;
  /** Remembers the last ayah read. With a day, it also moves the khatam plan. */
  readUpTo: (ref: AyahRef, day: number | null) => void;
  toggleBookmark: (ref: AyahRef) => void;
  setReader: (patch: Partial<Pick<Quran, "showLatin" | "showTranslation" | "qari">>) => void;
  markExported: () => void;
  snoozeBackup: () => void;
  importData: (data: ImportedData) => void;
  restore: (data: AppData) => void;
  reset: () => void;
};

export type RamadanStore = AppData & Actions;

/** Copy of a per-day row with one day changed and any gap before it filled. */
function withDay<T>(row: T[] | undefined, day: number, value: T, empty: T): T[] {
  const next = [...(row ?? [])];
  for (let i = next.length; i < day; i++) next[i] = empty;
  next[day - 1] = value;
  return next;
}

/** State changes that bring the khatam plan to `page` in its current round. */
function khatamAt(s: AppData, page: number, day: number): Partial<AppData> {
  const { khatam } = s.quran;
  const habit = s.habits.find((h) => h.id === khatam?.habitId);
  if (!khatam || !habit?.target) return {};
  const before = s.amounts[habit.id] ?? [];
  const total = khatam.start + sum(before);
  const { row, start } = moveTotal(before, khatam.start, day, totalAtPage(total, khatam.times, page));
  let ticks = s.checks[habit.id] ?? [];
  row.forEach((amount, i) => {
    if (amount === (before[i] ?? 0)) return;
    // Reading more never removes a tick, for example one set before pages were counted.
    const done = amount >= habit.target! || (amount > (before[i] ?? 0) && ticks[i] === true);
    if (done !== (ticks[i] === true)) ticks = withDay(ticks, i + 1, done, false);
  });
  return {
    amounts: { ...s.amounts, [habit.id]: row.map((n) => Math.min(MAX_AMOUNT, n)) },
    checks: { ...s.checks, [habit.id]: ticks },
    quran: { ...s.quran, khatam: { ...khatam, start } },
  };
}

export const pickData = (s: AppData): AppData => ({
  settings: s.settings,
  habits: s.habits,
  checks: s.checks,
  amounts: s.amounts,
  excused: s.excused,
  archives: s.archives,
  quran: s.quran,
  place: s.place,
  lastExportAt: s.lastExportAt,
  backupSnoozedAt: s.backupSnoozedAt,
  onboarded: s.onboarded,
});

export const useRamadanStore = create<RamadanStore>()(
  persist<RamadanStore, [], [], AppData>(
    (set) => ({
      ...defaultData(),

      toggle: (habitId, day) =>
        set((s) => {
          const done = !s.checks[habitId]?.[day - 1];
          const checks = { ...s.checks, [habitId]: withDay(s.checks[habitId], day, done, false) };
          const habit = s.habits.find((h) => h.id === habitId);
          // Also while the kind is switched away from "target", so the two never disagree.
          if (!habit?.target) return { checks, onboarded: true };
          const amount = done ? habit.target : 0;
          return {
            checks,
            amounts: { ...s.amounts, [habitId]: withDay(s.amounts[habitId], day, amount, 0) },
            onboarded: true,
          };
        }),

      setAmount: (habitId, day, amount) =>
        set((s) => {
          const target = s.habits.find((h) => h.id === habitId)?.target;
          if (!target) return {};
          return {
            amounts: { ...s.amounts, [habitId]: withDay(s.amounts[habitId], day, amount, 0) },
            checks: { ...s.checks, [habitId]: withDay(s.checks[habitId], day, amount >= target, false) },
          };
        }),

      toggleExcused: (day) =>
        set((s) => ({
          excused: s.excused.includes(day) ? s.excused.filter((d) => d !== day) : [...s.excused, day].sort((a, b) => a - b),
        })),

      addHabit: (name) =>
        set((s) => ({
          habits: [...s.habits, { id: newId(), name: name.trim().slice(0, MAX_HABIT_NAME), kind: "daily" }],
          onboarded: true,
        })),

      renameHabit: (habitId, name) =>
        set((s) => ({
          habits: s.habits.map((h) => (h.id === habitId ? { ...h, name: name.trim() || h.name } : h)),
          onboarded: true,
        })),

      updateHabit: (habitId, patch) =>
        set((s) => ({ habits: s.habits.map((h) => (h.id === habitId ? { ...h, ...patch } : h)), onboarded: true })),

      removeHabit: (habitId) =>
        set((s) => {
          const checks = { ...s.checks };
          const amounts = { ...s.amounts };
          delete checks[habitId];
          delete amounts[habitId];
          const habits = s.habits.filter((h) => h.id !== habitId);
          return { habits, checks, amounts, quran: { ...s.quran, khatam: khatamFor(s.quran.khatam, habits) }, onboarded: true };
        }),

      moveHabit: (habitId, dir) =>
        set((s) => {
          const i = s.habits.findIndex((h) => h.id === habitId);
          const j = i + dir;
          if (i < 0 || j < 0 || j >= s.habits.length) return {};
          const habits = [...s.habits];
          [habits[i], habits[j]] = [habits[j], habits[i]];
          return { habits, onboarded: true };
        }),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch }, onboarded: true })),

      setPlace: (place) => set({ place }),

      finishSetup: (setup) => set({ ...setup, onboarded: true }),

      startNextSeason: () =>
        set((s) => ({
          // A season without a single tick or amount is not worth keeping.
          archives:
            Object.values(s.checks).some((row) => row.includes(true)) || Object.values(s.amounts).some((row) => row.some(Boolean))
              ? [
                  { id: newId(), settings: s.settings, habits: s.habits, checks: s.checks, amounts: s.amounts, excused: s.excused },
                  ...s.archives,
                ]
              : s.archives,
          settings: settingsFor(defaultStartDate(new Date(), s.settings.startDate)),
          checks: {},
          amounts: {},
          excused: [],
          quran: { ...s.quran, khatam: s.quran.khatam && { ...s.quran.khatam, start: 0 } },
        })),

      removeArchive: (id) => set((s) => ({ archives: s.archives.filter((a) => a.id !== id) })),

      startKhatam: ({ times, page, dailyPages }) =>
        set((s) => {
          const found = findTilawahHabit(s.habits);
          const plan = { kind: "target", target: dailyPages, unit: "halaman" } as const;
          const habit: Habit = found ? { ...found, ...plan } : { id: newId(), name: "Khatam Al-Qur'an", ...plan };
          // Amounts left from when the habit counted something else are not pages.
          const row = found?.kind === "target" ? (s.amounts[habit.id] ?? []) : [];
          const start = Math.max(0, Math.min(page, times * TOTAL_PAGES) - sum(row));
          return {
            habits: found ? s.habits.map((h) => (h.id === habit.id ? habit : h)) : [...s.habits, habit],
            amounts: { ...s.amounts, [habit.id]: row },
            quran: { ...s.quran, khatam: { habitId: habit.id, times, start } },
          };
        }),

      stopKhatam: () => set((s) => ({ quran: { ...s.quran, khatam: null } })),

      setKhatamPage: (page, day) => set((s) => khatamAt(s, page, day)),

      readUpTo: (ref, day) =>
        set((s) => {
          const moved = day === null ? {} : khatamAt(s, pagesDone(ref), day);
          return { ...moved, quran: { ...(moved.quran ?? s.quran), last: ref } };
        }),

      toggleBookmark: (ref) =>
        set((s) => {
          const others = s.quran.bookmarks.filter((b) => !sameAyah(b, ref));
          const bookmarks = others.length < s.quran.bookmarks.length ? others : [ref, ...others];
          return { quran: { ...s.quran, bookmarks } };
        }),

      setReader: (patch) => set((s) => ({ quran: { ...s.quran, ...patch } })),

      markExported: () => set({ lastExportAt: new Date().toISOString() }),
      snoozeBackup: () => set({ backupSnoozedAt: new Date().toISOString() }),

      importData: ({ archives, quran, ...data }) =>
        set((s) => ({
          ...data,
          archives: archives ?? s.archives,
          quran: quran ?? { ...s.quran, khatam: khatamFor(s.quran.khatam, data.habits) },
          onboarded: true,
        })),

      restore: (data) => set(data),

      reset: () => set(defaultData()),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: safeStorage,
      partialize: pickData,
    },
  ),
);
