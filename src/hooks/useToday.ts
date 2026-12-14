"use client";

import { useSyncExternalStore } from "react";
import { format, parseISO } from "date-fns";

function subscribe(cb: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const arm = () => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(() => {
      cb();
      arm();
    }, midnight.getTime() - now.getTime() + 50);
  };
  // Timers are paused while a phone sleeps, so check again when the page is shown.
  const onVisible = () => {
    clearTimeout(timer);
    cb();
    arm();
  };
  arm();
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", onVisible);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", onVisible);
  };
}

/** Today's local date (at 00:00). Re-renders when the calendar day changes. */
export function useToday(): Date {
  return parseISO(
    useSyncExternalStore(
      subscribe,
      () => format(new Date(), "yyyy-MM-dd"),
      () => "2000-01-01",
    ),
  );
}
