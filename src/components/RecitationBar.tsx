"use client";

import type { useRecitation } from "@/hooks/useRecitation";
import { ayahLabel, SURAHS } from "@/lib/quran";
import { QARIS } from "@/lib/recitation";
import { useRamadanStore } from "@/store/useRamadanStore";

const btn = "size-10 shrink-0 rounded-lg border border-control disabled:opacity-40";

/** Controls of the ayah being played. Kept in view while reading, above the phone navigation. */
export default function RecitationBar({ surah, recitation }: { surah: number; recitation: ReturnType<typeof useRecitation> }) {
  const qari = useRamadanStore((s) => s.quran.qari);
  const setReader = useRamadanStore((s) => s.setReader);
  const { ayah, paused, failed, play, pause, resume, stop } = recitation;
  if (ayah === null) return null;
  const halted = paused || failed;

  return (
    <section aria-label="Murottal" className="sticky bottom-20 z-20 rounded-xl border border-primary bg-surface p-3 text-sm shadow-lg sm:bottom-4">
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate font-medium">{ayahLabel({ surah, ayah })}</p>
        <button className={btn} aria-label="Ayat sebelumnya" disabled={ayah <= 1} onClick={() => play(ayah - 1)}>⏮︎</button>
        <button className={btn} aria-label={halted ? "Lanjutkan" : "Jeda"} onClick={halted ? resume : pause}>{halted ? "▶︎" : "⏸︎"}</button>
        <button className={btn} aria-label="Ayat berikutnya" disabled={ayah >= SURAHS[surah - 1].ayahs} onClick={() => play(ayah + 1)}>⏭︎</button>
        <button className={btn} aria-label="Tutup murottal" onClick={stop}>✕</button>
      </div>
      <select
        aria-label="Qari"
        className="mt-2 w-full rounded-lg border border-control bg-background px-2 py-1.5"
        value={qari}
        onChange={(e) => {
          setReader({ qari: e.target.value });
          play(ayah, e.target.value);
        }}
      >
        {QARIS.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
      </select>
      {failed && <p role="alert" className="mt-2">Audio belum bisa diputar. Periksa koneksi internet, lalu tekan Lanjutkan.</p>}
    </section>
  );
}
