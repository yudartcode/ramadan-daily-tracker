"use client";

import { setTheme, useTheme, type ThemePref } from "@/lib/theme";

const OPTIONS: { value: ThemePref; label: string; icon: string }[] = [
  { value: "system", label: "Sistem", icon: "◐" },
  { value: "light", label: "Terang", icon: "☀" },
  { value: "dark", label: "Gelap", icon: "☾" },
];

export default function ThemeSelector() {
  const theme = useTheme();

  // Radio group keyboard pattern: arrows move the selection, Tab enters and leaves the group.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = OPTIONS.findIndex((o) => o.value === theme);
    const next = (i + step + OPTIONS.length) % OPTIONS.length;
    setTheme(OPTIONS[next].value);
    (e.currentTarget.children[next] as HTMLElement).focus();
  };

  return (
    <div role="radiogroup" aria-label="Tema" onKeyDown={onKeyDown} className="grid grid-cols-3 gap-1 rounded-xl bg-background p-1">
      {OPTIONS.map((o) => {
        const active = theme === o.value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => setTheme(o.value)}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
              active ? "bg-primary font-medium text-surface shadow-sm" : "text-muted hover:text-foreground"
            }`}
          >
            <span aria-hidden>{o.icon}</span>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
