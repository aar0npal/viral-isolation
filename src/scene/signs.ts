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

const coins = new Map<number, CanvasTexture>();
/** A number on a yellow coin. */
export function coin(value: number) {
  const known = coins.get(value);
  if (known) return known;
  const { pen, texture } = sheet();
  for (const [radius, color] of [
    [60, "#050407"],
    [51, "#e2d940"],
  ] as const) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(SIZE / 2, SIZE / 2, radius, 0, Math.PI * 2);
    pen.fill();
  }
  pen.fillStyle = "#050407";
  pen.font = `${value > 9 ? 62 : 76}px "House of Terror", "Barlow Condensed", sans-serif`;
  pen.fillText(String(value), SIZE / 2, SIZE / 2 + 5);
  coins.set(value, texture);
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

const FRAMES = 4;
let dots: CanvasTexture | null = null;
/** A balloon with three dots that rise one after another. Four pictures side by side; `offset.x` picks one. */
export function thinking() {
  if (dots) return dots;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE * FRAMES;
  canvas.height = SIZE;
  const pen = canvas.getContext("2d")!;
  for (let frame = 0; frame < FRAMES; frame++) {
    const left = frame * SIZE;
    const balloon = new Path2D();
    balloon.roundRect(left + 8, 22, SIZE - 16, 66, 33);
    balloon.moveTo(left + 52, 84);
    balloon.lineTo(left + 64, 112);
    balloon.lineTo(left + 76, 84);
    pen.lineWidth = 11;
    pen.lineJoin = "round";
    pen.strokeStyle = "#050407";
    pen.stroke(balloon);
    pen.fillStyle = "#fff";
    // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- a canvas, not an array
    pen.fill(balloon);
    pen.fillStyle = "#050407";
    for (let dot = 0; dot < 3; dot++) {
      pen.beginPath();
      pen.arc(left + 38 + dot * 26, dot === frame ? 46 : 56, 8.5, 0, Math.PI * 2);
      pen.fill();
    }
  }
  dots = new CanvasTexture(canvas);
  dots.colorSpace = SRGBColorSpace;
  dots.repeat.x = 1 / FRAMES;
  return dots;
}

export interface Sign {
  map: CanvasTexture;
  /** Width for a height of one. */
  aspect: number;
}

const FONT = `700 44px "Barlow Condensed", sans-serif`;
const HEIGHT = 96;
const signs = new Map<string, Sign>();

/** Words on a plate. A `tail` turns the plate into a speech balloon. */
export function plate(text: string, { fill, ink, tail = false }: { fill: string; ink: string; tail?: boolean }): Sign {
  const name = `${fill}${tail}${text}`;
  const known = signs.get(name);
  if (known) return known;
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d")!;
  pen.font = FONT;
  canvas.width = Math.ceil(pen.measureText(text).width) + 48;
  canvas.height = HEIGHT;
  const [middle, bottom] = [canvas.width / 2, HEIGHT - 22];
  const outline = new Path2D();
  outline.roundRect(4, 4, canvas.width - 8, bottom - 4, tail ? 20 : 8);
  if (tail) {
    outline.moveTo(middle - 13, bottom - 2);
    outline.lineTo(middle, HEIGHT - 5);
    outline.lineTo(middle + 13, bottom - 2);
  }
  pen.lineWidth = 7;
  pen.strokeStyle = "#050407";
  pen.stroke(outline);
  pen.fillStyle = fill;
  // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- a canvas, not an array
  pen.fill(outline);
  // Sizing the canvas reset the pen.
  pen.font = FONT;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = ink;
  pen.fillText(text, middle, bottom / 2 + 4);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const sign = { map, aspect: canvas.width / HEIGHT };
  signs.set(name, sign);
  return sign;
}
