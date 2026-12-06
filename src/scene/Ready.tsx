import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

interface ReadyProps {
  /** Every shader is ready, so the first frame will not hold up the page. */
  onWarm: () => void;
  /** The first frames are on screen. */
  onReady: () => void;
}

/** Put this beside models that load inside `<Suspense>`, in a canvas that draws nothing until `onWarm`. */
export function Ready({ onWarm, onReady }: ReadyProps) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    let frame = 0;
    let gone = false;
    const show = () => {
      if (gone) return;
      onWarm();
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(onReady);
      });
    };
    const { gl, scene, camera } = get();
    // The graphics card compiles beside the page instead of in its way. If it cannot, the first frame does it.
    gl.compileAsync(scene, camera).then(show, show);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
    };
  }, [get, onWarm, onReady]);
  return null;
}
