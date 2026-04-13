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
  useShortcut("arrowup", push("up"));
  useShortcut("arrowdown", push("down"));
  useShortcut("arrowleft", push("left"));
  useShortcut("arrowright", push("right"));
  useShortcut("enter", current ? () => onPick(current) : null);
  return null;
}
