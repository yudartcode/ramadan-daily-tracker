import type { Doa } from "@/lib/doa";

export default function DoaText({ doa }: { doa: Doa }) {
  return (
    <>
      <p lang="ar" className="quran-text text-2xl leading-loose">{doa.arabic}</p>
      {doa.latin && <p className="mt-3 text-sm text-primary">{doa.latin}</p>}
      {doa.translation && <p className="mt-2 text-sm">{doa.translation}</p>}
      {doa.about && (
        <details className="mt-3 text-sm text-muted">
          <summary className="cursor-pointer">Sumber dan keterangan</summary>
          <p className="mt-2 whitespace-pre-line break-words">{doa.about}</p>
        </details>
      )}
    </>
  );
}
