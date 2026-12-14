"use client";

import { Bar, BarChart, CartesianGrid, Cell, Tooltip, XAxis, YAxis } from "recharts";

type Props = { data: { day: number; value: number; excused: boolean }[]; today: number | null; openDays: number };

export default function DailyChart({ data, today, openDays }: Props) {
  const passed = data.slice(0, openDays).filter((d) => !d.excused);
  const best = passed.reduce((a, b) => (b.value > a.value ? b : a), { day: 0, value: 0, excused: false });
  const average = passed.reduce((sum, d) => sum + d.value, 0) / (passed.length || 1);
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-semibold">Progres Harian</h2>
        <span className="text-xs text-muted">% habit selesai per hari</span>
      </div>
      <p className="sr-only">
        {best.value > 0
          ? `Rata-rata ${average.toFixed(1)}% dari ${passed.length} hari. Terbaik: hari ke-${best.day}, ${best.value.toFixed(1)}%.`
          : "Belum ada habit yang selesai."}
      </p>
      <div className="w-full min-w-0">
          <BarChart responsive style={{ width: "100%", height: 192 }} data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={10} stroke="var(--muted)" interval={0} tickFormatter={(d: number) => (d % 5 === 0 || d === 1 ? String(d) : "")} />
            <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={10} stroke="var(--muted)" tickFormatter={(v: number) => `${v}%`} />
            <Tooltip
              cursor={{ fill: "var(--primary-soft)" }}
              contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
              labelFormatter={(d) => `Hari ke-${d}${data[Number(d) - 1]?.excused ? " (uzur)" : ""}`}
              formatter={(v) => [`${Number(v).toFixed(1)}%`, "Selesai"]}
            />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {data.map((d) => (
                <Cell key={d.day} fill={d.day === today ? "var(--accent)" : "var(--primary)"} />
              ))}
            </Bar>
          </BarChart>
      </div>
    </section>
  );
}
