"use client";

import { useState } from "react";
import DoaFailed from "@/components/DoaFailed";
import DoaText from "@/components/DoaText";
import Loading from "@/components/Loading";
import { useLoad } from "@/hooks/useLoad";
import { loadDoa } from "@/lib/doa";

const field = "w-full rounded-lg border border-control bg-surface px-3 py-2 text-sm";

export default function DoaView() {
  const { data: list, failed, retry } = useLoad(loadDoa);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = (list ?? []).filter((d) => {
    const text = `${d.name} ${d.group} ${d.translation}`.toLowerCase();
    return (!group || d.group === group) && words.every((w) => text.includes(w));
  });

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Doa Harian</h1>
      {failed ? (
        <DoaFailed retry={retry} />
      ) : !list ? (
        <Loading />
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <input type="search" aria-label="Cari doa" placeholder="Cari doa" className={field} value={query} onChange={(e) => setQuery(e.target.value)} />
            <select aria-label="Kelompok doa" className={field} value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="">Semua kelompok</option>
              {[...new Set(list.map((d) => d.group))].sort().map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <p role="status" className="text-sm text-muted">{found.length} doa</p>
          <ul className="flex flex-col gap-2">
            {found.map((d) => (
              <li key={d.id}>
                <details className="rounded-xl border border-border bg-surface px-4 py-3">
                  <summary className="cursor-pointer font-medium">{d.name}</summary>
                  <div className="mt-3"><DoaText doa={d} /></div>
                </details>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="text-xs text-muted">
        Sumber: <a href="https://equran.id" target="_blank" rel="noreferrer" className="underline">EQuran.id</a>. Tersimpan di perangkat setelah dimuat.
      </p>
    </div>
  );
}
