import { expect, test } from "bun:test";
import { invitation } from "./preview";

test("an invitation names its room", () => {
  expect(invitation("/room/abcd")!.title).toBe("Join room ABCD");
  expect(invitation("/changes")!.title).toContain("since the box");
  expect(invitation("/daily")!.title).toContain("Today");
});

test("only a real room code gets into the page", () => {
  expect(invitation("/room/<b>x")).toBeNull();
  expect(invitation("/room/ABCDE")).toBeNull();
  expect(invitation("/")).toBeNull();
});
