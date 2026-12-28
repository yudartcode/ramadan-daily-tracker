"use client";

import { useEffect, useState } from "react";
import { eachMonthOfInterval, format } from "date-fns";
import { loadMonth, officialTimes, zoneOf, type OfficialDays } from "@/lib/official";
import { prayerTimes, type PrayerTime } from "@/lib/prayer";
import { useRamadanStore } from "@/store/useRamadanStore";

export type DaySchedule = { times: PrayerTime[]; zone: string; official: boolean };
export type Schedule = {
  label: string;
  /** calculated: no Kemenag schedule was asked for. failed: it was, but could not be loaded. */
  status: "calculated" | "loading" | "official" | "failed";
  /** The Kemenag times when loaded, otherwise calculated on the device. */
  on: (date: Date) => DaySchedule;
};

/** Prayer times for the chosen place between two dates, or null without a place. */
export function useSchedule(from: Date, to: Date): Schedule | null {
  const place = useRamadanStore((s) => s.place);
  const months = eachMonthOfInterval({ start: from, end: to }).map((d) => format(d, "yyyy-MM")).join();
  const province = place?.official?.province;
  const regency = place?.official?.regency;
  const key = `${province}|${regency}|${months}`;
  const [loaded, setLoaded] = useState<{ key: string; days: OfficialDays | null } | null>(null);

  useEffect(() => {
    if (!province || !regency) return;
    let current = true;
    const load = () =>
      Promise.all(months.split(",").map((m) => loadMonth({ province, regency }, m))).then(
        (parts) => current && setLoaded({ key, days: Object.assign({}, ...parts) as OfficialDays }),
        () => current && setLoaded({ key, days: null }),
      );
    void load();
    window.addEventListener("online", load);
    return () => {
      current = false;
      window.removeEventListener("online", load);
    };
  }, [province, regency, months, key]);

  if (!place) return null;
  const { official } = place;
  const result = loaded?.key === key ? loaded : null;
  return {
    label: official?.regency ?? place.label,
    status: !official ? "calculated" : !result ? "loading" : result.days ? "official" : "failed",
    on: (date) => {
      const times = official && result?.days && officialTimes(result.days, format(date, "yyyy-MM-dd"), zoneOf(official));
      return times
        ? { times, zone: zoneOf(official), official: true }
        : { times: prayerTimes(place, date), zone: place.timeZone, official: false };
    },
  };
}
