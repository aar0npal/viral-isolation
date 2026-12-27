/** Fails when a page would download more than it may. Run with `bun run size`, after a build. */
import { readdir } from "node:fs/promises";

const DIST = ".cloudflare/output/v1/workers/default/assets";
/** Kilobytes of gzipped script and style. Raise a limit only when the new weight is worth the wait on a phone. */
const LIMITS = { menu: 150, everything: 545 };

const weigh = async (files: readonly string[]) => {
  const sizes = await Promise.all(
    files.map(async (file) => Bun.gzipSync(new Uint8Array(await Bun.file(`${DIST}/${file}`).arrayBuffer())).length),
  );
  return Math.round(sizes.reduce((sum, size) => sum + size, 0) / 1024);
};

const html = await Bun.file(`${DIST}/index.html`).text();
const isCode = (file: string) => /\.(js|css)$/.test(file);
const menu = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+)"/g)].map((match) => match[1]!).filter(isCode);
const everything = (await readdir(`${DIST}/assets`)).filter(isCode).map((file) => `assets/${file}`);

const sizes = { menu: await weigh(menu), everything: await weigh(everything) };
let heavy = false;
for (const name of ["menu", "everything"] as const) {
  const over = sizes[name] > LIMITS[name];
  heavy ||= over;
  console.log(`${over ? "Too big" : "Fine"}: ${name} is ${sizes[name]} kB of ${LIMITS[name]} kB`);
}
if (heavy) process.exit(1);
