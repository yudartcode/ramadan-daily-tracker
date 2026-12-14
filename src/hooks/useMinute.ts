"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribe(cb: () => void) {
  // Check often, but re-render only when the minute (the snapshot) changes.
  const timer = setInterval(cb, 5_000);
  document.addEventListener("visibilitychange", cb);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", cb);
  };
}

/** Current time, rounded down to the minute. */
export function useMinute(): Date {
  return new Date(
    useSyncExternalStore(
      subscribe,
      () => Math.floor(Date.now() / MINUTE) * MINUTE,
      () => 0,
    ),
  );
}
