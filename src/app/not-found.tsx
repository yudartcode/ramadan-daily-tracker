import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <h1 className="text-2xl font-bold">Halaman tidak ditemukan</h1>
      <p className="text-sm text-muted">Alamat yang dibuka tidak ada di Ramadan Daily.</p>
      <Link href="/today" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-surface">
        Buka Hari Ini
      </Link>
    </div>
  );
}
