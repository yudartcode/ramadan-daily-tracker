"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { defaultData, defaultStartDate, newId, settingsFor } from "@/lib/defaults";
import { MAX_HABIT_NAME, type AppData, type Habit, type Place, type Settings } from "@/lib/types";
import type { ImportedData } from "@/lib/validate";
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

export const pickData = (s: AppData): AppData => ({
  settings: s.settings,
  habits: s.habits,
  checks: s.checks,
  amounts: s.amounts,
  excused: s.excused,
  archives: s.archives,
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
          return { habits: s.habits.filter((h) => h.id !== habitId), checks, amounts, onboarded: true };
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
        })),

      removeArchive: (id) => set((s) => ({ archives: s.archives.filter((a) => a.id !== id) })),

      markExported: () => set({ lastExportAt: new Date().toISOString() }),
      snoozeBackup: () => set({ backupSnoozedAt: new Date().toISOString() }),

      importData: ({ archives, ...data }) =>
        set((s) => ({ ...data, archives: archives ?? s.archives, onboarded: true })),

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
