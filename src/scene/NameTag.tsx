import type { Player } from "../engine";
import { Plate } from "./Plate";
import { plate } from "./signs";

/** A small sign over a piece, for tables where two survivors look alike. */
export function NameTag({ name, role }: Pick<Player, "name" | "role">) {
  const colors = role === "viral" ? { fill: "#4fae3a", ink: "#000" } : { fill: "#17151d", ink: "#e8e0d0" };
  return <Plate sign={plate(name, colors)} lift={1.7} size={0.62} />;
}
