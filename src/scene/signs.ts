import { CanvasTexture, SRGBColorSpace } from "three";

const SIZE = 128;
/** An empty square to draw a sign on. */
function sheet() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const pen = canvas.getContext("2d")!;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return { pen, texture };
}

const caps = new Map<string, CanvasTexture>();

const numbers = new Map<number, CanvasTexture>();
/** A number to lay on the ground. */
export function groundNumber(value: number) {
  const known = numbers.get(value);
  if (known) return known;
  const { pen, texture } = sheet();
  pen.fillStyle = "#050407";
  pen.font = `96px "House of Terror", "Barlow Condensed", sans-serif`;
  pen.fillText(String(value), SIZE / 2, SIZE / 2 + 4);
  numbers.set(value, texture);
  return texture;
}

/** A picture of a key, drawn once for each label. */
export function keycap(label: string) {
  const known = caps.get(label);
  if (known) return known;
  const { pen, texture } = sheet();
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
  pen.fillText(label, SIZE / 2, SIZE / 2 - 1);
  caps.set(label, texture);
  return texture;
}
