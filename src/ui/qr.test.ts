import { expect, test } from "bun:test";
import { MOST_BYTES, qrCode } from "./qr";

test("draws the code that a scanner has read correctly before", () => {
  const code = qrCode("https://example.com/room/QK9R");
  expect(code.length).toBe(33);
  expect(Bun.hash(JSON.stringify(code)).toString(16)).toBe("9e955875b8dffd09");
});

test("takes a link of the greatest length and refuses a longer one", () => {
  expect(() => qrCode("x".repeat(MOST_BYTES))).not.toThrow();
  expect(() => qrCode("x".repeat(MOST_BYTES + 1))).toThrow("Too long");
});
