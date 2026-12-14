"use client";

import { useState } from "react";
import { MAX_HABIT_NAME, MAX_UNIT, type Habit, type HabitKind } from "@/lib/types";
import { isAmount } from "@/lib/validate";
import { useRamadanStore } from "@/store/useRamadanStore";
import { withUndo } from "@/store/undo";

const inputCls = "min-w-0 flex-1 rounded-lg border border-control bg-background px-3 py-2 text-sm";
const iconBtn = "rounded-md px-2 py-1.5 text-muted hover:bg-primary-soft disabled:opacity-30";

const KIND_LABELS: Record<HabitKind, string> = { daily: "Harian", optional: "Opsional", target: "Target angka" };
const DEFAULT_TARGET = 10;

/** Text field that saves on blur, so half-typed values never reach the store. */
function DraftInput({ value, onCommit, ...rest }: { value: string; onCommit: (v: string) => void } & Omit<React.ComponentProps<"input">, "value">) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null) onCommit(draft.trim());
    setDraft(null);
  };
  return (
    <input
      {...rest}
      value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && commit()}
    />
  );
}

function KindFields({ habit }: { habit: Habit }) {
  const updateHabit = useRamadanStore((s) => s.updateHabit);
  const field = "rounded-lg border border-control bg-background px-2 py-1 text-xs";
  return (
    <div className="flex basis-full flex-wrap items-center gap-1.5 pl-7.5">
      <select
        className={field}
        aria-label={`Jenis ${habit.name}`}
        value={habit.kind}
        onChange={(e) => {
          const kind = e.target.value as HabitKind;
          updateHabit(habit.id, kind === "target" ? { kind, target: habit.target ?? DEFAULT_TARGET } : { kind });
        }}
      >
        {Object.entries(KIND_LABELS).map(([kind, label]) => (
          <option key={kind} value={kind}>{label}</option>
        ))}
      </select>
      {habit.kind === "target" && (
        <>
          <DraftInput
            className={`${field} w-16`}
            inputMode="numeric"
            maxLength={4}
            aria-label={`Target ${habit.name}`}
            value={String(habit.target)}
            onCommit={(v) => {
              const target = Number(v);
              if (isAmount(target) && target > 0) updateHabit(habit.id, { target });
            }}
          />
          <DraftInput
            className={`${field} w-28`}
            placeholder="satuan, mis. halaman"
            maxLength={MAX_UNIT}
            aria-label={`Satuan ${habit.name}`}
            value={habit.unit ?? ""}
            onCommit={(v) => updateHabit(habit.id, { unit: v || undefined })}
          />
          <span className="text-xs text-muted">per hari</span>
        </>
      )}
    </div>
  );
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function HabitRow({ habit, index, count, onError }: { habit: Habit; index: number; count: number; onError: (msg: string | null) => void }) {
  const { habits, renameHabit, removeHabit, moveHabit } = useRamadanStore();
  /** Text being typed; null when not editing, so changes from other tabs show up. */
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    const name = draft.trim();
    setDraft(null);
    if (name === habit.name) return onError(null);
    if (!name) return onError("Nama habit tidak boleh kosong. Nama lama dikembalikan.");
    if (habits.some((h) => h.id !== habit.id && sameName(h.name, name))) {
      return onError(`Habit "${name}" sudah ada. Nama lama dikembalikan.`);
    }
    onError(null);
    renameHabit(habit.id, name);
  };

  return (
    <li className="flex flex-wrap items-center gap-1.5 pb-1.5">
      <span className="w-6 text-right text-xs tabular-nums text-muted">{index + 1}</span>
      <input
        className={inputCls}
        value={draft ?? habit.name}
        maxLength={MAX_HABIT_NAME}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") setDraft(null);
        }}
        aria-label={`Nama habit ${index + 1}`}
      />
      <button className={iconBtn} onClick={() => moveHabit(habit.id, -1)} disabled={index === 0} aria-label={`Naikkan ${habit.name}`}>↑</button>
      <button className={iconBtn} onClick={() => moveHabit(habit.id, 1)} disabled={index === count - 1} aria-label={`Turunkan ${habit.name}`}>↓</button>
      <button
        className="rounded-md px-2 py-1.5 text-danger hover:bg-red-500/10"
        onClick={() =>
          confirm(`Hapus "${habit.name}" beserta datanya?`) &&
          withUndo(`"${habit.name}" dihapus.`, () => removeHabit(habit.id))
        }
        aria-label={`Hapus ${habit.name}`}
      >
        ✕
      </button>
      <KindFields habit={habit} />
    </li>
  );
}

export default function HabitEditor() {
  const { habits, addHabit } = useRamadanStore();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (habits.some((h) => sameName(h.name, name))) return setError(`Habit "${name.trim()}" sudah ada.`);
    addHabit(name);
    setName("");
    setError(null);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        Harian dihitung setiap hari. Opsional hanya menambah skor, tidak pernah menurunkan. Target angka selesai setelah
        jumlahnya tercapai.
      </p>
      <ul className="flex flex-col gap-1.5">
        {habits.map((h, i) => (
          <HabitRow key={h.id} habit={h} index={i} count={habits.length} onError={setError} />
        ))}
      </ul>
      <form onSubmit={submit} className="flex gap-2">
        <input
          className={inputCls}
          placeholder="Nama habit baru, mis. Sholat Rawatib"
          aria-label="Nama habit baru"
          maxLength={MAX_HABIT_NAME}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-surface disabled:opacity-40" disabled={!name.trim()}>
          Tambah
        </button>
      </form>
      <p role="status" className="text-sm text-danger empty:hidden">{error}</p>
    </div>
  );
}
