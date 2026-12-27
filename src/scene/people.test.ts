import { expect, test } from "bun:test";
import { CHARACTERS } from "../session/characters";
import { LOOKS } from "../session/protocol";
import { bodyFor } from "./people";

test("every character has a name and a model of their own", () => {
  for (const role of ["survivor", "viral"] as const) {
    expect(CHARACTERS[role]).toHaveLength(LOOKS[role]);
    const heads = CHARACTERS[role].map((_, i) =>
      bodyFor(role, i + 1)
        .head.getAttribute("position")
        .array.join(),
    );
    expect(new Set(heads).size).toBe(heads.length);
  }
});

test("the six moving parts stay within the triangle budget, including with hair tucked under a hat", () => {
  for (const role of ["survivor", "viral"] as const) {
    for (let look = 1; look <= LOOKS[role]; look++) {
      for (const infected of role === "viral" ? [false] : [false, true]) {
        for (const hat of [undefined, "cap"]) {
          const parts = Object.values(bodyFor(role, look, infected, hat));
          expect(parts).toHaveLength(6);
          const vertices = parts.reduce((total, part) => total + part.getAttribute("position").count, 0);
          expect(vertices / 3).toBeLessThanOrEqual(3500);
        }
      }
    }
  }
});
