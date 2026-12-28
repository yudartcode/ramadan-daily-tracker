"use client";

import { useEffect, useRef, useState } from "react";
import { ayahLabel, SURAHS } from "@/lib/quran";
import { audioUrl, QARIS } from "@/lib/recitation";
import { useRamadanStore } from "@/store/useRamadanStore";

/** Plays a surah ayah by ayah, going on by itself until the last one. */
export function useRecitation(surah: number) {
  const qari = useRamadanStore((s) => s.quran.qari);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [ayah, setAyah] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  // An audio element keeps playing after it is removed from the page.
  useEffect(() => {
    const audio = audioRef.current;
    return () => audio?.pause();
  }, []);

  const start = () => {
    // Rejects when replaced by another ayah (harmless) or unplayable (reported by onError).
    audioRef.current?.play().catch(() => {});
  };

  const play = (n: number, by = qari) => {
    const audio = audioRef.current;
    if (!audio) return;
    setAyah(n);
    setFailed(false);
    // Set here and not through props: phones only allow sound that starts within the tap itself.
    audio.src = audioUrl(by, { surah, ayah: n });
    start();
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: ayahLabel({ surah, ayah: n }),
        artist: QARIS.find((q) => q.id === by)?.name,
      });
    }
  };

  const stop = () => {
    audioRef.current?.pause();
    setAyah(null);
    setFailed(false);
  };

  const resume = () => (failed && ayah ? play(ayah) : start());
  const last = SURAHS[surah - 1].ayahs;

  return {
    ayah,
    paused,
    failed,
    play,
    stop,
    resume,
    pause: () => audioRef.current?.pause(),
    audioProps: {
      ref: audioRef,
      onPlay: () => setPaused(false),
      onPause: () => setPaused(true),
      onError: () => setFailed(true),
      onEnded: () => {
        if (ayah === null) return;
        if (ayah >= last) return stop();
        play(ayah + 1);
        document.getElementById(`ayat-${ayah + 1}`)?.scrollIntoView({ block: "center" });
      },
    },
  };
}
