"use client";

import { useEffect, useRef, useState } from "react";

/**
 * True for `ms` after `key` changes (never on first render). Pass a string that changes whenever a filter does:
 * tables and charts show a skeleton while it is true, then the filtered result. Changing the key again restarts the wait.
 */
export function useFilterFlash(key: string, ms = 1000): boolean {
  const [loading, setLoading] = useState(false);
  const previous = useRef(key);

  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(timer);
  }, [key, ms]);

  return loading;
}
