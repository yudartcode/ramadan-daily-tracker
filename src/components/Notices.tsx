"use client";

import { download } from "@/lib/backup";
import { readDamagedCopy, useStorageIssue, type StorageIssue } from "@/store/safeStorage";
import { applyUndo, dismissUndo, useUndo } from "@/store/undo";

const ISSUE_TEXT: Record<StorageIssue, string> = {
  damaged: "Data tersimpan rusak dan tidak bisa dibaca, jadi aplikasi mulai dari awal. Salinan data lama masih disimpan.",
  blocked: "Browser memblokir penyimpanan. Perubahan akan hilang saat halaman ditutup.",
  full: "Perubahan terakhir gagal disimpan karena penyimpanan browser penuh. Ekspor data di Pengaturan agar tidak hilang.",
};

const linkBtn = "shrink-0 font-semibold underline";

export function StorageNotice() {
  const issue = useStorageIssue((s) => s.issue);
  if (!issue) return null;
  return (
    <div role="alert" className="border-b border-border bg-accent-soft text-sm text-foreground">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <p className="min-w-0 flex-1 basis-60">{ISSUE_TEXT[issue]}</p>
        {issue === "damaged" && (
          <>
            <button className={linkBtn} onClick={() => download("ramadan-daily-rusak.json", readDamagedCopy() ?? "")}>
              Unduh salinan
            </button>
            <button className={linkBtn} onClick={() => useStorageIssue.setState({ issue: null })}>
              Tutup
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function UndoToast() {
  const undo = useUndo((s) => s.undo);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 sm:bottom-6">
      {undo && (
        <div className="pointer-events-auto flex max-w-full items-center gap-4 rounded-xl bg-foreground px-4 py-3 text-sm text-background shadow-lg">
          <span className="min-w-0 break-words">{undo.label}</span>
          <button className={linkBtn} onClick={applyUndo}>Urungkan</button>
          <button className="shrink-0 px-1" onClick={dismissUndo} aria-label="Tutup pesan">✕</button>
        </div>
      )}
    </div>
  );
}
