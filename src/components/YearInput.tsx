"use client";

import { useState } from "react";
import { isYear, MAX_YEAR, MIN_YEAR } from "@/lib/validate";

/** Keeps what is being typed separate from the saved year, so partial input is never stored. */
export default function YearInput({ year, onCommit, className }: { year: number; onCommit: (year: number) => void; className: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && !isYear(Number(draft));

  const commit = () => {
    if (draft !== null && !invalid) onCommit(Number(draft));
    setDraft(null);
  };

  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-muted">Tahun (label)</span>
      <input
        inputMode="numeric"
        maxLength={4}
        className={className}
        value={draft ?? String(year)}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        aria-invalid={invalid}
      />
      {invalid && <span className="text-xs text-danger">Isi {MIN_YEAR}–{MAX_YEAR}.</span>}
    </label>
  );
}
