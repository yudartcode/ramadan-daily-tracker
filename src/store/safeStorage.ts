import { create } from "zustand";
import type { PersistStorage } from "zustand/middleware";
import type { AppData } from "@/lib/types";
import { parseStored } from "@/lib/validate";

export const STORAGE_KEY = "ramadan-daily:v1";
export const DAMAGED_KEY = "ramadan-daily:damaged";
export const STORAGE_VERSION = 1;

/** damaged: stored data unreadable; blocked: no access to localStorage; full: the last save failed. */
export type StorageIssue = "damaged" | "blocked" | "full";

export const useStorageIssue = create<{ issue: StorageIssue | null }>(() => ({ issue: null }));

const report = (issue: StorageIssue | null) => {
  if (useStorageIssue.getState().issue !== issue) useStorageIssue.setState({ issue });
};

/** Raw text this tab last read or wrote, to notice changes made by other tabs. */
let lastRaw: string | null = null;

/** Never throws: a storage problem must not take the app down, only be reported. */
export const safeStorage: PersistStorage<AppData> = {
  getItem: () => {
    if (typeof window === "undefined") return null;
    let raw: string | null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      report("blocked");
      return null;
    }
    lastRaw = raw;
    if (raw === null) return null;
    try {
      return { state: parseStored((JSON.parse(raw) as { state?: unknown })?.state), version: STORAGE_VERSION };
    } catch {
      try {
        localStorage.setItem(DAMAGED_KEY, raw);
      } catch {
        // No room for a copy; the original stays until the next save.
      }
      report("damaged");
      return null;
    }
  },
  setItem: (_name, value) => {
    const raw = JSON.stringify(value);
    try {
      localStorage.setItem(STORAGE_KEY, raw);
      lastRaw = raw;
      if (useStorageIssue.getState().issue === "full") report(null);
    } catch {
      if (useStorageIssue.getState().issue !== "blocked") report("full");
    }
  },
  removeItem: () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing stored that we can reach.
    }
  },
};

/** True when another tab saved something this tab has not loaded, and loading it loses nothing. */
export function changedElsewhere(): boolean {
  const { issue } = useStorageIssue.getState();
  if (issue === "full" || issue === "blocked") return false; // this tab holds unsaved changes
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw !== null && raw !== lastRaw;
  } catch {
    return false;
  }
}

export function readDamagedCopy(): string | null {
  try {
    return localStorage.getItem(DAMAGED_KEY);
  } catch {
    return null;
  }
}
