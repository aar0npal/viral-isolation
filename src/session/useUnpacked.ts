import { useEffect, useState } from "react";

/** Reads what a link carries. Null when it is damaged. `unpack` must keep its identity between renders. */
export function useUnpacked<T>(packed: string, unpack: (packed: string) => Promise<T | null>): T | null | "loading" {
  const [found, setFound] = useState<T | null | "loading">("loading");
  useEffect(() => {
    let current = true;
    void unpack(packed).then((value) => {
      if (current) setFound(value);
    });
    return () => {
      current = false;
    };
  }, [packed, unpack]);
  return found;
}
