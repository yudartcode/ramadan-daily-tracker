import { describe, expect, it } from "vitest";
import { periodAt } from "./dates";
import { defaultStartDate } from "./defaults";

describe("defaultStartDate", () => {
  it.each([
    [new Date(2027, 2, 9, 23), "2027-02-08"], // day 30
    [new Date(2027, 2, 10, 6, 30), "2028-01-28"], // day 31, before 07:00 (still day 30 in UTC)
    [new Date(2030, 5, 1), "2030-12-26"], // second Ramadan of 2030
    [new Date(2033, 1, 1), "2033-11-23"],
  ])("%s", (now, expected) => expect(defaultStartDate(now)).toBe(expected));

  it("skips a finished 29-day season", () => {
    expect(defaultStartDate(new Date(2027, 2, 9), "2027-02-08")).toBe("2028-01-28");
  });
  it("skips the same season when its start was moved by a day", () => {
    expect(defaultStartDate(new Date(2027, 2, 9), "2027-02-07")).toBe("2028-01-28");
  });
});

describe("periodAt", () => {
  const s = { year: 2027, startDate: "2027-02-08", totalDays: 30 as const };
  it("before, during, after", () => {
    expect(periodAt(s, new Date(2027, 1, 6))).toMatchObject({ state: "before", openDays: 0, startsIn: 2 });
    expect(periodAt(s, new Date(2027, 1, 15))).toMatchObject({ state: "during", day: 8, openDays: 8 });
    expect(periodAt(s, new Date(2027, 3, 1))).toMatchObject({ state: "after", day: null, openDays: 30 });
  });
});
