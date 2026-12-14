"use client";

import { formatDayDate } from "@/lib/dates";
import { habitScore, pct, totalProgress } from "@/lib/stats";
import { useRamadanStore } from "@/store/useRamadanStore";
import { withUndo } from "@/store/undo";

export default function ArchiveList() {
  const { archives, removeArchive } = useRamadanStore();
  if (archives.length === 0) {
    return <p className="text-sm text-muted">Belum ada arsip. Setelah Ramadan selesai, catatannya bisa disimpan di sini.</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {archives.map(({ id, settings, ...log }) => (
        <li key={id} className="rounded-xl border border-border p-3 text-sm">
          <details>
            <summary className="cursor-pointer font-medium">
              Ramadan {settings.year}: {pct(totalProgress(log, settings.totalDays))}
            </summary>
            <p className="mt-2 text-xs text-muted">
              {formatDayDate(settings, 1, "d MMMM yyyy")} – {formatDayDate(settings, settings.totalDays, "d MMMM yyyy")}
              {log.excused.length > 0 && `, ${log.excused.length} hari uzur`}
            </p>
            <ul className="mt-2 flex flex-col gap-1">
              {log.habits.map((h) => (
                <li key={h.id} className="flex justify-between gap-3">
                  <span className="min-w-0 break-words">{h.name}</span>
                  <span className="tabular-nums">{habitScore(log, h, settings.totalDays)}</span>
                </li>
              ))}
            </ul>
            <button
              className="mt-3 text-danger underline"
              onClick={() =>
                confirm(`Hapus arsip Ramadan ${settings.year}?`) &&
                withUndo(`Arsip Ramadan ${settings.year} dihapus.`, () => removeArchive(id))
              }
            >
              Hapus arsip {settings.year}
            </button>
          </details>
        </li>
      ))}
    </ul>
  );
}
