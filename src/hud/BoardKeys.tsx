import type { Direction } from "../board/aim";
import { nextNode } from "../board/aim";
import type { NodeId } from "../board/board";
import { useShortcut } from "../ui/useShortcut";

interface BoardKeysProps {
  from: NodeId;
  nodes: readonly NodeId[];
  aimed: NodeId | null;
  onAim: (node: NodeId) => void;
  onPick: (node: NodeId) => void;
}

/** Arrow keys aim at the marked nodes, and Enter goes there. */
export function BoardKeys({ from, nodes, aimed, onAim, onPick }: BoardKeysProps) {
  const current = aimed && nodes.includes(aimed) ? aimed : null;
  const push = (direction: Direction) => () => {
    const next = nextNode(current ?? from, nodes, direction);
    if (next) onAim(next);
  };
  useShortcut("ArrowUp", push("up"));
  useShortcut("ArrowDown", push("down"));
  useShortcut("ArrowLeft", push("left"));
  useShortcut("ArrowRight", push("right"));
  useShortcut("Enter", current ? () => onPick(current) : null);
  return null;
}
