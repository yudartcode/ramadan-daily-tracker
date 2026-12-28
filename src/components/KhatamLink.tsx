"use client";

import Link from "next/link";
import { useKhatam } from "@/hooks/useKhatam";
import { ayahLabel, readerHref, resumeAt, TOTAL_PAGES } from "@/lib/quran";
import { useRamadanStore } from "@/store/useRamadanStore";

/** Shortcut on the daily page back to where the user stopped reading. */
export default function KhatamLink() {
  const { progress } = useKhatam();
  const last = useRamadanStore((s) => s.quran.last);
  if (!progress || progress.finished) return null;
  const next = resumeAt(last, progress.page);
  return (
    <Link href={readerHref(next)} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm hover:border-primary">
      <span>
        <span className="font-medium text-primary">Lanjut khatam: {ayahLabel(next)}</span>
        <span className="block text-muted">
          Halaman {progress.page} dari {TOTAL_PAGES} selesai
        </span>
      </span>
      <span aria-hidden>→</span>
    </Link>
  );
}
