import { Html } from "@react-three/drei";
import type { Player } from "../engine";

/** A small sign over a piece, for tables where two survivors look alike. */
export function NameTag({ name, role }: Pick<Player, "name" | "role">) {
  return (
    <Html position={[0, 1.6, 0]} center zIndexRange={[4, 0]} pointerEvents="none" aria-hidden>
      <p
        className={`rounded-sm border-2 border-black px-1.5 text-base leading-tight font-bold whitespace-nowrap ${role === "viral" ? "bg-virus text-black" : "bg-night text-bone"}`}
      >
        {name}
      </p>
    </Html>
  );
}
