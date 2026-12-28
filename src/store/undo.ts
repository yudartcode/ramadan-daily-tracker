"use client";

import { create } from "zustand";
import type { AppData } from "@/lib/types";
import { pickData, useRamadanStore } from "./useRamadanStore";

type Undo = { label: string; before: AppData; after: AppData } | null;

export const useUndo = create<{ undo: Undo }>(() => ({ undo: null }));

/** Runs a destructive action and offers to take it back until the data changes again. */
export function withUndo(label: string, action: () => void) {
  const before = pickData(useRamadanStore.getState());
  action();
  useUndo.setState({ undo: { label, before, after: pickData(useRamadanStore.getState()) } });
}

export const dismissUndo = () => useUndo.setState({ undo: null });

export function applyUndo() {
  const { undo } = useUndo.getState();
  dismissUndo();
  if (undo) useRamadanStore.getState().restore(undo.before);
}

// Restoring a snapshot after newer edits would erase them, so any later change drops the offer.
useRamadanStore.subscribe((s) => {
  const { undo } = useUndo.getState();
  if (!undo) return;
  const { after } = undo;
  const edited = (["habits", "checks", "amounts", "excused", "settings", "archives", "quran", "place"] as const).some((k) => s[k] !== after[k]);
  if (edited) dismissUndo();
});
