import { expect, test } from "bun:test";
import { makeBackup, restoreBackup } from "./backup";

function fakeStorage(start: Record<string, string> = {}): Storage {
  const items = new Map(Object.entries(start));
  return {
    get length() {
      return items.size;
    },
    key: (i) => [...items.keys()][i] ?? null,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
    clear: () => items.clear(),
  };
}

test("a backup restores this game's data and nothing else", () => {
  const phone = fakeStorage({ "viral-isolation:record": "[1]", other: "secret" });
  const laptop = fakeStorage();
  expect(restoreBackup(makeBackup(phone), laptop)).toBe(true);
  expect(laptop.getItem("viral-isolation:record")).toBe("[1]");
  expect(laptop.getItem("other")).toBeNull();
});

test("other files change nothing", () => {
  const storage = fakeStorage();
  const foreign = JSON.stringify({ app: "viral-isolation", stored: { other: "x" } });
  for (const text of ["", "{}", "not json", foreign]) expect(restoreBackup(text, storage)).toBe(false);
  expect(storage.length).toBe(0);
});
