"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { applyThemeColor, useTheme } from "@/lib/theme";
import { changedElsewhere } from "@/store/safeStorage";
import { useRamadanStore } from "@/store/useRamadanStore";

/** App-wide side effects: sync between tabs, browser bar colour, offline support. */
export default function AppEffects() {
  const theme = useTheme();
  const pathname = usePathname();

  useEffect(() => applyThemeColor(theme), [theme, pathname]);

  useEffect(() => {
    const sync = () => {
      if (changedElsewhere()) void useRamadanStore.persist.rehydrate();
    };
    sync();
    // A page frozen in the background misses `storage` events, so also check when it is shown.
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register(`${process.env.NEXT_PUBLIC_BASE_PATH}/sw.js?v=${process.env.NEXT_PUBLIC_BUILD_ID}`, { updateViaCache: "none" })
      .catch(() => {
        // Offline support is optional; the app works without it.
      });
  }, []);

  return null;
}
