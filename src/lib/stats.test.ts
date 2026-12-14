import { describe, expect, it } from "vitest";
import { todayDay } from "./dates";
import { activeDays, dayPercent, habitPercent, habitScore, rangePercent, streak, tally, totalProgress } from "./stats";
import type { Habit, Log } from "./types";

const a: Habit = { id: "a", name: "Sahur", kind: "daily" };
const b: Habit = { id: "b", name: "Puasa", kind: "daily" };
const opt: Habit = { id: "o", name: "Sedekah", kind: "optional" };
const row = (days: number[]) => {
  const r: boolean[] = [];
  for (const d of days) r[d - 1] = true;
  return r;
};
const log: Log = { habits: [a, b], checks: { a: row([1, 2, 3, 4, 5]), b: row([1, 2, 3, 4]) }, excused: [] };

describe("stats", () => {
  it("dayPercent", () => {
    expect(dayPercent(log, 1)).toBe(1);
    expect(dayPercent(log, 5)).toBe(0.5);
    expect(dayPercent(log, 6)).toBe(0);
    expect(dayPercent({ ...log, habits: [] }, 1)).toBe(0);
  });
  it("habitPercent out of totalDays", () => {
    expect(habitPercent(log, a, 30)).toBeCloseTo(5 / 30);
    expect(habitPercent(log, { ...a, id: "missing" }, 30)).toBe(0);
  });
  it("total = all checks / (habits * days)", () => {
    expect(totalProgress(log, 30)).toBeCloseTo(9 / 60);
  });
  it("rangePercent per phase", () => {
    expect(rangePercent(log, 1, 10)).toBeCloseTo(9 / 20);
    expect(rangePercent(log, 11, 20)).toBe(0);
  });
  it("ignores checks of removed habits", () => {
    expect(totalProgress({ ...log, habits: [a] }, 30)).toBeCloseTo(5 / 30);
  });
  it("activeDays", () => expect(activeDays(log, 30)).toBe(5));
});

describe("optional habits", () => {
  it("never lower the score, and count when done", () => {
    expect(tally({ ...log, habits: [a, opt] }, 1, 1)).toEqual({ done: 1, due: 1 });
    expect(tally({ ...log, habits: [a, opt], checks: { o: [true] } }, 1, 1)).toEqual({ done: 1, due: 2 });
  });
  it("show a count instead of a percentage", () => {
    expect(habitScore({ ...log, checks: { o: [true, true] } }, opt, 30)).toBe("2×");
    expect(habitScore(log, a, 10)).toBe("50.0%");
  });
});

describe("excused days", () => {
  it("leave the score alone, but ticks on them still count", () => {
    expect(rangePercent({ ...log, excused: [6, 7] }, 1, 7)).toBeCloseTo(9 / 10);
    expect(tally({ ...log, excused: [5] }, 5, 5)).toEqual({ done: 1, due: 1 });
    expect(tally({ ...log, excused: [6] }, 6, 6)).toEqual({ done: 0, due: 0 });
  });
});

describe("streak", () => {
  it("ends at the first missed day", () => {
    expect(streak(log, "a", 5)).toBe(5);
    expect(streak(log, "b", 5)).toBe(0);
    expect(streak(log, "b", 4)).toBe(4);
  });
  it("ignores an unticked today, but not an unticked past day", () => {
    expect(streak(log, "b", 5, 5)).toBe(4);
    expect(streak(log, "b", 5, 6)).toBe(0);
    expect(streak(log, "b", 4, 4)).toBe(4);
  });
  it("skips excused days without counting them", () => {
    const l = { ...log, checks: { a: row([1, 2, 5]) }, excused: [3, 4] };
    expect(streak(l, "a", 5)).toBe(3);
    expect(streak({ ...l, excused: [3] }, "a", 5)).toBe(1);
  });
});

describe("todayDay", () => {
  const s = { year: 2026, startDate: "2026-02-18", totalDays: 30 as const };
  it("returns 1 on start date", () => expect(todayDay(s, new Date(2026, 1, 18, 23))).toBe(1));
  it("returns last day", () => expect(todayDay(s, new Date(2026, 2, 19))).toBe(30));
  it("null before / after", () => {
    expect(todayDay(s, new Date(2026, 1, 17))).toBeNull();
    expect(todayDay(s, new Date(2026, 2, 20))).toBeNull();
  });
  it("respects 29 days", () => expect(todayDay({ ...s, totalDays: 29 }, new Date(2026, 2, 19))).toBeNull());
});
