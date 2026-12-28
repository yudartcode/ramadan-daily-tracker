import Link from "next/link";
import { DAILY_AYAHS } from "@/lib/dailyAyahs";
import { ayahLabel, readerHref } from "@/lib/quran";

export default function DailyAyah({ day }: { day: number }) {
  const [surah, ayah, arabic, translation] = DAILY_AYAHS[(day - 1) % DAILY_AYAHS.length];
  const ref = { surah, ayah };
  return (
    <section className="rounded-xl border border-border bg-surface p-4">
      <h2 className="text-sm font-semibold">Ayat hari ke-{day}</h2>
      <p lang="ar" className="quran-text mt-2 text-2xl leading-loose">{arabic}</p>
      <p className="mt-2 text-sm">{translation}</p>
      <Link href={readerHref(ref)} className="mt-3 inline-block text-sm text-primary underline">QS. {ayahLabel(ref)}</Link>
    </section>
  );
}
