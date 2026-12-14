import { CalculationMethod, Coordinates, PrayerTimes } from "adhan";
import type { Place } from "./types";

export type PrayerKey = "imsak" | "subuh" | "terbit" | "dzuhur" | "ashar" | "maghrib" | "isya";
export type PrayerTime = { key: PrayerKey; label: string; at: Date };

const MINUTE = 60_000;

/**
 * Prayer times for a local calendar date, calculated on the device.
 * Angles are those of Kemenag (Subuh 20°, Isya 18°, Imsak 10 minutes before Subuh). The safety
 * margins were matched to the published Jakarta schedule of Ramadan 1447 H, to within a minute.
 * Returns an empty list where the sun never reaches those angles (polar regions).
 */
export function prayerTimes(place: Place, date: Date): PrayerTime[] {
  const params = CalculationMethod.Singapore(); // 20° / 18°, rounded up
  params.methodAdjustments = { fajr: 2, sunrise: -1, dhuhr: 3, asr: 2, maghrib: 3, isha: 2 };
  const t = new PrayerTimes(new Coordinates(place.lat, place.lng), date, params);
  const times: PrayerTime[] = [
    { key: "imsak", label: "Imsak", at: new Date(t.fajr.getTime() - 10 * MINUTE) },
    { key: "subuh", label: "Subuh", at: t.fajr },
    { key: "terbit", label: "Terbit", at: t.sunrise },
    { key: "dzuhur", label: "Dzuhur", at: t.dhuhr },
    { key: "ashar", label: "Ashar", at: t.asr },
    { key: "maghrib", label: "Maghrib", at: t.maghrib },
    { key: "isya", label: "Isya", at: t.isha },
  ];
  return times.some((x) => Number.isNaN(x.at.getTime())) ? [] : times;
}

/** Clock time in the place's own time zone, e.g. "04:43". */
export function clock(at: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }).format(at);
}
