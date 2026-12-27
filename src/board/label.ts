import type { EdgeKind, NodeId } from "./board";
import { getNode, linksFrom } from "./board";

const COMPASS = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"] as const;

const KIND_NAMES = {
  regular: "Path",
  event: "Event node",
  "survivor-spawn": "Blue node",
  "viral-spawn": "Green node",
  exit: "Exit",
  house: "House",
} as const;

/** What a shortcut is called. Whoever takes one wants to know that first. */
const WAYS: Partial<Record<EdgeKind, string>> = {
  ladder: "Ladder",
  zipline: "Zip line",
  gondola: "Gondola",
  boat: "Boat",
  cliff: "Down the cliff",
  tunnel: "Tunnel",
  wheel: "Big wheel",
  coaster: "Coaster",
  slide: "Slide",
};

/** A spoken name for a node, relative to where the player stands: "Event node, north-west". */
export function describeNode(id: NodeId, from: NodeId): string {
  const node = getNode(id);
  const here = getNode(from);
  const eighth = Math.round(Math.atan2(node.y - here.y, node.x - here.x) / (Math.PI / 4));
  const way = WAYS[linksFrom(from).find((link) => link.to === id)?.kind ?? "path"];
  const name = way ?? (node.house ? `House ${node.house}` : KIND_NAMES[node.kind]);
  return `${name}, ${COMPASS[(eighth + 8) % 8]}`;
}
