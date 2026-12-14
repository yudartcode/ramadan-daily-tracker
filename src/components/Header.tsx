import { pct } from "@/lib/stats";
import TotalProgress from "./TotalProgress";

type Props = { year: number; total: number; soFar: number | null; today: number | null; totalDays: number };

export default function Header({ year, total, soFar, today, totalDays }: Props) {
  return (
    <section className="flex items-center justify-between gap-4 rounded-2xl bg-hero p-5 text-on-hero shadow-sm sm:p-7">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-hero-accent">Habit Harian</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-4xl">
          RAMADAN <span className="text-hero-accent">{year}</span>
        </h1>
        <p className="mt-2 text-sm opacity-80">
          {today ? `Hari ke-${today} dari ${totalDays}` : "Di luar periode Ramadan yang diatur"}
        </p>
        {soFar !== null && <p className="mt-1 text-sm font-semibold">{pct(soFar)} sampai hari ini</p>}
      </div>
      <div className="rounded-full bg-surface p-1.5 text-foreground">
        <TotalProgress value={total} size={104} label="Sebulan" />
      </div>
    </section>
  );
}
