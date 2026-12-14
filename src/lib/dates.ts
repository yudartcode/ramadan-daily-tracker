import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import type { Settings } from "./types";

type Period = { state: "before" | "during" | "after"; day: number | null; openDays: number; startsIn: number };

/** Where `now` falls in the period. `openDays` = days that may be ticked (not in the future). */
export function periodAt(settings: Settings, now: Date = new Date()): Period {
  const diff = differenceInCalendarDays(now, parseISO(settings.startDate));
  if (diff < 0) return { state: "before", day: null, openDays: 0, startsIn: -diff };
  if (diff >= settings.totalDays) return { state: "after", day: null, openDays: settings.totalDays, startsIn: 0 };
  return { state: "during", day: diff + 1, openDays: diff + 1, startsIn: 0 };
}

/** Returns Ramadan day number (1-based) for `now`, or null when outside Ramadan. */
export function todayDay(settings: Settings, now: Date = new Date()): number | null {
  return periodAt(settings, now).day;
}

export function dateForDay(settings: Settings, day: number): Date {
  return addDays(parseISO(settings.startDate), day - 1);
}

export function formatDate(d: Date, pattern = "d MMMM yyyy"): string {
  return format(d, pattern, { locale: localeId });
}

export function formatDayDate(settings: Settings, day: number, pattern = "EEE, d MMM"): string {
  return formatDate(dateForDay(settings, day), pattern);
}
