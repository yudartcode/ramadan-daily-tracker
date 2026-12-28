import { useRamadanStore } from "@/store/useRamadanStore";

export function download(filename: string, text: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportBackup() {
  // `place` is left out on purpose: backup files get shared, and a location is personal.
  const { settings, habits, checks, amounts, excused, archives, quran, markExported } = useRamadanStore.getState();
  download(`ramadan-daily-${settings.year}.json`, JSON.stringify({ settings, habits, checks, amounts, excused, archives, quran }, null, 2));
  markExported();
}
