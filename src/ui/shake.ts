import { useEffect, useEffectEvent } from "react";

/** Metres per second squared, away from gravity. Walking stays below this. */
const HARD = 14;
/** One jolt may be a bump. This many in a row is somebody rolling dice. */
const JOLTS = 3;
const WITHIN_MS = 900;
const REST_MS = 1500;

type Motion = Pick<DeviceMotionEvent, "acceleration" | "timeStamp">;

/** Calls back once for every good shake. Kept apart from React so it can be tested. */
export function shakeDetector(onShake: () => void) {
  let jolts: number[] = [];
  let quietUntil = 0;
  return ({ acceleration, timeStamp }: Motion) => {
    const { x, y, z } = acceleration ?? {};
    if (Math.hypot(x ?? 0, y ?? 0, z ?? 0) < HARD || timeStamp < quietUntil) return;
    jolts = [...jolts.filter((at) => timeStamp - at < WITHIN_MS), timeStamp];
    if (jolts.length < JOLTS) return;
    jolts = [];
    quietUntil = timeStamp + REST_MS;
    onShake();
  };
}

/** Phones and tablets. Laptops have the event too, but nothing that sends it. */
export const canShake = "DeviceMotionEvent" in globalThis && matchMedia("(pointer: coarse)").matches;

/** iPhones ask the player first, and only right after a tap. */
export async function allowShaking(): Promise<boolean> {
  const { requestPermission } = DeviceMotionEvent as typeof DeviceMotionEvent & {
    requestPermission?: () => Promise<PermissionState>;
  };
  if (!requestPermission) return true;
  return (await requestPermission().catch(() => "denied")) === "granted";
}

export function useShake(on: boolean, onShake: () => void) {
  const shaken = useEffectEvent(onShake);
  useEffect(() => {
    if (!on) return;
    const detect = shakeDetector(() => {
      if (!document.querySelector("dialog[open]")) shaken();
    });
    window.addEventListener("devicemotion", detect);
    return () => window.removeEventListener("devicemotion", detect);
  }, [on]);
}
