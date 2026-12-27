import { afterAll, beforeAll, expect, test } from "bun:test";
import type { Page } from "playwright-core";
import { openBrowser } from "./browser";

let browser: Awaited<ReturnType<typeof openBrowser>>;
// The first start on a cold machine takes a while.
beforeAll(async () => void (browser = await openBrowser()), 30_000);
afterAll(() => browser.close());

/** A phone with the whole game on it, whose camera sees whatever `look` holds in front of it. */
async function pack(name: string) {
  const { page, errors } = await browser.visit("/near");
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = Object.assign(document.createElement("canvas"), { width: 1280, height: 720, id: "sight" });
      canvas.style.display = "none";
      document.body.append(canvas);
      canvas.getContext("2d")!.fillRect(0, 0, 1280, 720);
      return canvas.captureStream(10);
    };
  });
  await page.getByText("ready to play without internet").waitFor();
  return { page, errors, name };
}

/** Holds one phone over the other. */
async function look(watcher: Page, shown: Page) {
  const code = shown.locator("svg[shape-rendering=crispEdges]");
  await code.waitFor();
  // The dialog slides in.
  await shown.waitForTimeout(600);
  const picture = (await code.screenshot()).toString("base64");
  await watcher.locator("video").waitFor();
  await watcher.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = [...document.querySelectorAll<HTMLCanvasElement>("#sight")].at(-1)!;
    const context = canvas.getContext("2d")!;
    // A phone never holds still, and a picture that never changes is not sent again.
    setInterval(() => context.drawImage(image, 340 + Math.random() * 4, 60, 600, 600), 100);
  }, picture);
}

/** The host lets one guest in. */
async function meet(host: Page, guest: Page) {
  await host.getByRole("button", { name: "Let somebody in" }).click();
  await guest.getByRole("button", { name: "Scan" }).click();
  await look(guest, host);
  await guest.getByText("Show this to the host").waitFor();
  await look(host, guest);
}

test("a family plays together with the internet gone", async () => {
  const [host, ...guests] = await Promise.all([pack("Ann"), pack("Ben"), pack("Cleo")]);
  await browser.unplug();

  for (const { page, name } of [host, ...guests]) {
    await page.reload();
    await page.getByLabel("Your name").fill(name);
  }
  await host.page.getByRole("button", { name: "Open a table" }).click();
  for (const { page, name } of guests) {
    await meet(host.page, page);
    await page.getByRole("list", { name: "Players" }).getByText(`${name} (you)`).waitFor();
    await host.page.getByRole("dialog").waitFor({ state: "detached" });
  }
  expect(await host.page.getByRole("list", { name: "Players" }).getByRole("listitem").count()).toBe(3);

  await host.page.getByRole("button", { name: "Add a bot" }).click();
  await host.page.getByRole("button", { name: "Start game" }).click();
  for (const { page, errors } of [host, ...guests]) {
    await page.getByRole("list", { name: "Turn order", exact: true }).waitFor();
    expect(await page.getByRole("list", { name: "Turn order", exact: true }).getByRole("listitem").count()).toBe(4);
    expect(errors).toEqual([]);
  }

  // A phone that dropped out scans again and has its old seat.
  const lost = guests[0]!.page;
  await lost.reload();
  await host.page.getByRole("button", { name: "Menu" }).click();
  await meet(host.page, lost);
  await lost.getByRole("list", { name: "Turn order", exact: true }).getByText("Ben (you)").waitFor();
}, 90_000);
