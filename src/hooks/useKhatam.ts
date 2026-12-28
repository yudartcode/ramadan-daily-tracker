"use client";

import { periodAt } from "@/lib/dates";
import { khatamProgress } from "@/lib/quran";
import { useRamadanStore } from "@/store/useRamadanStore";
import { useToday } from "./useToday";

/** The khatam plan and where it stands. `day` is 0 before Ramadan and null after it, when nothing is recorded. */
export function useKhatam() {
  const now = useToday();
  const settings = useRamadanStore((s) => s.settings);
  const khatam = useRamadanStore((s) => s.quran.khatam);
  const row = useRamadanStore((s) => (khatam ? s.amounts[khatam.habitId] : undefined));
  const { state, day: today, startsIn } = periodAt(settings, now);
  const day = state === "after" ? null : (today ?? 0);
  const progress = khatam && khatamProgress(khatam, row, day ?? settings.totalDays, settings.totalDays);
  return { khatam, progress, day, startsIn, totalDays: settings.totalDays };
}
