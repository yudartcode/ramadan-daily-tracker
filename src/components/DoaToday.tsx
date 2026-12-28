"use client";

import Link from "next/link";
import { useState } from "react";
import { useLoad } from "@/hooks/useLoad";
import { DOA_IFTAR, DOA_LAILATUL_QADAR, loadDoa } from "@/lib/doa";
import DoaFailed from "./DoaFailed";
import DoaText from "./DoaText";

/** A dua that fits the day. Its text is only loaded when opened. */
export default function DoaToday({ day }: { day: number }) {
  return (
    <>
      {day > 20 && <DoaCard name={DOA_LAILATUL_QADAR} />}
      <DoaCard name={DOA_IFTAR} />
    </>
  );
}

function DoaCard({ name }: { name: string }) {
  const [opened, setOpened] = useState(false);
  const { data: list, failed, retry } = useLoad(loadDoa, opened);
  const doa = list?.find((d) => d.name === name);
  return (
    <details className="rounded-xl border border-border bg-surface px-4 py-3" onToggle={(e) => e.currentTarget.open && setOpened(true)}>
      <summary className="cursor-pointer text-sm font-medium">{name}</summary>
      <div className="mt-3">
        {failed ? <DoaFailed retry={retry} /> : doa ? <DoaText doa={doa} /> : <p className="text-sm text-muted">{list ? "Doa tidak ditemukan." : "Memuat…"}</p>}
        <Link href="/doa" className="mt-3 inline-block text-sm text-primary underline">Semua doa</Link>
      </div>
    </details>
  );
}
