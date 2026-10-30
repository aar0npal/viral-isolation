import { CanvasTexture, SRGBColorSpace } from "three";

const SIZE = 128;
const caps = new Map<string, CanvasTexture>();

/** A picture of a key, drawn once for each label. */
export function keycap(label: string) {
  const known = caps.get(label);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#050407";
  pen.beginPath();
  pen.roundRect(4, 4, SIZE - 8, SIZE - 8, 26);
  pen.fill();
  pen.fillStyle = "#f4edde";
  pen.beginPath();
  pen.roundRect(13, 13, SIZE - 26, SIZE - 36, 18);
  pen.fill();
  pen.fillStyle = "#050407";
  pen.font = `700 ${label.length > 2 ? 40 : 78}px "Barlow Condensed", sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(label, SIZE / 2, SIZE / 2 - 1);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  caps.set(label, texture);
  return texture;
}
