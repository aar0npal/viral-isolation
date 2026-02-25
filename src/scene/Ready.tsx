import { useEffect } from "react";

/** Put this beside models that load inside `<Suspense>`. It reports once they have had a frame to appear. */
export function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(onReady);
    });
    return () => cancelAnimationFrame(frame);
  }, [onReady]);
  return null;
}
