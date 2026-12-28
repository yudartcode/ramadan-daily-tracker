"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Dashboard", icon: "▦" },
  { href: "/today", label: "Hari Ini", icon: "✓" },
  { href: "/quran", label: "Al-Qur'an", icon: "۞" },
  { href: "/doa", label: "Doa", icon: "✦" },
  { href: "/settings", label: "Pengaturan", icon: "⚙" },
];

export default function Nav() {
  // The static export uses trailing slashes ("/today/").
  const pathname = usePathname().replace(/(.)\/$/, "$1");
  const isCurrent = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  return (
    <>
      <header className="sticky top-0 z-30 hidden border-b border-border bg-background/90 backdrop-blur sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-semibold text-primary">
            <span aria-hidden className="text-accent text-xl">☾</span> Ramadan Daily
          </Link>
          <nav aria-label="Utama" className="flex gap-1">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isCurrent(l.href) ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 text-sm transition ${
                  isCurrent(l.href)
                    ? "bg-primary text-surface"
                    : "text-muted hover:bg-primary-soft hover:text-foreground"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <nav aria-label="Utama" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-surface/95 backdrop-blur sm:hidden">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={isCurrent(l.href) ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${
              isCurrent(l.href) ? "text-primary font-semibold" : "text-muted"
            }`}
          >
            <span aria-hidden className="text-lg leading-none">{l.icon}</span>
            {l.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
