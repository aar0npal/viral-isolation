import { qrCode } from "./qr";

/** Scan it to open the link. Always black on white, or some cameras miss it. */
export function QrCode({ text, className = "" }: { text: string; className?: string }) {
  const rows = qrCode(text);
  const path = rows.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join("");
  // The empty edge of four squares is part of the code.
  const size = rows.length + 8;
  return (
    <svg viewBox={`-4 -4 ${size} ${size}`} className={`bg-white ${className}`} shapeRendering="crispEdges" aria-hidden>
      <path d={path} fill="#000" />
    </svg>
  );
}
