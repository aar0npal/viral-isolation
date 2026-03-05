import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

/** Draws fewer pixels when a device cannot keep up, and more again once it can. */
export function AutoQuality({ best }: { best: number }) {
  const setDpr = useThree((state) => state.setDpr);
  const sharp = () => setDpr(Math.min(devicePixelRatio, best));
  const light = () => setDpr(Math.min(devicePixelRatio, 1) * 0.8);
  return <PerformanceMonitor onIncline={sharp} onDecline={light} flipflops={3} onFallback={light} />;
}
