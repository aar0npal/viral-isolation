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
