/** Draws the app icons from the logo. Run with `bun scripts/icons.ts` after changing it. */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const BACKGROUND = "#17151d";
const LOGO = "public/viral-isolation.svg";

/** `fill` is how much of the icon the logo covers. Maskable icons need a wide margin, because phones crop them. */
async function draw(size: number, fill: number, to: string) {
  const logo = await sharp(LOGO, { density: 300 })
    .resize(Math.round(size * fill), Math.round(size * fill), { kernel: "nearest", fit: "inside" })
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: BACKGROUND } })
    .composite([{ input: logo }])
    .png()
    .toFile(to);
}

await mkdir("public/icons", { recursive: true });
await Promise.all([
  draw(180, 0.7, "public/icons/apple-touch.png"),
  draw(192, 0.75, "public/icons/192.png"),
  draw(512, 0.75, "public/icons/512.png"),
  draw(512, 0.52, "public/icons/maskable.png"),
]);
