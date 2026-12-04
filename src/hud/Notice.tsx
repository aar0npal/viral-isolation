import { useEffect, useState } from "react";

/** A word from the game that goes away by itself. A lost connection stays until it is back. */
export function Notice({ notice, connected }: { notice: { text: string } | null; connected: boolean }) {
  const [hidden, setHidden] = useState<object | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setHidden(notice), 3200);
    return () => clearTimeout(timer);
  }, [notice]);
  const text = connected ? (notice && notice !== hidden ? notice.text : null) : "Connection lost. Reconnecting…";
  return (
    <output className="absolute inset-x-0 top-28 flex justify-center px-4">
      {text && (
        <p className="bg-gate shadow-ink rounded-md border-2 border-black px-4 py-2 text-xl font-semibold text-black">
          {text}
        </p>
      )}
    </output>
  );
}
