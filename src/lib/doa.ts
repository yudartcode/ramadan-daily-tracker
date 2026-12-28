import { cachedJson } from "./cachedJson";

export type Doa = { id: number; group: string; name: string; arabic: string; latin: string; translation: string; about: string };

/** Names as used by EQuran.id. */
export const DOA_IFTAR = "Doa Berbuka Puasa";
export const DOA_LAILATUL_QADAR = "Doa Malam Lailatul Qadar";

export function parseDoa(x: unknown): Doa[] {
  const rows = (x as { data?: unknown } | null)?.data;
  if (!Array.isArray(rows)) throw new Error("invalid list");
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const list = rows.flatMap((r: Record<string, unknown> | null) => {
    const doa = {
      id: Number(r?.id), group: text(r?.grup), name: text(r?.nama), arabic: text(r?.ar), latin: text(r?.tr),
      translation: text(r?.idn), about: text(r?.tentang),
    };
    return Number.isInteger(doa.id) && doa.name && doa.arabic ? [doa] : [];
  });
  if (list.length === 0) throw new Error("empty list");
  return list;
}

export const loadDoa = () => cachedJson("doa-v1", "https://equran.id/api/doa", parseDoa);
