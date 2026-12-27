import { encodeQR } from "qr";

/** Scan it to open the link. Always black on white, or some cameras miss it. */
export function QrCode({ text, className = "" }: { text: string; className?: string }) {
  const rows = encodeQR(text, "raw", { ecc: "low", border: 4 });
  const path = rows.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join("");
  return (
    <svg
      viewBox={`0 0 ${rows.length} ${rows.length}`}
      className={`bg-white ${className}`}
      shapeRendering="crispEdges"
      aria-hidden
    >
      <path d={path} fill="#000" />
    </svg>
  );
}
