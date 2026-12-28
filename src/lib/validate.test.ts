import { describe, expect, it } from "vitest";
import { parseImport, parseStored } from "./validate";

const ok = {
  settings: { year: 2027, startDate: "2027-02-08", totalDays: 30 },
  habits: [{ id: "a", name: "A", kind: "target", target: 20, unit: "halaman" }],
  checks: { a: [true, false] },
  amounts: { a: [20, 5] },
  excused: [2],
};

describe("parseImport", () => {
  it("accepts a valid file, with or without archives", () => {
    expect(parseImport(ok)).toEqual(ok);
    expect(parseImport({ ...ok, archives: [{ ...ok, id: "s" }] }).archives).toHaveLength(1);
  });
  it("accepts files from before habit kinds, amounts and excused days", () => {
    const old = { settings: ok.settings, habits: [{ id: "a", name: "A" }], checks: ok.checks };
    expect(parseImport(old)).toEqual({ ...old, habits: [{ id: "a", name: "A", kind: "daily" }], amounts: {}, excused: [] });
  });
  it("replaces unusable values of the newer fields", () => {
    const habits = [{ id: "a", name: "A", kind: "target", target: -3, unit: 5 }, { id: "b", name: "B", kind: "x" }];
    const d = parseImport({ ...ok, habits, amounts: { a: [1.5, "9", 7], zzz: [1] }, excused: [31, 3, "x", 3, 1] });
    expect(d.habits.map((h) => h.kind)).toEqual(["daily", "daily"]);
    expect(d.amounts).toEqual({ a: [0, 0, 7] });
    expect(d.excused).toEqual([1, 3]);
  });
  it("drops ticks of unknown habits", () => {
    expect(parseImport({ ...ok, checks: { a: [true], gone: [true] } }).checks).toEqual({ a: [true] });
  });
  it.each([
    ["null", null],
    ["no settings", { ...ok, settings: undefined }],
    ["impossible date", { ...ok, settings: { ...ok.settings, startDate: "2027-02-31" } }],
    ["31 days", { ...ok, settings: { ...ok.settings, totalDays: 31 } }],
    ["checks as text", { ...ok, checks: "x" }],
    ["row as text", { ...ok, checks: { a: "true" } }],
    ["null habit", { ...ok, habits: [null] }],
    ["duplicate IDs", { ...ok, habits: [ok.habits[0], ok.habits[0]] }],
    ["broken archive", { ...ok, archives: [{}] }],
  ])("rejects %s", (_name, x) => expect(() => parseImport(x)).toThrow());
});

describe("parseStored", () => {
  it("treats data from before setup existed as an existing user", () => {
    expect(parseStored(ok)).toMatchObject({ onboarded: true, archives: [], lastExportAt: null });
  });
  it("keeps good habits when one is broken, and splits duplicate IDs", () => {
    const s = parseStored({ ...ok, habits: [null, { id: "a", name: "A" }, { id: "a", name: "B" }] });
    expect(s.habits.map((h) => h.name)).toEqual(["A", "B"]);
    expect(s.habits[0].id).not.toBe(s.habits[1].id);
    expect(s.checks[s.habits[1].id]).toEqual([true, false]);
  });
  it("is not confused by habit IDs that match built-in names", () => {
    expect(parseStored({ ...ok, habits: [{ id: "constructor", name: "X" }], checks: {} }).checks).toEqual({});
  });
  it("keeps a valid place and drops a broken one", () => {
    const place = { label: "Jakarta", lat: -6.18, lng: 106.83, timeZone: "Asia/Jakarta" };
    expect(parseStored({ ...ok, place }).place).toEqual(place);
    expect(parseStored({ ...ok, place: { ...place, timeZone: "Mars/Base" } }).place).toBeNull();
    const official = { province: "Bali", regency: "Kota Denpasar" };
    expect(parseStored({ ...ok, place: { ...place, official } }).place).toEqual({ ...place, official });
    expect(parseStored({ ...ok, place: { ...place, official: { province: "Mars", regency: "X" } } }).place).toEqual(place);
    expect(parseStored({ ...ok, place: { ...place, lat: 200 } }).place).toBeNull();
  });
  it("throws when there is nothing to salvage", () => expect(() => parseStored({ habits: null })).toThrow());
});
