"use client";

import Link from "next/link";
import { useState } from "react";
import KhatamCard from "@/components/KhatamCard";
import Loading from "@/components/Loading";
import { useHydrated } from "@/hooks/useHydrated";
import { useKhatam } from "@/hooks/useKhatam";
import { ayahLabel, juzStart, readerHref, resumeAt, SURAHS, TOTAL_JUZ } from "@/lib/quran";
import { useRamadanStore } from "@/store/useRamadanStore";

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export default function QuranView() {
  const hydrated = useHydrated();
  const { progress } = useKhatam();
  const { last, bookmarks } = useRamadanStore((s) => s.quran);
  const toggleBookmark = useRamadanStore((s) => s.toggleBookmark);
  const [query, setQuery] = useState("");
  if (!hydrated) return <Loading />;

  const next = progress && !progress.finished ? resumeAt(last, progress.page) : last;
  const q = normalize(query);
  const found = SURAHS.filter((s) => String(s.number) === q || normalize(s.name).includes(q) || normalize(s.meaning).includes(q));

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Al-Qur&apos;an</h1>

      {next && (
        <Link href={readerHref(next)} className="flex items-center justify-between gap-3 rounded-2xl bg-hero p-5 text-on-hero">
          <span>
            <span className="block text-xs uppercase tracking-[0.2em] text-hero-accent">Lanjutkan membaca</span>
            <span className="mt-1 block text-xl font-bold">{ayahLabel(next)}</span>
          </span>
          <span aria-hidden className="text-xl">→</span>
        </Link>
      )}

      <KhatamCard />

      {bookmarks.length > 0 && (
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-2 font-semibold">Bookmark ({bookmarks.length})</h2>
          <ul className="divide-y divide-border">
            {bookmarks.map((b) => (
              <li key={`${b.surah}:${b.ayah}`} className="flex items-center justify-between gap-3">
                <Link href={readerHref(b)} className="min-w-0 flex-1 py-2.5 text-sm font-medium text-primary">{ayahLabel(b)}</Link>
                <button className="px-3 py-2 text-sm text-muted" aria-label={`Hapus bookmark ${ayahLabel(b)}`} onClick={() => toggleBookmark(b)}>✕</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="rounded-2xl border border-border bg-surface p-5">
        <summary className="cursor-pointer font-semibold">Buka per juz</summary>
        <ul className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
          {Array.from({ length: TOTAL_JUZ }, (_, i) => (
            <li key={i}>
              <Link href={readerHref(juzStart(i + 1))} aria-label={`Juz ${i + 1}`} className="block rounded-lg border border-border py-2 text-center text-sm tabular-nums hover:border-primary">
                {i + 1}
              </Link>
            </li>
          ))}
        </ul>
      </details>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Daftar Surah</h2>
        <input
          type="search"
          aria-label="Cari surah"
          placeholder="Cari nama, arti, atau nomor surah"
          className="w-full rounded-lg border border-control bg-surface px-3 py-2 text-sm"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <ul className="grid gap-2 sm:grid-cols-2">
          {found.map((s) => (
            <li key={s.number}>
              <Link href={readerHref({ surah: s.number, ayah: 1 })} prefetch={false} className="flex h-full items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 hover:border-primary">
                <span className="w-7 shrink-0 text-sm tabular-nums text-muted">{s.number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{s.name}</span>
                  <span className="block text-xs text-muted">{s.meaning} · {s.ayahs} ayat</span>
                </span>
                <span lang="ar" className="quran-text shrink-0 text-xl">{s.arabic}</span>
              </Link>
            </li>
          ))}
        </ul>
        {found.length === 0 && <p className="text-sm text-muted">Surah tidak ditemukan.</p>}
      </section>
    </div>
  );
}
