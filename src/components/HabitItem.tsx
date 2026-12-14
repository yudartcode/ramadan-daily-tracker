import { MAX_AMOUNT, type Habit } from "@/lib/types";

type Props = {
  habit: Habit;
  checked: boolean;
  amount: number;
  streak: number;
  locked: boolean;
  onToggle: () => void;
  onAmount: (amount: number) => void;
};

const stepBtn = "size-9 rounded-lg border border-control bg-surface text-lg leading-none disabled:opacity-40";

export default function HabitItem({ habit, checked, amount, streak, locked, onToggle, onAmount }: Props) {
  const { name, kind, target, unit } = habit;
  const set = (n: number) => onAmount(Math.min(MAX_AMOUNT, Math.max(0, n)));

  return (
    <li
      className={`rounded-xl border transition ${checked ? "border-primary bg-primary-soft" : "border-border bg-surface"} ${
        locked ? "text-muted" : "hover:border-primary"
      }`}
    >
      <label className={`flex items-center gap-3 px-4 py-3.5 ${locked ? "cursor-not-allowed" : "cursor-pointer"}`}>
        <input type="checkbox" className="habit-check shrink-0" checked={checked} disabled={locked} onChange={onToggle} />
        <span className={`min-w-0 flex-1 break-words font-medium ${checked ? "text-primary" : ""}`}>
          {name}
          {kind === "optional" && <span className="ml-2 text-xs font-normal text-muted">opsional</span>}
        </span>
        {streak > 1 && (
          <span className="shrink-0 text-xs text-accent-strong">
            <span aria-hidden>🔥</span> {streak} hari
          </span>
        )}
      </label>
      {kind === "target" && (
        <div className="flex items-center gap-2 px-4 pb-3 pl-12 text-sm">
          <button className={stepBtn} disabled={locked || amount === 0} onClick={() => set(amount - 1)} aria-label={`Kurangi ${name}`}>−</button>
          <input
            className="h-9 w-16 rounded-lg border border-control bg-surface text-center tabular-nums"
            inputMode="numeric"
            maxLength={4}
            aria-label={`Jumlah ${name}`}
            placeholder="0"
            disabled={locked}
            value={amount || ""}
            onChange={(e) => set(Number(e.target.value.replace(/\D/g, "")))}
          />
          <button className={stepBtn} disabled={locked} onClick={() => set(amount + 1)} aria-label={`Tambah ${name}`}>+</button>
          <span className="min-w-0 break-words text-muted">dari {target} {unit}</span>
        </div>
      )}
    </li>
  );
}
