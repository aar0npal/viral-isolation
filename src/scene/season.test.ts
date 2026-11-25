import { expect, test } from "bun:test";
import { seasonOn } from "./season";

test("it snows from December until the first week of January", () => {
  expect(seasonOn("2026-11-30")).toBeNull();
  expect(seasonOn("2026-12-01")).toBe("winter");
  expect(seasonOn("2027-01-06")).toBe("winter");
  expect(seasonOn("2027-01-07")).toBeNull();
});

test("pumpkins stay out from a week before Halloween until All Souls", () => {
  expect(seasonOn("2026-10-23")).toBeNull();
  expect(seasonOn("2026-10-31")).toBe("pumpkins");
  expect(seasonOn("2026-11-02")).toBe("pumpkins");
  expect(seasonOn("2026-11-03")).toBeNull();
});
