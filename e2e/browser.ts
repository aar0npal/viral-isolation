import type { Page } from "playwright-core";
import { chromium } from "playwright-core";

const PORT = 4180;

/** Serves the built game and opens it in the Chrome that is already on this computer. */
export async function openBrowser() {
  const server = Bun.spawn(["bunx", "vite", "preview", "--port", String(PORT), "--strictPort"], { stdout: "ignore" });
  const base = `http://localhost:${PORT}`;
  while (!(await fetch(base).then(Boolean, () => false))) {
    if (server.exitCode !== null) throw new Error("The preview server stopped. Did you run `bun run build`?");
    await Bun.sleep(100);
  }
  // Computers without a graphics card draw in software.
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader", "--mute-audio"] });
  return {
    /** A phone with a fresh memory. `errors` fills with everything the page complains about. */
    async visit(path: string): Promise<{ page: Page; errors: string[] }> {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
      await context.addInitScript(() => {
        const settings = { speed: "fast", vibrate: false, graphics: "simple", seenHints: [] };
        localStorage.setItem("viral-isolation:settings", JSON.stringify(settings));
      });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(String(error)));
      await page.goto(base + path);
      return { page, errors };
    },
    /** From here on there is no server, as on a phone without internet. */
    async unplug() {
      server.kill();
      await server.exited;
    },
    async close() {
      await browser.close();
      server.kill();
    },
  };
}
