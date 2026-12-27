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

test(
  "two friends meet in a room, and a third may watch",
  async () => {
    const host = await browser.visit("/online");
    await host.page.getByLabel("Your name").fill("Ann");
    await host.page.getByRole("button", { name: "Open a room" }).click();
    await host.page.waitForURL(/\/room\//);
    const room = new URL(host.page.url()).pathname;

    const enter = async (name: string) => {
      const guest = await browser.visit(room);
      await guest.page.getByLabel(/your friends call you/).fill(name);
      await guest.page.getByRole("button", { name: "Go in" }).click();
      return guest;
    };
    const friend = await enter("Ben");
    await friend.page.getByText("Waiting for the host").waitFor();
    const openRules = (page: typeof host.page) => page.getByText("Game", { exact: true }).click();
    await Promise.all([host.page, friend.page].map(openRules));
    await host.page.getByText("Luna Pier").click();
    await friend.page.getByText("Map: Luna Pier").waitFor();
    await host.page.getByRole("button", { name: "Add a bot" }).click();
    await host.page.getByRole("button", { name: "Start game" }).click();
    const seats = (page: typeof host.page) => page.getByRole("list", { name: "Turn order" }).getByRole("listitem");
    await seats(friend.page).nth(2).waitFor({ timeout: PATIENCE_MS });

    const late = await enter("Cleo");
    await late.page.getByText("1 watching").waitFor({ timeout: PATIENCE_MS });
    expect([...host.errors, ...friend.errors, ...late.errors]).toEqual([]);
  },
  2 * PATIENCE_MS,
);

test(
  "the stage stays in sight while somebody tries on hats",
  async () => {
    const { page, errors } = await browser.visit("/new");
    await page.getByText("Looks", { exact: true }).click();
    await page.getByRole("list", { name: "Hats" }).getByRole("button").last().click();
    await page.getByText("Game", { exact: true }).click();
    await page.getByText("House rules").click();
    await page.getByRole("checkbox").last().check();
    expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBe(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(await page.getByRole("button", { name: "Start game" }).isVisible()).toBe(true);
    expect(errors).toEqual([]);
  },
  PATIENCE_MS,
);

const PAGES = [
  "/new",
  "/daily",
  "/story",
  "/online",
  "/near",
  "/games",
  "/companion",
  "/rules",
  "/changes",
  "/print",
  "/no-such-page",
];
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
