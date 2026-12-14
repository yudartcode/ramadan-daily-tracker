"use client";

import { differenceInCalendarDays, parseISO } from "date-fns";
import { exportBackup } from "@/lib/backup";
import { activeDays } from "@/lib/stats";
import { useToday } from "@/hooks/useToday";
import { useRamadanStore } from "@/store/useRamadanStore";

const EVERY_DAYS = 7;
const MIN_ACTIVE_DAYS = 3;

export default function BackupReminder() {
  const now = useToday();
  const { settings, habits, checks, excused, lastExportAt, backupSnoozedAt, snoozeBackup } = useRamadanStore();
  const recent = [lastExportAt, backupSnoozedAt].some(
    (t) => t !== null && differenceInCalendarDays(now, parseISO(t)) < EVERY_DAYS,
  );
  if (recent || activeDays({ habits, checks, excused }, settings.totalDays) < MIN_ACTIVE_DAYS) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 text-sm">
      <p className="min-w-0 flex-1 basis-60">
        Catatanmu hanya tersimpan di browser ini. {lastExportAt ? "Backup terakhir sudah lebih dari seminggu." : "Belum pernah di-backup."}
      </p>
      <div className="flex gap-2">
        <button className="rounded-lg border border-border px-4 py-2" onClick={snoozeBackup}>Nanti</button>
        <button className="rounded-lg bg-primary px-4 py-2 font-medium text-surface" onClick={exportBackup}>Backup sekarang</button>
      </div>
    </div>
  );
}
