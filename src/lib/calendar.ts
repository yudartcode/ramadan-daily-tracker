import { addDays, format } from "date-fns";
import { dateForDay } from "./dates";
import { clock, prayerTimes, type PrayerTime } from "./prayer";
import type { Place, Settings } from "./types";

export type ReminderOptions = {
  /** Minutes before Imsak, or null for no reminder. */
  sahur: number | null;
  iftar: boolean;
  /** Local clock time "HH:mm", or null for no reminder. */
  review: string | null;
};

const utc = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const escapeText = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

/** RFC 5545 limits lines to 75 octets; longer ones continue on a line starting with a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let out = "";
  let size = 0;
  for (const char of line) {
    const n = encoder.encode(char).length;
    if (size + n > 74) {
      out += "\r\n ";
      size = 1;
    }
    out += char;
    size += n;
  }
  return out;
}

/**
 * Calendar file with one alarm per reminder per day. A calendar app rings even when this app is
 * closed, which a web page without a push server cannot do.
 */
export function reminderCalendar(
  settings: Settings,
  place: Place | null,
  options: ReminderOptions,
  now = new Date(),
  schedule?: (date: Date) => { times: PrayerTime[]; zone: string },
): string {
  const label = place?.official?.regency ?? place?.label;
  const events: string[][] = [];
  // Stable UIDs: importing again updates events instead of duplicating them.
  const add = (uid: string, start: string, summary: string, description: string) =>
    events.push([
      "BEGIN:VEVENT",
      `UID:${uid}-${settings.startDate}@ramadan-daily`,
      `DTSTAMP:${utc(now)}`,
      start,
      "DURATION:PT10M",
      `SUMMARY:${escapeText(summary)}`,
      `DESCRIPTION:${escapeText(description)}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(summary)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    ]);

  for (let day = 1; day <= settings.totalDays; day++) {
    const date = dateForDay(settings, day);
    if (place) {
      const { times, zone } = schedule?.(date) ?? { times: prayerTimes(place, date), zone: place.timeZone };
      const imsak = times.find((t) => t.key === "imsak")?.at;
      const maghrib = times.find((t) => t.key === "maghrib")?.at;
      if (options.sahur !== null && imsak) {
        const at = new Date(imsak.getTime() - options.sahur * 60_000);
        add(`sahur-${day}`, `DTSTART:${utc(at)}`, `Sahur, imsak ${clock(imsak, zone)}`, `Ramadan hari ke-${day}, ${label}`);
      }
      if (options.iftar && maghrib) {
        add(`buka-${day}`, `DTSTART:${utc(maghrib)}`, `Buka puasa ${clock(maghrib, zone)}`, `Ramadan hari ke-${day}, ${label}`);
      }
    }
    if (options.review) {
      // Floating time: rings at this clock time wherever the phone is.
      const start = `DTSTART:${format(date, "yyyyMMdd")}T${options.review.replace(":", "")}00`;
      add(`habit-${day}`, start, "Catat habit hari ini", `Ramadan hari ke-${day}`);
    }
  }

  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ramadan Daily//ID", "CALSCALE:GREGORIAN", ...events.flat(), "END:VCALENDAR"];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** True when every reminder day is already over. */
export const periodIsOver = (settings: Settings, now: Date) => now >= addDays(dateForDay(settings, 1), settings.totalDays);
