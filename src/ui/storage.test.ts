import { afterEach, beforeEach, expect, test } from "bun:test";
import * as z from "zod";
import { readStored, writeStored } from "./storage";

const shelf = new Map<string, string>();
beforeEach(() => {
  globalThis.localStorage = {
    getItem: (key: string) => shelf.get(key) ?? null,
    setItem: (key: string, value: string) => void shelf.set(key, value),
  } as Storage;
});
afterEach(() => shelf.clear());

test("gives back what was stored", () => {
  expect(writeStored("a", { n: 1 })).toBe(true);
  expect(readStored("a", z.object({ n: z.number() }))).toEqual({ n: 1 });
});

test("ignores missing, damaged and outdated values", () => {
  expect(readStored("nothing", z.number())).toBeNull();
  shelf.set("damaged", "{oops");
  expect(readStored("damaged", z.number())).toBeNull();
  writeStored("outdated", "two");
  expect(readStored("outdated", z.number())).toBeNull();
});

test("survives a browser that refuses storage", () => {
  globalThis.localStorage = {
    getItem: () => {
      throw new Error("denied");
    },
    setItem: () => {
      throw new Error("full");
    },
  } as unknown as Storage;
  expect(readStored("a", z.number())).toBeNull();
  expect(writeStored("a", 1)).toBe(false);
});
