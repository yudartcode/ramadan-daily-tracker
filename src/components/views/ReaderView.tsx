"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Loading from "@/components/Loading";
import { useHydrated } from "@/hooks/useHydrated";
import RecitationBar from "@/components/RecitationBar";
import { useKhatam } from "@/hooks/useKhatam";
import { useLoad } from "@/hooks/useLoad";
import { useRecitation } from "@/hooks/useRecitation";
import { ayahLabel, isAyahRef, isPageStart, juzOf, pageOf, pagesDone, readerHref, sameAyah, SURAHS } from "@/lib/quran";
import { loadSurah, loadTafsir, type Ayah } from "@/lib/quranApi";
import type { AyahRef } from "@/lib/types";
import { useRamadanStore } from "@/store/useRamadanStore";
import { withUndo } from "@/store/undo";

const BISMILLAH = "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ";
const smallBtn = "rounded-lg border border-border px-3 py-2 text-xs hover:border-primary";

export default function ReaderView() {
  const hydrated = useHydrated();
  const params = useSearchParams();
  if (!hydrated) return <Loading />;

  const surah = Number(params.get("surat") ?? 1);
  if (!isAyahRef(surah, 1)) {
    return (
      <div className="mx-auto max-w-2xl py-10 text-center">
        <h1 className="text-2xl font-bold">Surah tidak ditemukan</h1>
        <Link href="/quran" className="mt-3 inline-block text-primary underline">Lihat daftar surah</Link>
      </div>
    );
  }
  const ayah = Number(params.get("ayat") ?? 1);
  return <Reader key={surah} surah={surah} target={isAyahRef(surah, ayah) ? ayah : 1} />;
}

function Reader({ surah, target }: { surah: number; target: number }) {
  const info = SURAHS[surah - 1];
  const load = useCallback(() => loadSurah(surah), [surah]);
  const { data: ayahs, failed, retry } = useLoad(load);
  // One request holds the tafsir of the whole surah, so it waits until the first ayah asks for it.
  const [wantTafsir, setWantTafsir] = useState(false);
  const loadNotes = useCallback(() => loadTafsir(surah), [surah]);
  const tafsir = useLoad(loadNotes, wantTafsir);
  const recitation = useRecitation(surah);
  const { showLatin, showTranslation } = useRamadanStore((s) => s.quran);
  const setReader = useRamadanStore((s) => s.setReader);

  useEffect(() => {
    if (ayahs && target > 1) document.getElementById(`ayat-${target}`)?.scrollIntoView();
  }, [ayahs, target]);

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href="/quran" className="self-start text-sm text-primary underline">← Daftar surah</Link>
      <header className="rounded-2xl bg-hero p-5 text-center text-on-hero">
        <h1 className="text-2xl font-bold">{info.name}</h1>
        <p className="text-sm opacity-80">{info.meaning} · {info.ayahs} ayat</p>
        {surah !== 1 && surah !== 9 && <p lang="ar" className="quran-text mt-3 text-3xl leading-loose">{BISMILLAH}</p>}
      </header>

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" className="habit-check" checked={showLatin} onChange={() => setReader({ showLatin: !showLatin })} />
          Latin
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" className="habit-check" checked={showTranslation} onChange={() => setReader({ showTranslation: !showTranslation })} />
          Terjemahan
        </label>
        {ayahs && recitation.ayah === null && (
          <button className="ml-auto font-medium text-primary underline" onClick={() => recitation.play(target)}>
            <span aria-hidden>▶︎</span> Putar {target > 1 ? `dari ayat ${target}` : "surah"}
          </button>
        )}
      </div>

      {failed ? (
        <div role="alert" className="rounded-xl border border-border bg-surface p-5 text-sm">
          <p>Surah ini belum bisa dimuat. Periksa koneksi internet. Surah yang pernah dibuka tetap bisa dibaca saat offline.</p>
          <button
            className="mt-3 rounded-lg bg-primary px-4 py-2 font-medium text-surface"
            onClick={retry}
          >
            Coba lagi
          </button>
        </div>
      ) : ayahs ? (
        <ol className="flex flex-col gap-3">
          {ayahs.map((a, i) => (
            <AyahItem
              key={i}
              verse={{ surah, ayah: i + 1 }}
              text={a}
              showLatin={showLatin}
              showTranslation={showTranslation}
              playing={recitation.ayah === i + 1}
              onPlay={() => recitation.play(i + 1)}
              tafsir={{ text: tafsir.data?.[i], failed: tafsir.failed, retry: tafsir.retry, open: () => setWantTafsir(true) }}
            />
          ))}
        </ol>
      ) : (
        <Loading />
      )}

      {/* No captions: the text being recited is on the page. */}
      <audio {...recitation.audioProps} />
      <RecitationBar surah={surah} recitation={recitation} />

      <nav aria-label="Surah lain" className="flex justify-between gap-3 text-sm">
        {surah > 1 ? <Link className={smallBtn} href={readerHref({ surah: surah - 1, ayah: 1 })}>← {SURAHS[surah - 2].name}</Link> : <span />}
        {surah < SURAHS.length && <Link className={smallBtn} href={readerHref({ surah: surah + 1, ayah: 1 })}>{SURAHS[surah].name} →</Link>}
      </nav>
      <p className="text-xs text-muted">
        Teks Arab, latin, terjemahan, dan tafsir: Kemenag RI melalui{" "}
        <a href="https://equran.id" target="_blank" rel="noreferrer" className="underline">EQuran.id</a>. Murottal diputar langsung dari sana dan butuh internet.
      </p>
    </article>
  );
}

