import { useEffect, useEffectEvent, useRef, useState } from "react";

/** Enough pixels for the largest code we show. */
const SIDE = 720;
const EVERY_MS = 120;

interface ScannerProps {
  /** The camera runs. Browsers now also tell others where this phone is on the network. */
  onStart?: () => void;
  onText: (text: string) => void;
}

/** Looks for QR codes. Shows exactly the square it reads. */
export function Scanner({ onStart, onText }: ScannerProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);
  const started = useEffectEvent(() => onStart?.());
  const found = useEffectEvent(onText);

  useEffect(() => {
    const page = new AbortController();
    const { signal } = page;
    let stream: MediaStream | undefined;
    const look = async () => {
      const [{ decodeQR }, camera] = await Promise.all([import("qr/decode.js"), openCamera()]);
      stream = camera;
      if (signal.aborted || !video.current) return stop(stream);
      video.current.srcObject = stream;
      await video.current.play();
      started();
      const canvas = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE });
      const context = canvas.getContext("2d", { willReadFrequently: true })!;
      while (!signal.aborted) {
        const text = read(video.current, context, decodeQR);
        if (text) found(text);
        await new Promise((next) => setTimeout(next, EVERY_MS));
      }
    };
    look().catch(() => {
      if (!signal.aborted) setBlocked(true);
    });
    return () => {
      page.abort();
      stop(stream);
    };
  }, []);

  if (blocked) {
    return (
      <p role="alert" className="bg-ink rounded-md border-2 border-black p-4 text-xl leading-tight">
        The camera does not work here. Allow it for this site in your browser's settings, then try again.
      </p>
    );
  }
  return (
    <video
      ref={video}
      muted
      playsInline
      aria-label="Camera"
      className="bg-ink aspect-square w-full rounded-md border-2 border-black object-cover"
    />
  );
}

const openCamera = () =>
  navigator.mediaDevices.getUserMedia({
    video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
  });

const stop = (stream?: MediaStream) => stream?.getTracks().forEach((track) => track.stop());

function read(
  video: HTMLVideoElement,
  context: CanvasRenderingContext2D,
  decode: typeof import("qr/decode.js").decodeQR,
): string | null {
  const { videoWidth: width, videoHeight: height } = video;
  const side = Math.min(width, height);
  if (side === 0) return null;
  context.drawImage(video, (width - side) / 2, (height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  try {
    return decode(context.getImageData(0, 0, SIDE, SIDE));
  } catch {
    // Nothing to read in this picture.
    return null;
  }
}
