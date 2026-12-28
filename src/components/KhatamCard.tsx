"use client";

import Link from "next/link";
import { useState } from "react";
import { useKhatam } from "@/hooks/useKhatam";
import { findTilawahHabit, juzOf, khatamProgress, resumeAt, TOTAL_PAGES } from "@/lib/quran";
import { MAX_KHATAM } from "@/lib/types";
import { useRamadanStore } from "@/store/useRamadanStore";
import { withUndo } from "@/store/undo";

const inputCls = "w-full rounded-lg border border-control bg-background px-3 py-2 text-sm";
const primaryBtn = "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-surface disabled:opacity-40";

/** Page number from free text, or null when it is not a page. Empty means `empty`. */
function toPage(text: string, empty: number | null): number | null {
  if (text.trim() === "") return empty;
  const n = Number(text);
  return Number.isInteger(n) && n >= 0 && n <= TOTAL_PAGES ? n : null;
}

function Plan({ day, totalDays }: { day: number; totalDays: number }) {
  const habits = useRamadanStore((s) => s.habits);
  const startKhatam = useRamadanStore((s) => s.startKhatam);
  const [times, setTimes] = useState(1);
  const [text, setText] = useState("");
  const page = toPage(text, 0);
  const dailyPages = Math.max(1, khatamProgress({ times, start: page ?? 0 }, [], day, totalDays).quota);
  const habit = findTilawahHabit(habits);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (page !== null) withUndo("Target khatam dibuat.", () => startKhatam({ times, page, dailyPages }));
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          Target selama Ramadan
          <select className={inputCls} value={times} onChange={(e) => setTimes(Number(e.target.value))}>
            {Array.from({ length: MAX_KHATAM }, (_, i) => (
              <option key={i} value={i + 1}>{i + 1}× khatam</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Sudah selesai sampai halaman
          <input className={inputCls} inputMode="numeric" placeholder="0" value={text} aria-invalid={page === null} onChange={(e) => setText(e.target.value)} />
        </label>
      </div>
      <p className="text-sm text-muted" role="status">
        {page === null
          ? `Isi halaman 0 sampai ${TOTAL_PAGES}.`
          : `Sekitar ${dailyPages} halaman per hari. ${
              habit ? `Dicatat di habit "${habit.name}", yang targetnya menjadi ${dailyPages} halaman.` : 'Dicatat di habit baru "Khatam Al-Qur\'an".'
            }`}
      </p>
      <button className={`${primaryBtn} self-start`} disabled={page === null}>Buat target</button>
    </form>
  );
}

export default function KhatamCard() {
  const { khatam, progress, day, startsIn, totalDays } = useKhatam();
  const { quran, onboarded, setKhatamPage, stopKhatam } = useRamadanStore();
  const [text, setText] = useState("");
  const page = toPage(text, null);

  let body: React.ReactNode;
  if (!khatam || !progress) {
    if (!onboarded) {
      body = (
        <p className="text-sm text-muted">
          <Link href="/today" className="font-medium text-primary underline">Siapkan Ramadanmu</Link> dulu untuk membuat target khatam.
        </p>
      );
    } else if (day === null) {
      body = <p className="text-sm text-muted">Periode Ramadan sudah selesai. Target bisa dibuat setelah periode berikutnya disiapkan.</p>;
    } else body = <Plan day={day} totalDays={totalDays} />;
  } else {
    const { total, goal, round, page: donePages, quota, today, finished } = progress;
    const fraction = Math.floor((total / goal) * 100);
    body = (
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-2xl font-bold tabular-nums">
            {donePages} <span className="text-base font-normal text-muted">dari {TOTAL_PAGES} halaman</span>
          </p>
          <p className="text-sm text-muted">
            {khatam.times > 1 && `Khatam ke-${round} dari ${khatam.times} · `}
            {finished ? "selesai" : `Juz ${juzOf(resumeAt(quran.last, donePages))}`} · {fraction}%
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-primary-soft" role="progressbar" aria-label="Progres khatam" aria-valuemin={0} aria-valuemax={100} aria-valuenow={fraction}>
            <div className="h-full rounded-full bg-primary" style={{ width: `${fraction}%` }} />
          </div>
        </div>
        <p className="text-sm">
          {finished
            ? "Alhamdulillah, target khatam tercapai."
            : day === null
              ? `Ramadan selesai. Tersisa ${goal - total} halaman.`
              : day === 0
                ? `Ramadan dimulai ${startsIn} hari lagi. Perlu sekitar ${quota} halaman per hari.`
                : today >= quota
                  ? `Hari ini ${today} halaman. Target hari ini (${quota}) tercapai.`
                  : `Hari ini ${today} dari ${quota} halaman agar khatam tepat waktu.`}
        </p>
        {day !== null && (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (page === null) return;
              withUndo(`Khatam: sampai halaman ${page}.`, () => setKhatamPage(page, day));
              setText("");
            }}
          >
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
              <span className="text-muted">Baca di mushaf? Selesai sampai halaman</span>
              <input className={inputCls} inputMode="numeric" placeholder={String(donePages)} value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            <button className={primaryBtn} disabled={page === null}>Simpan</button>
          </form>
        )}
        <button className="self-start text-sm text-danger underline" onClick={() => withUndo("Target khatam dihapus. Catatan habit tetap ada.", stopKhatam)}>
          Hapus target
        </button>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="mb-3 font-semibold">Target Khatam</h2>
      {body}
      <p className="mt-4 text-xs text-muted">Halaman mengikuti mushaf Madinah ({TOTAL_PAGES} halaman). Mushaf lain bisa sedikit berbeda.</p>
    </section>
  );
}
