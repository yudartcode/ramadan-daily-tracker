"use client";

import { useRef, useState } from "react";
import { parseISO } from "date-fns";
import ArchiveList from "@/components/ArchiveList";
import HabitEditor from "@/components/HabitEditor";
import Loading from "@/components/Loading";
import PlacePicker from "@/components/PlacePicker";
import ReminderExport from "@/components/ReminderExport";
import ThemeSelector from "@/components/ThemeSelector";
import YearSelect from "@/components/YearSelect";
import { useHydrated } from "@/hooks/useHydrated";
import { exportBackup } from "@/lib/backup";
import { formatDate } from "@/lib/dates";
import { isIsoDate, parseImport } from "@/lib/validate";
import { useRamadanStore } from "@/store/useRamadanStore";
import { withUndo } from "@/store/undo";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const inputCls = "w-full rounded-lg border border-control bg-background px-3 py-2 text-sm";

export default function SettingsView() {
  const hydrated = useHydrated();
  const { settings, habits, archives, lastExportAt, updateSettings, importData, reset } = useRamadanStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  if (!hydrated) return <Loading />;

  const changeStart = (startDate: string) => {
    if (!isIsoDate(startDate)) return;
    // Keep the label in step, unless the user chose their own (for example a Hijri year).
    const followed = settings.year === Number(settings.startDate.slice(0, 4));
    updateSettings({ startDate, year: followed ? Number(startDate.slice(0, 4)) : settings.year });
  };

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const data: unknown = JSON.parse(await file.text());
      const parsed = parseImport(data);
      if (!confirm("Impor akan menimpa semua data saat ini. Lanjutkan?")) return;
      withUndo("Data diganti dengan isi file.", () => importData(parsed));
      setMsg("Data berhasil diimpor.");
    } catch (err) {
      const reason = err instanceof SyntaxError ? "file bukan JSON yang valid" : (err as Error).message;
      setMsg(`Gagal mengimpor: ${reason}. Data saat ini tidak berubah.`);
    }
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Pengaturan</h1>

      <Card title="Tampilan">
        <p className="mb-3 text-sm text-muted">Pilih tema terang, gelap, atau ikuti pengaturan sistem perangkat.</p>
        <ThemeSelector />
      </Card>

      <Card title="Periode Ramadan">
        <div className="grid gap-4 sm:grid-cols-3">
          <YearSelect className={inputCls} year={settings.year} onChange={(year) => updateSettings({ year })} />
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">Tanggal 1 Ramadan</span>
            <input
              type="date"
              className={inputCls}
              value={settings.startDate}
              onChange={(e) => changeStart(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted">Jumlah hari</span>
            <select
              className={inputCls}
              value={settings.totalDays}
              onChange={(e) => updateSettings({ totalDays: Number(e.target.value) as 29 | 30 })}
            >
              <option value={29}>29 hari</option>
              <option value={30}>30 hari</option>
            </select>
          </label>
        </div>
      </Card>

      <Card title={`Daftar Habit (${habits.length})`}>
        <HabitEditor />
      </Card>

      <Card title="Jadwal Sholat">
        <PlacePicker />
      </Card>

      <Card title="Pengingat">
        <ReminderExport />
      </Card>

      <Card title={`Arsip Ramadan (${archives.length})`}>
        <ArchiveList />
      </Card>

      <Card title="Data">
        <p className="mb-3 text-sm text-muted">Data tersimpan di browser ini saja. Ekspor untuk backup atau pindah perangkat. Lokasi tidak ikut diekspor.</p>
        <p className="mb-3 text-sm">
          Backup terakhir: {lastExportAt ? formatDate(parseISO(lastExportAt)) : "belum pernah"}
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-surface" onClick={exportBackup}>
            Ekspor JSON
          </button>
          <button className="rounded-lg border border-border px-4 py-2 text-sm" onClick={() => fileRef.current?.click()}>
            Impor JSON
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
          <button
            className="rounded-lg border border-danger px-4 py-2 text-sm text-danger"
            onClick={() => confirm("Reset semua data ke default, termasuk arsip?") && withUndo("Semua data direset.", reset)}
          >
            Reset data
          </button>
        </div>
        <p role="status" className="mt-3 text-sm empty:hidden">{msg}</p>
      </Card>
    </div>
  );
}
