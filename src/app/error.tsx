"use client";

import { useEffect } from "react";
import { download } from "@/lib/backup";
import { STORAGE_KEY } from "@/store/safeStorage";

const btn = "rounded-lg border border-border bg-surface px-4 py-2 text-sm";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  const downloadRaw = () => {
    try {
      download("ramadan-daily-data-mentah.json", localStorage.getItem(STORAGE_KEY) ?? "");
    } catch {
      alert("Penyimpanan browser tidak bisa dibaca.");
    }
  };

  const resetAll = () => {
    if (!confirm("Hapus semua data di browser ini? Tindakan ini tidak bisa dibatalkan.")) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage is blocked; reloading is all we can do.
    }
    location.reload();
  };

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <h1 className="text-2xl font-bold">Terjadi kesalahan</h1>
      <p className="text-sm text-muted">Coba lagi dulu. Jika tetap gagal, unduh datamu sebelum melakukan reset.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-surface" onClick={() => retry()}>
          Coba lagi
        </button>
        <button className={btn} onClick={downloadRaw}>Unduh data</button>
        <button className={`${btn} text-danger`} onClick={resetAll}>Reset data</button>
      </div>
    </div>
  );
}
