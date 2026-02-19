import type { NodeId } from "../board/board";
import { describeNode } from "../board/label";
import { Button } from "../ui/Button";

interface MoveListProps {
  nodes: readonly NodeId[];
  from: NodeId;
  onPick: (node: NodeId) => void;
}

/** The marked nodes as real buttons. They appear when reached with the Tab key and are always there for screen readers. */
export function MoveList({ nodes, from, onPick }: MoveListProps) {
  return (
    <ul
      aria-label="Marked nodes"
      className="not-focus-within:sr-only absolute bottom-full left-3 mb-3 flex max-w-xl flex-wrap gap-2"
    >
      {nodes.map((node) => (
        <li key={node}>
          <Button onClick={() => onPick(node)}>{describeNode(node, from)}</Button>
        </li>
      ))}
    </ul>
  );
}
