import type { Sign } from "./signs";

/** A sign that always faces the camera and never gets in the way of a click. */
export const Plate = ({ sign: { map, aspect }, lift, size }: { sign: Sign; lift: number; size: number }) => (
  <sprite position={[0, lift, 0]} scale={[size * aspect, size, 1]} renderOrder={3} raycast={() => null}>
    <spriteMaterial map={map} depthTest={false} />
  </sprite>
);
