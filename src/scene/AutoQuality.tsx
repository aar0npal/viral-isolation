import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

/** Draws fewer pixels when a device cannot keep up, and more again once it can. */
export function AutoQuality({ best, fps }: { best: number; fps?: number }) {
  const setDpr = useThree((state) => state.setDpr);
  const sharp = () => setDpr(Math.min(devicePixelRatio, best));
  const light = () => setDpr(Math.min(devicePixelRatio, 1) * 0.8);
  // A canvas that is held back on purpose is not a slow one.
  const bounds = fps ? () => [fps * 0.7, fps * 0.9] as [number, number] : undefined;
  return (
    <PerformanceMonitor
      {...(bounds && { bounds })}
      onIncline={sharp}
      onDecline={light}
      flipflops={3}
      onFallback={light}
    />
  );
}
