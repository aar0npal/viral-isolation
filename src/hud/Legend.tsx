import type { DiscKind } from "../ui/NodeDisc";
import { NodeDisc } from "../ui/NodeDisc";

const NODES: { kind: DiscKind; text: string }[] = [
  { kind: "event", text: "Random event if you stop here" },
  { kind: "house", text: "House to search" },
  { kind: "exit", text: "Exit, needs a keycard" },
];

const ARROWS = [
  { color: "#3b82d6", text: "Shortcut for 1 step" },
  { color: "#c4161c", text: "Shortcut for all your steps" },
];

/** What the marks on the board mean. Shown with the whole board. */
export function Legend() {
  return (
    <aside
      aria-label="Map key"
      className="animate-rise bg-night/90 pointer-events-none absolute bottom-full left-0 m-3 rounded-md border-2 border-black px-3 py-2 text-base leading-tight"
    >
      <ul className="grid gap-x-5 gap-y-1.5 sm:grid-cols-2">
        {NODES.map(({ kind, text }) => (
          <li key={kind} className="flex items-center gap-2">
            <NodeDisc kind={kind} className="size-5" />
            {text}
          </li>
        ))}
        {ARROWS.map(({ color, text }) => (
          <li key={text} className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden>
              <path
                d="M12 3v17M6 14l6 6 6-6"
                fill="none"
                stroke={color}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {text}
          </li>
        ))}
      </ul>
    </aside>
  );
}
