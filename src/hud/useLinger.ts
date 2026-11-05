import { useEffect, useState } from "react";

/** Follows a value, but holds on to the old one for a moment after it changes. */
export function useLinger<T>(value: T, ms: number): T {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (value === shown) return;
    const timer = setTimeout(() => setShown(value), ms);
    return () => clearTimeout(timer);
  }, [value, shown, ms]);
  return shown;
}
