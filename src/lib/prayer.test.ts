import { describe, expect, it } from "vitest";
import { reminderCalendar } from "./calendar";
import { CITIES } from "./cities";
import { clock, prayerTimes } from "./prayer";

const city = (label: string) => CITIES.find((c) => c.label === label)!;
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

describe("prayerTimes", () => {
  // Published Jakarta schedules for Ramadan 1447 H. Imsak: detik.com. Others: sonora.id.
  it.each([
    [new Date(2026, 1, 19), ["04:31", "05:57", "12:10", "15:19", "18:17", "19:27"]],
    [new Date(2026, 1, 28), ["04:33", "05:58", "12:09", "15:12", "18:14", "19:24"]],
    [new Date(2026, 2, 10), ["04:33", "05:57", "12:07", "15:09", "18:10", "19:19"]],
  ])("matches Jakarta on %s within two minutes", (date, published) => {
    const times = prayerTimes(city("Jakarta"), date).filter((t) => t.key !== "subuh");
    times.forEach((t, i) => {
      expect(Math.abs(minutes(clock(t.at, "Asia/Jakarta")) - minutes(published[i])), t.label).toBeLessThanOrEqual(2);
    });
  });

  it("gives plausible local times on the right date for every city", () => {
    for (const c of CITIES) {
      const t = prayerTimes(c, new Date(2027, 1, 8));
      const at = t.map((x) => clock(x.at, c.timeZone));
      expect(at, c.label).toEqual([...at].sort());
      expect(minutes(at[0]), c.label).toBeGreaterThan(minutes("03:45"));
      expect(minutes(at[0]), c.label).toBeLessThan(minutes("05:45"));
      expect(minutes(at[5]), c.label).toBeGreaterThan(minutes("17:30"));
      expect(minutes(at[5]), c.label).toBeLessThan(minutes("19:05"));
      expect(new Intl.DateTimeFormat("en-CA", { timeZone: c.timeZone }).format(t[5].at)).toBe("2027-02-08");
    }
  });
});

describe("reminderCalendar", () => {
  const settings = { year: 2027, startDate: "2027-02-08", totalDays: 29 as const };
  const all = { sahur: 45, iftar: true, review: "21:00" };
  const now = new Date(Date.UTC(2027, 0, 1));
  const count = (s: string, part: string) => s.split(part).length - 1;

  it("writes one event per reminder per day, with unique stable UIDs", () => {
    const ics = reminderCalendar(settings, city("Makassar"), all, now);
    expect(count(ics, "BEGIN:VEVENT")).toBe(87);
    expect(count(ics, "END:VALARM")).toBe(87);
    const uids = ics.match(/^UID:.*$/gm)!;
    expect(new Set(uids).size).toBe(87);
    expect(reminderCalendar(settings, city("Makassar"), all, now)).toBe(ics);
    expect(ics).toContain("DTSTART:20270208T210000\r\n");
    expect(ics).toContain("DTSTART:20270308T210000\r\n");
  });
  it("uses CRLF and lines of at most 75 octets", () => {
    const ics = reminderCalendar(settings, { ...city("Jakarta"), label: "Kota, é".repeat(20) }, all, now);
    for (const line of ics.split("\r\n")) {
      expect(line).not.toContain("\n");
      expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    }
    expect(ics.replace(/\r\n /g, "")).toContain("Kota\\, é");
  });
  it("without a place only writes the habit reminder", () => {
    expect(count(reminderCalendar(settings, null, all, now), "BEGIN:VEVENT")).toBe(29);
  });
});
