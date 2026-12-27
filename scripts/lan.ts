/** Hosts the game on the network at home, with or without internet. Run with `bun run lan`. */
import { networkInterfaces } from "node:os";
import { $ } from "bun";
import { qrCode } from "../src/ui/qr";

const PORT = 4321;

/** Addresses that only work at home. Others, such as those of a VPN, would lead nowhere. */
const AT_HOME = /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./;
const [address, ...others] = Object.values(networkInterfaces())
  .flatMap((all) => all ?? [])
  .filter((one) => one.family === "IPv4" && !one.internal && AT_HOME.test(one.address))
  .map((one) => `http://${one.address}:${PORT}`);
if (!address) {
  console.error("This computer is on no network. Join the Wi-Fi, or a phone's hotspot, then try again.");
  process.exit(1);
}

console.log("Building the game…");
const build = await $`bun run build`.quiet().nothrow();
if (build.exitCode !== 0) {
  console.error(
    build.stderr
      .toString()
      .trim()
      .split("\n")
      .find((line) => line.startsWith("Error:")) ?? "",
  );
  console.error("Could not build the game. Run `bun install` while you are online, then try again.");
  process.exit(1);
}
const server = Bun.spawn(
  [process.execPath, "x", "vite", "preview", "--host", "0.0.0.0", "--port", String(PORT), "--strictPort"],
  { stdout: "ignore", stderr: "inherit" },
);
while (!(await fetch(address).then(Boolean, () => false))) {
  if (server.exitCode !== null) process.exit(1);
  await Bun.sleep(100);
}

/** Two rows in one line of text, light on dark, inside the empty edge a camera needs. */
function draw(text: string): string {
  const rows = qrCode(text);
  const EDGE = 2;
  const light = (row: number, col: number) => !rows[row]?.[col];
  const range = Array.from({ length: rows.length + 2 * EDGE }, (_, i) => i - EDGE);
  return range
    .filter((row) => (row + EDGE) % 2 === 0)
    .map((row) => range.map((col) => " ▄▀█"[(light(row, col) ? 2 : 0) + (light(row + 1, col) ? 1 : 0)]).join(""))
    .join("\n");
}

console.log(`
${draw(`${address}/online`)}

Everybody on the same Wi-Fi scans this, or opens ${address}
${others.map((other) => `If that does not load, try ${other}\n`).join("")}
On this computer, use the same address. "localhost" would put a link in the invitation that only works here.
Keep this window open while you play. Ctrl+C stops the game.`);
await server.exited;
