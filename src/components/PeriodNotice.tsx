"use client";

import { formatDayDate, periodAt } from "@/lib/dates";
import { defaultStartDate } from "@/lib/defaults";
import { useToday } from "@/hooks/useToday";
import { useRamadanStore } from "@/store/useRamadanStore";
import { withUndo } from "@/store/undo";

/** Tells the user why nothing can be ticked yet, or offers the next season once this one is over. */
export default function PeriodNotice() {
  const now = useToday();
  const { settings, startNextSeason } = useRamadanStore();
  const period = periodAt(settings, now);
  if (period.state === "during") return null;

  const box = "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 text-sm";
  if (period.state === "before") {
    return (
      <p className={box}>
        Ramadan dimulai {period.startsIn} hari lagi, {formatDayDate(settings, 1, "EEEE, d MMMM yyyy")}. Habit bisa
        dicentang mulai hari itu. Tanggalnya bisa diubah di Pengaturan.
      </p>
    );
  }
  const nextYear = defaultStartDate(now, settings.startDate).slice(0, 4);
  return (
    <div className={box}>
      <p className="min-w-0 flex-1 basis-60">
        Ramadan {settings.year} sudah selesai. Simpan ke arsip dan siapkan Ramadan {nextYear} dengan habit yang sama?
      </p>
      <button
        className="rounded-lg bg-primary px-4 py-2 font-medium text-surface"
        onClick={() => withUndo(`Ramadan ${settings.year} diarsipkan.`, startNextSeason)}
      >
        Siapkan Ramadan {nextYear}
      </button>
    </div>
  );
}
