import { useThree } from "@react-three/fiber";
import type { Ref } from "react";
import { useImperativeHandle } from "react";

export interface Shutter {
  /** A PNG of what the camera sees right now. */
  shoot: (filter: string) => Promise<Blob | null>;
}

const MARGIN = 28;

/** Lets the page around the canvas take a picture of it. */
export function CameraShutter({ ref }: { ref: Ref<Shutter> }) {
  const get = useThree((state) => state.get);
  useImperativeHandle(ref, () => ({
    async shoot(filter) {
      const { gl, scene, camera } = get();
      // The browser clears the drawing after each frame, so draw it again and copy it at once.
      gl.render(scene, camera);
      const { width, height } = gl.domElement;
      const photo = document.createElement("canvas");
      [photo.width, photo.height] = [width, height];
      const pen = photo.getContext("2d");
      if (!pen) return null;
      pen.filter = filter;
      pen.drawImage(gl.domElement, 0, 0);
      pen.filter = "none";
      const size = Math.round(Math.min(width, height) * 0.055);
      pen.font = `${size}px "House of Terror", sans-serif`;
      pen.lineWidth = size / 5;
      pen.lineJoin = "round";
      pen.strokeStyle = "#000";
      pen.fillStyle = "#fff";
      pen.strokeText("Viral Isolation", MARGIN, height - MARGIN);
      pen.fillText("Viral Isolation", MARGIN, height - MARGIN);
      return new Promise<Blob | null>((resolve) => photo.toBlob(resolve, "image/png"));
    },
  }));
  return null;
}
