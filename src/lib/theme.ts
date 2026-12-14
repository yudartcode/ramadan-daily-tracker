"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./themeScript";

export type ThemePref = "system" | "light" | "dark";

export const THEME_COLORS = { light: "#0f6b4f", dark: "#0d1714" };

/** The layout's theme-color tags follow the OS; make them follow a forced theme too. */
export function applyThemeColor(pref: ThemePref) {
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const own = meta.media.includes("dark") ? "dark" : "light";
    meta.content = THEME_COLORS[pref === "system" ? own : pref];
  }
}

const EVENT = "ramadan-daily:theme-change";

function read(): ThemePref {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function setTheme(pref: ThemePref) {
  const root = document.documentElement;
  if (pref === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", pref);
  try {
    if (pref === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {
    // storage unavailable: theme still applies for this session
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_KEY) return;
    const t = read();
    if (t === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", t);
    cb();
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useTheme(): ThemePref {
  return useSyncExternalStore(subscribe, read, () => "system");
}
