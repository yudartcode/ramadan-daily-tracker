"use client";

import { useState } from "react";
import { CORE_HABIT_NAMES, defaultHabits } from "@/lib/defaults";
import { isIsoDate } from "@/lib/validate";
import { useRamadanStore } from "@/store/useRamadanStore";

const inputCls = "w-full rounded-lg border border-control bg-background px-3 py-2 text-sm";

/** First run: confirm the period and pick habits. Everything can be changed later in settings. */
export default function Setup() {
  const { settings, finishSetup } = useRamadanStore();
  const [startDate, setStartDate] = useState(settings.startDate);
  const [totalDays, setTotalDays] = useState<29 | 30>(settings.totalDays);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set(CORE_HABIT_NAMES));
  const options = defaultHabits();

  const toggle = (name: string) => {
    const next = new Set(picked);
    if (!next.delete(name)) next.add(name);
    setPicked(next);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isIsoDate(startDate)) return;
    finishSetup({
      settings: { year: Number(startDate.slice(0, 4)), startDate, totalDays },
      habits: options.filter((h) => picked.has(h.name)),
    });
  };

  return (
    <form onSubmit={submit} className="mx-auto flex max-w-xl flex-col gap-5 rounded-2xl border border-border bg-surface p-5">
      <div>
        <h1 className="text-2xl font-bold">Siapkan Ramadanmu</h1>
        <p className="mt-1 text-sm text-muted">Semua pilihan ini bisa diubah nanti di Pengaturan.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          Tanggal 1 Ramadan
          <input type="date" required className={inputCls} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Jumlah hari
          <select className={inputCls} value={totalDays} onChange={(e) => setTotalDays(e.target.value === "29" ? 29 : 30)}>
            <option value={29}>29 hari</option>
            <option value={30}>30 hari</option>
          </select>
        </label>
      </div>
      <p className="-mt-3 text-xs text-muted">Tanggal ini perkiraan. Sesuaikan dengan pengumuman resmi.</p>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Habit yang ingin dicatat ({picked.size})</legend>
        <div className="grid gap-1 sm:grid-cols-2">
          {options.map((h) => (
            <label key={h.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-primary-soft">
              <input type="checkbox" className="habit-check" checked={picked.has(h.name)} onChange={() => toggle(h.name)} />
              {h.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-surface disabled:opacity-40" disabled={picked.size === 0}>
          Mulai
        </button>
        <button type="button" className="rounded-lg border border-border px-4 py-2 text-sm" onClick={() => finishSetup()}>
          Lewati, pakai semua habit
        </button>
      </div>
    </form>
  );
}
