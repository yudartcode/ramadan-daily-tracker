"use client";

import { useEffect, useState } from "react";

/** Runs `load` once `enabled`, with a retry after failure. `load` must be stable; give the component a `key` to start over. */
export function useLoad<T>(load: () => Promise<T>, enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let current = true;
    load().then(
      (result) => current && setData(result),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [load, enabled, attempt]);

  const retry = () => {
    setFailed(false);
    setAttempt(attempt + 1);
  };
  return { data, failed, retry };
}
