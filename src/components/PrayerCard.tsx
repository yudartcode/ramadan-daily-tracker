"use client";

import Link from "next/link";
import { isSameDay } from "date-fns";
import { useMinute } from "@/hooks/useMinute";
import { clock, prayerTimes } from "@/lib/prayer";
import { useRamadanStore } from "@/store/useRamadanStore";

function remaining(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} jam`, (m || !h) && `${m} menit`].filter(Boolean).join(" ");
}

export default function PrayerCard({ date }: { date: Date }) {
  const now = useMinute();
  const place = useRamadanStore((s) => s.place);

  if (!place) {
    return (
      <p className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
        <Link href="/settings#jadwal" className="font-medium text-primary underline">Pilih lokasi</Link> untuk melihat jadwal imsak,
        sholat, dan buka puasa.
      </p>
    );
  }

  const times = prayerTimes(place, date);
  if (times.length === 0) return null;
  const next = isSameDay(now, date) ? times.find((t) => t.at > now) : undefined;

  return (
    <section aria-label="Jadwal sholat" className="rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <h2 className="font-semibold">{place.label}</h2>
        {next && (
          <p>
            {next.key === "maghrib" ? "Buka puasa" : next.label} {remaining(Math.round((next.at.getTime() - now.getTime()) / 60_000))} lagi
          </p>
        )}
      </div>
      <dl className="grid grid-cols-4 gap-x-2 gap-y-3 text-center sm:grid-cols-7">
        {times.map((t) => (
          <div key={t.key} className={`rounded-lg py-1 ${t === next ? "bg-accent-soft" : ""}`}>
            <dt className={`text-xs ${t === next ? "text-accent-strong" : "text-muted"}`}>{t.label}</dt>
            <dd className="font-semibold tabular-nums">{clock(t.at, place.timeZone)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-muted">Perkiraan. Bisa selisih beberapa menit dari jadwal resmi Kemenag.</p>
    </section>
  );
}
