"use client";

import Link from "next/link";
import Loading from "@/components/Loading";
import ScheduleSource from "@/components/ScheduleSource";
import { useHydrated } from "@/hooks/useHydrated";
import { useSchedule } from "@/hooks/useSchedule";
import { useToday } from "@/hooks/useToday";
import { dateForDay, formatDate, todayDay } from "@/lib/dates";
import { clock } from "@/lib/prayer";
import { useRamadanStore } from "@/store/useRamadanStore";

export default function ScheduleView() {
  const hydrated = useHydrated();
  const now = useToday();
  const settings = useRamadanStore((s) => s.settings);
  const schedule = useSchedule(dateForDay(settings, 1), dateForDay(settings, settings.totalDays));
  if (!hydrated) return <Loading />;

  const today = todayDay(settings, now);
  const rows = Array.from({ length: settings.totalDays }, (_, i) => {
    const date = dateForDay(settings, i + 1);
    return { day: i + 1, date, ...(schedule?.on(date) ?? { times: [], zone: "UTC" }) };
  });
  const head = rows[0].times;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <Link href="/today" className="self-start text-sm text-primary underline">← Hari Ini</Link>
      <div>
        <h1 className="text-2xl font-bold">Jadwal Imsakiyah {settings.year}</h1>
        {schedule && <p className="text-sm text-muted">{schedule.label}</p>}
      </div>
      {!schedule || head.length === 0 ? (
        <p className="text-sm">
          <Link href="/settings#jadwal" className="font-medium text-primary underline">Pilih lokasi</Link> untuk melihat jadwal.
        </p>
      ) : (
        <>
          <ScheduleSource status={schedule.status} />
          <div tabIndex={0} role="region" aria-label="Tabel jadwal" className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full text-center text-sm tabular-nums">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th scope="col" className="sticky left-0 bg-surface px-3 py-2 text-left font-medium">Hari</th>
                  {head.map((t) => <th key={t.key} scope="col" className="px-2 py-2 font-medium">{t.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const tone = r.day === today ? "bg-accent-soft" : "bg-surface";
                  return (
                    <tr key={r.day} aria-current={r.day === today ? "date" : undefined} className={`border-b border-border last:border-0 ${tone}`}>
                      <th scope="row" className={`sticky left-0 whitespace-nowrap px-3 py-2 text-left font-medium ${tone}`}>
                        {r.day} <span className={`font-normal ${r.day === today ? "" : "text-muted"}`}>{formatDate(r.date, "EEE, d MMM")}</span>
                      </th>
                      {r.times.map((t) => (
                        <td key={t.key} className={`px-2 py-2 ${t.key === "imsak" || t.key === "maghrib" ? "font-semibold" : ""}`}>{clock(t.at, r.zone)}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">Tanggal mengikuti periode di Pengaturan. Sesuaikan dengan pengumuman resmi 1 Ramadan.</p>
        </>
      )}
    </div>
  );
}
