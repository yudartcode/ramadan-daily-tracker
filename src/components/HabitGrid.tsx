"use client";

import { useLayoutEffect, useRef } from "react";
import { PHASES } from "@/lib/types";
import { dayPercent, habitPercent, habitScore, tally } from "@/lib/stats";
import type { Log } from "@/lib/types";

type Props = {
  log: Log;
  totalDays: number;
  today: number | null;
  /** Days that may be ticked; later ones are in the future. */
  openDays: number;
  onToggle: (habitId: string, day: number) => void;
};

export default function HabitGrid({ log, totalDays, today, openDays, onToggle }: Props) {
  const { habits, checks, excused } = log;
  const scroller = useRef<HTMLDivElement>(null);
  const todayCol = useRef<HTMLTableCellElement>(null);
  const nameCol = useRef<HTMLTableCellElement>(null);

  // Bring today next to the sticky name column, with one earlier day for context.
  useLayoutEffect(() => {
    if (!scroller.current || !todayCol.current || !nameCol.current) return;
    const cell = todayCol.current.getBoundingClientRect();
    scroller.current.scrollLeft += cell.left - nameCol.current.getBoundingClientRect().right - cell.width;
  }, [today]);

  const days = Array.from({ length: totalDays }, (_, i) => i + 1);
  const phaseOf = (d: number) => PHASES.findIndex((p) => d >= p.from && d <= p.to);
  const cellBg = (d: number) =>
    d === today ? "bg-accent-soft" : phaseOf(d) === 1 ? "bg-primary-soft/40" : "";
  const phaseBorder = (d: number) => (d > 1 && phaseOf(d) !== phaseOf(d - 1) ? "border-l-2 border-l-border" : "");

  return (
    <section className="min-w-0 rounded-2xl border border-border bg-surface">
      <div className="flex items-baseline justify-between px-4 pt-4 pb-2">
        <h2 className="font-semibold">Habit Harian</h2>
        <span className="text-xs text-muted">Klik kotak untuk menandai</span>
      </div>
      <div ref={scroller} className="overflow-x-auto pb-2">
        <table className="w-max min-w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-[11px] uppercase tracking-wide text-muted">
              <td className="sticky left-0 z-10 bg-surface" />
              {PHASES.map((p) => {
                const span = Math.max(0, Math.min(p.to, totalDays) - p.from + 1);
                return span ? (
                  <th key={p.label} colSpan={span} className="border-b border-border px-1 py-1.5 font-medium normal-case">
                    {p.label}
                  </th>
                ) : null;
              })}
              <td className="sticky right-0 z-10 bg-surface" />
            </tr>
            <tr className="text-[11px] text-muted">
              <th ref={nameCol} className="sticky left-0 z-10 border-b border-border bg-surface px-4 py-1.5 text-left font-medium">Habit</th>
              {days.map((d) => (
                <th key={d} ref={d === today ? todayCol : undefined} aria-current={d === today ? "date" : undefined} className={`border-b border-border px-1 py-1.5 font-medium tabular-nums ${cellBg(d)} ${phaseBorder(d)} ${d === today ? "text-accent-strong font-bold" : ""}`}>
                  {d}
                  {excused.includes(d) && <span className="block text-[9px] font-normal leading-none">uzur</span>}
                </th>
              ))}
              <th className="sticky right-0 z-10 border-b border-l border-border bg-surface px-2 py-1.5 font-medium">%</th>
            </tr>
          </thead>
          <tbody>
            {habits.map((h) => {
              const p = habitPercent(log, h, totalDays);
              return (
                <tr key={h.id} className="group">
                  <th
                    scope="row"
                    title={h.name}
                    className="sticky left-0 z-10 max-w-[8.5rem] truncate border-b border-border bg-surface px-4 py-1.5 text-left font-medium group-hover:bg-primary-soft sm:max-w-xs"
                  >
                    {h.name}
                  </th>
                  {days.map((d) => {
                    const checked = checks[h.id]?.[d - 1] === true;
                    const future = d > openDays;
                    return (
                      <td key={d} className={`border-b border-border p-0 text-center ${cellBg(d)} ${phaseBorder(d)} ${future ? "opacity-50" : ""}`}>
                        {/* The label fills the cell, which makes the tap target larger than the box. */}
                        <label className={`block px-1 py-1 ${future && !checked ? "" : "cursor-pointer"}`}>
                          <input
                            type="checkbox"
                            className="habit-check align-middle"
                            aria-label={`${h.name} hari ke-${d}`}
                            checked={checked}
                            disabled={future && !checked}
                            onChange={() => onToggle(h.id, d)}
                          />
                        </label>
                      </td>
                    );
                  })}
                  <td className="sticky right-0 z-10 border-b border-l border-border bg-surface px-2 py-1.5">
                    <div className="flex items-center gap-2">
                      <div className={`hidden h-1.5 w-12 overflow-hidden rounded-full bg-primary-soft ${h.kind === "optional" ? "" : "sm:block"}`}>
                        <div className="h-full bg-primary" style={{ width: `${p * 100}%` }} />
                      </div>
                      <span className="ml-auto w-10 text-right text-xs tabular-nums">{habitScore(log, h, totalDays)}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
            <tr className="text-xs font-semibold">
              <td className="sticky left-0 z-10 bg-surface px-4 py-2 text-muted">Harian</td>
              {days.map((d) => (
                <td key={d} className={`px-0.5 py-2 text-center tabular-nums text-[10px] ${cellBg(d)} ${phaseBorder(d)}`}>
                  {tally(log, d, d).due === 0 ? "–" : Math.round(dayPercent(log, d) * 100)}
                </td>
              ))}
              <td className="sticky right-0 z-10 border-l border-border bg-surface" />
            </tr>
          </tbody>
        </table>
      </div>
      {habits.length === 0 && (
        <p className="px-4 pb-4 text-sm text-muted">Belum ada habit. Tambahkan di halaman Pengaturan.</p>
      )}
    </section>
  );
}