type ItemProps = {
  verse: AyahRef;
  text: Ayah;
  showLatin: boolean;
  showTranslation: boolean;
  playing: boolean;
  onPlay: () => void;
  /** `open` starts loading; `text` is there once loaded. */
  tafsir: { text?: string; failed: boolean; retry: () => void; open: () => void };
};

function AyahItem({ verse, text, showLatin, showTranslation, playing, onPlay, tafsir }: ItemProps) {
  const { khatam, day } = useKhatam();
  const isLast = useRamadanStore((s) => sameAyah(s.quran.last, verse));
  const marked = useRamadanStore((s) => s.quran.bookmarks.some((b) => sameAyah(b, verse)));
  const readUpTo = useRamadanStore((s) => s.readUpTo);
  const toggleBookmark = useRamadanStore((s) => s.toggleBookmark);
  const label = ayahLabel(verse);
  const counts = khatam !== null && day !== null;

  return (
    <li id={`ayat-${verse.ayah}`} className="scroll-mt-4 sm:scroll-mt-20">
      {(isPageStart(verse) || verse.ayah === 1) && (
        <p className="py-2 text-center text-xs text-muted">Halaman {pageOf(verse)} · Juz {juzOf(verse)}</p>
      )}
      <div className={`rounded-xl border bg-surface p-4 ${playing ? "border-accent ring-1 ring-accent" : isLast ? "border-primary" : "border-border"}`}>
        <p lang="ar" className="quran-text text-3xl leading-[2.1]">{text.arabic}</p>
        {showLatin && <p className="mt-3 text-sm text-primary">{text.latin}</p>}
        {showTranslation && <p className="mt-2 text-sm">{text.translation}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="mr-auto text-xs text-muted">
            Ayat {verse.ayah}
            {isLast && <span className="font-semibold text-primary"> · terakhir dibaca</span>}
          </span>
          <button className={smallBtn} onClick={onPlay}>
            <span aria-hidden>▶︎</span> Putar<span className="sr-only"> {label}</span>
          </button>
          <button className={smallBtn} aria-pressed={marked} onClick={() => toggleBookmark(verse)}>
            <span aria-hidden>{marked ? "★" : "☆"}</span> Bookmark<span className="sr-only"> {label}</span>
          </button>
          <button
            className={smallBtn}
            onClick={() =>
              withUndo(
                counts ? `Khatam: sampai ${label}, ${pagesDone(verse)} halaman selesai.` : `Terakhir dibaca: ${label}.`,
                () => readUpTo(verse, counts ? day : null),
              )
            }
          >
            Baca sampai sini<span className="sr-only"> {label}</span>
          </button>
        </div>
        <details className="mt-3 text-sm" onToggle={(e) => e.currentTarget.open && tafsir.open()}>
          <summary className="cursor-pointer text-muted">Tafsir<span className="sr-only"> {label}</span></summary>
          {tafsir.failed ? (
            <p role="alert" className="mt-2">
              Tafsir belum bisa dimuat. <button className="font-medium text-primary underline" onClick={tafsir.retry}>Coba lagi</button>
            </p>
          ) : (
            <p className="mt-2 whitespace-pre-line">{tafsir.text ?? "Memuat…"}</p>
          )}
        </details>
      </div>
    </li>
  );
}
