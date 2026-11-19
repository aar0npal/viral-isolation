import { expect, test } from "bun:test";
import { findTerms } from "./rulesIndex";

test("a name comes before a mention", () => {
  expect(findTerms("trap")[0]?.name).toBe("Bear Trap");
  expect(findTerms("trap").length).toBeGreaterThan(1);
});

test("every word must match, in any case and order", () => {
  expect(findTerms("DIE extra").map((term) => term.name)).toEqual(expect.arrayContaining(["Food", "Agility"]));
  expect(findTerms("extra unicorn")).toEqual([]);
  expect(findTerms("  ")).toEqual([]);
});
