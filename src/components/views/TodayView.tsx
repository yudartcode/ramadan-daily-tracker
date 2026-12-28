"use client";

import { useState } from "react";
import Loading from "@/components/Loading";
import TotalProgress from "@/components/TotalProgress";
import HabitItem from "@/components/HabitItem";
import DailyAyah from "@/components/DailyAyah";
import DoaToday from "@/components/DoaToday";
import KhatamLink from "@/components/KhatamLink";
import PeriodNotice from "@/components/PeriodNotice";
import PrayerCard from "@/components/PrayerCard";
import Setup from "@/components/Setup";
import { useHydrated } from "@/hooks/useHydrated";
import { useToday } from "@/hooks/useToday";
import { dateForDay, formatDayDate, periodAt } from "@/lib/dates";
import { dayPercent, streak, tally } from "@/lib/stats";
import { useRamadanStore } from "@/store/useRamadanStore";

export default function TodayView() {
  const hydrated = useHydrated();
  const now = useToday();
  const { settings, habits, checks, amounts, excused, toggle, setAmount, toggleExcused, onboarded } = useRamadanStore();
  const [picked, setPicked] = useState<number | null>(null);
  if (!hydrated) return <Loading />;
  if (!onboarded) return <Setup />;

  const { state, day: today, openDays } = periodAt(settings, now);
  const start = today ?? (state === "after" ? settings.totalDays : 1);
  const day = Math.min(settings.totalDays, Math.max(1, picked ?? start));
  const log = { habits, checks, excused };
  const { done, due } = tally(log, day, day);
  const isExcused = excused.includes(day);

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <section className="flex items-center justify-between rounded-2xl bg-hero p-5 text-on-hero">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-hero-accent">Ramadan {settings.year}</p>
          <h1 className="mt-1 text-3xl font-bold">Hari ke-{day}</h1>
          <p className="text-sm opacity-80">{formatDayDate(settings, day, "EEEE, d MMMM yyyy")}</p>
          <p className="mt-2 text-sm">
            {isExcused ? `${done} habit selesai, hari uzur` : `${done}/${due} habit selesai`}
          </p>
        </div>
        <div className="rounded-full bg-surface p-1.5 text-foreground">
          <TotalProgress value={dayPercent(log, day)} size={104} label={day === today ? "Hari ini" : `Hari ${day}`} />
        </div>
      </section>

      <PeriodNotice />

      <div className="flex items-center justify-between gap-2">
        <button
          className="rounded-lg border border-border bg-surface px-4 py-2 text-sm disabled:opacity-40"
          onClick={() => setPicked(day - 1)}
          disabled={day <= 1}
        >
          <span aria-hidden>←</span>
          <span className="sr-only sm:not-sr-only"> Sebelumnya</span>
        </button>
        {today && day !== today ? (
          <button className="text-sm font-medium text-primary underline" onClick={() => setPicked(null)}>
            Ke hari ini
          </button>
        ) : (
          <span className="text-center text-xs text-muted">{today ? "Hari ini" : "Di luar periode Ramadan"}</span>
        )}
        <button
          className="rounded-lg border border-border bg-surface px-4 py-2 text-sm disabled:opacity-40"
          onClick={() => setPicked(day + 1)}
          disabled={day >= settings.totalDays}
        >
          <span className="sr-only sm:not-sr-only">Berikutnya </span>
          <span aria-hidden>→</span>
        </button>
      </div>

      <PrayerCard date={dateForDay(settings, day)} />

      <KhatamLink />
      <DoaToday day={day} />

      <ul className="flex flex-col gap-2">
        {habits.map((h) => {
          const checked = checks[h.id]?.[day - 1] === true;
          return (
            <HabitItem
              key={h.id}
              habit={h}
              checked={checked}
              amount={amounts[h.id]?.[day - 1] ?? (checked ? (h.target ?? 0) : 0)}
              streak={streak(log, h.id, day, today)}
              // A future day cannot be ticked, but an old tick there can still be removed.
              locked={day > openDays && !checked}
              onToggle={() => toggle(h.id, day)}
              onAmount={(n) => setAmount(h.id, day, n)}
            />
          );
        })}
      </ul>
      {habits.length === 0 && <p className="text-sm text-muted">Belum ada habit. Tambahkan di Pengaturan.</p>}

      {(day <= openDays || isExcused) && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-dashed border-control px-4 py-3 text-sm">
          <input type="checkbox" className="habit-check shrink-0" checked={isExcused} onChange={() => toggleExcused(day)} />
          <span>
            <span className="font-medium">Hari uzur</span>
            <span className="block text-muted">
              Sakit, safar, haid, atau uzur lain. Habit yang tidak dicentang tidak menurunkan skor dan tidak memutus
              streak. Alasannya tidak dicatat.
            </span>
          </span>
        </label>
      )}

      <DailyAyah day={day} />
    </div>
  );
}
