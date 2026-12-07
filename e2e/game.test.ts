import { afterAll, beforeAll, expect, test } from "bun:test";
import { openBrowser } from "./browser";

const PATIENCE_MS = 60_000;
let browser: Awaited<ReturnType<typeof openBrowser>>;
beforeAll(async () => void (browser = await openBrowser()), PATIENCE_MS);
afterAll(() => browser?.close());

test(
  "a new player gets from the menu to their first step",
  async () => {
    const { page, errors } = await browser.visit("/");
    await page.getByRole("link", { name: "Play", exact: true }).click();
    await page.getByRole("button", { name: "Start game" }).click();
    await page.getByRole("button", { name: /^Roll \d dice/ }).click({ timeout: PATIENCE_MS });
    const node = page.getByLabel("Marked nodes").getByRole("button").first();
    await node.waitFor({ state: "attached" });
    // The list is for keyboards and screen readers, so there is nothing to see and aim at.
    await node.evaluate((button: HTMLElement) => button.click());
    await page.reload();
    await page.goto(new URL("/", page.url()).href);
    expect(await page.getByRole("button", { name: /Continue/ }).isVisible()).toBe(true);
    expect(errors).toEqual([]);
  },
  PATIENCE_MS,
);

const PAGES = ["/new", "/daily", "/story", "/online", "/games", "/companion", "/rules", "/print", "/no-such-page"];
test.each(PAGES)(
  "%s opens and fits a phone",
  async (path) => {
    const { page, errors } = await browser.visit(path);
    await page.getByRole("heading").first().waitFor();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
    expect(errors).toEqual([]);
    await page.close();
  },
  PATIENCE_MS,
);
