import { Html } from "@react-three/drei";

/** A comic-book balloon over a piece. */
export function Speech({ text }: { text: string }) {
  return (
    <Html position={[0, 1.75, 0]} center zIndexRange={[5, 0]} pointerEvents="none" aria-hidden>
      <p className="animate-balloon bg-bone text-ink relative rounded-xl border-2 border-black px-3 py-1 text-xl leading-tight font-bold whitespace-nowrap after:absolute after:top-full after:left-1/2 after:-mt-1 after:size-3 after:-translate-x-1/2 after:rotate-45 after:border-r-2 after:border-b-2 after:border-black after:bg-inherit">
        {text}
      </p>
    </Html>
  );
}
