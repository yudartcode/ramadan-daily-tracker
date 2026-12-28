import { describe, expect, it } from "vitest";
import { reminderCalendar } from "./calendar";
import { parseDoa } from "./doa";
import { officialTimes, parseMonth, parseRegencies, PROVINCES } from "./official";
import { clock } from "./prayer";

const row = (day: number) => ({
  tanggal_lengkap: `2027-02-${String(day).padStart(2, "0")}`,
  imsak: "04:51", subuh: "05:01", terbit: "06:17", dhuha: "06:45", dzuhur: "12:37", ashar: "15:51", maghrib: "18:49", isya: "20:01",
});
const rows = Array.from({ length: 28 }, (_, i) => row(i + 1));
const reply = (jadwal: unknown) => ({ data: { jadwal } });

describe("Kemenag schedule", () => {
  it("knows the 34 provinces of the source", () => expect(PROVINCES).toHaveLength(34));
  it("reads a month as local clock times", () => {
    const times = officialTimes(parseMonth(reply(rows), "2027-02"), "2027-02-08", "Asia/Makassar")!;
    expect(times.map((t) => t.key)).toEqual(["imsak", "subuh", "terbit", "dzuhur", "ashar", "maghrib", "isya"]);
    expect(times[5].at.toISOString()).toBe("2027-02-08T10:49:00.000Z");
    expect(clock(times[0].at, "Asia/Makassar")).toBe("04:51");
    expect(officialTimes({}, "2027-02-08", "Asia/Jakarta")).toBeNull();
  });
  it.each([
    ["nothing", null],
    ["a missing day", reply(rows.slice(1))],
    ["a repeated day", reply([...rows.slice(1), rows[1]])],
    ["another month", reply(rows.map((r) => ({ ...r, tanggal_lengkap: r.tanggal_lengkap.replace("-02-", "-03-") })))],
    ["a bad time", reply([{ ...rows[0], maghrib: "25:00" }, ...rows.slice(1)])],
  ])("rejects %s", (_name, x) => expect(() => parseMonth(x, "2027-02")).toThrow());
  it("rejects an empty list of regencies", () => {
    expect(parseRegencies({ data: ["Kota Denpasar"] })).toEqual(["Kota Denpasar"]);
    expect(() => parseRegencies({ data: [] })).toThrow();
  });
  it("is used by the reminder file", () => {
    const days = parseMonth(reply(rows), "2027-02");
    const place = { label: "Denpasar", lat: -8.65, lng: 115.22, timeZone: "Asia/Makassar", official: { province: "Bali", regency: "Kota Denpasar" } };
    const ics = reminderCalendar({ year: 2027, startDate: "2027-02-01", totalDays: 29 }, place, { sahur: null, iftar: true, review: null }, new Date(0),
      () => ({ times: officialTimes(days, "2027-02-08", "Asia/Makassar")!, zone: "Asia/Makassar" }));
    expect(ics).toContain("SUMMARY:Buka puasa 18:49");
    expect(ics).toContain("Kota Denpasar");
  });
});

it("reads duas, skipping unusable rows", () => {
  const good = { id: 1, grup: "G", nama: "N", ar: "ا", tr: "", idn: "x", tentang: "y" };
  expect(parseDoa({ data: [good, null, { ...good, ar: "" }] })).toEqual([{ id: 1, group: "G", name: "N", arabic: "ا", latin: "", translation: "x", about: "y" }]);
  expect(() => parseDoa({ data: [] })).toThrow();
});
