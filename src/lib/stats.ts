import type { Habit, Log } from "./types";

export type Tally = { done: number; due: number };

const isChecked = (log: Log, habitId: string, day: number) => log.checks[habitId]?.[day - 1] === true;

/** Anything done counts. What is not done only counts when it was expected that day. */
const isDue = (log: Log, habit: Habit, day: number) =>
  isChecked(log, habit.id, day) || (habit.kind !== "optional" && !log.excused.includes(day));

const ratio = ({ done, due }: Tally) => (due === 0 ? 0 : done / due);

/** Completed and expected habit-days within [from, to]. */
export function tally(log: Log, from: number, to: number, habits: Habit[] = log.habits): Tally {
  let done = 0;
  let due = 0;
  for (const h of habits) {
    for (let d = from; d <= to; d++) {
      if (isDue(log, h, d)) due++;
      if (isChecked(log, h.id, d)) done++;
    }
  }
  return { done, due };
}

/** Fraction (0-1) of expected habits completed on a given day. */
export const dayPercent = (log: Log, day: number): number => ratio(tally(log, day, day));

/** Fraction (0-1) of expected days a habit was completed. */
export const habitPercent = (log: Log, habit: Habit, totalDays: number): number =>
  ratio(tally(log, 1, totalDays, [habit]));

/** Score of a habit for display. A percentage says nothing about an optional habit, so that shows a count. */
export function habitScore(log: Log, habit: Habit, totalDays: number): string {
  if (habit.kind === "optional") return `${tally(log, 1, totalDays, [habit]).done}×`;
  return pct(habitPercent(log, habit, totalDays));
}

/** Fraction (0-1) of all expected habit-days completed within [from, to]. */
export const rangePercent = (log: Log, from: number, to: number): number => ratio(tally(log, from, to));

export const totalProgress = (log: Log, totalDays: number): number => rangePercent(log, 1, totalDays);

/**
 * Consecutive completed days up to `day`. Excused days without a tick are skipped, and so is an
 * unticked today, because the day is not over.
 */
export function streak(log: Log, habitId: string, day: number, today: number | null = null): number {
  let n = 0;
  for (let d = day; d >= 1; d--) {
    if (isChecked(log, habitId, d)) n++;
    else if (!log.excused.includes(d) && !(d === day && d === today)) break;
  }
  return n;
}

/** Number of days with at least one completed habit. */
export function activeDays(log: Log, totalDays: number): number {
  let n = 0;
  for (let d = 1; d <= totalDays; d++) if (tally(log, d, d).done > 0) n++;
  return n;
}

export function pct(fraction: number, digits = 1): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}
