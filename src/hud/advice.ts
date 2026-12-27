import type { NodeId } from "../board/board";
import { getNode, isExit } from "../board/board";
import type { Action, GameState, GameView, PlayerId } from "../engine";
import { applyAction, chooseAction, currentPlayer, goalOf, isSurvivor, ITEMS, playersAt, SKILLS } from "../engine";
import { describeNode } from "../board/label";

export interface Advice {
  text: string;
  /** What to do about it, so one more press can follow the advice. */
  action: Action;
  /** The whole walk, where the advice is to walk. */
  path?: readonly NodeId[];
}

/** What the sharpest bot would do in this place, using only what this player can see. */
export function advise(view: GameView, me: PlayerId): Advice {
  const action = chooseAction(view, me, "ruthless");
  if (action.type !== "step") return { action, text: say(action, view, me) };
  const path = walkOf(view, me);
  return { action, path, text: whyThere(path.at(-1)!, view, me) };
}

/** Plays the turn ahead, up to the first moment that asks for something else than a step. */
function walkOf(view: GameView, me: PlayerId): NodeId[] {
  const path: NodeId[] = [];
  let state: GameState = view;
  while (state.phase.kind === "moving" && currentPlayer(state).id === me) {
    const action = chooseAction(state, me, "ruthless");
    if (action.type !== "step") break;
    path.push(action.to);
    state = applyAction(state, me, action);
  }
  return path;
}

function whyThere(node: NodeId, view: GameView, id: PlayerId): string {
  const me = view.players[id]!;
  const { house } = getNode(node);
  if (isExit(node)) return "Go now. The exit is in reach!";
  if (house) return `Search house ${house}.${isSurvivor(me) && me.infected ? " A cure would heal you." : ""}`;
  const met = playersAt(view, node).find((other) => other.id !== id && isSurvivor(other) && !other.infected);
  if (met) return isSurvivor(me) ? `Meet ${met.name}.` : `Catch ${met.name}!`;
  if (!isSurvivor(me)) return "Land here, close to your prey.";
  const goal = goalOf(view, me);
  if (goal === node) return "Land here.";
  if (isExit(goal)) return "Land here, on the way to the exit.";
  const next = getNode(goal).house;
  if (next) return `Land here. House ${next} is next.`;
  const friend = playersAt(view, goal).find((other) => other.id !== id);
  return friend ? `Land here, on the way to ${friend.name}.` : "Land here.";
}

function say(action: Exclude<Action, { type: "step" }>, view: GameView, me: PlayerId): string {
  const { pos, role } = view.players[me]!;
  const name = (id: PlayerId) => view.players[id]!.name;
  switch (action.type) {
    case "learn":
      return `Learn ${SKILLS[action.skill].name}. ${SKILLS[action.skill].effect}`;
    case "spit":
      return "Spit acid where they have to pass.";
    case "eat-rat":
      return "Eat the rat first. It is free.";
    case "peek":
      return `Read ${name(action.target)}'s mind.`;
    case "use":
      return `Play ${ITEMS[action.item].name}${action.target ? ` on ${name(action.target)}` : ""} before you roll.`;
    case "cure":
      return `Cure ${name(action.target)} while you stand here.`;
    case "give":
      return `Give the ${action.what === "keycard" ? "keycard" : ITEMS[action.what].name} to ${name(action.target)}.`;
    case "sniff":
      return "Sniff first. It is free, and warns your friends.";
    case "roll":
      return role === "viral" ? "Roll, and go for the closest one." : "Roll now.";
    case "skip":
      return "Stay where you are.";
    case "end":
      return "End your turn.";
    case "defend":
      return action.item ? `Swing the ${ITEMS[action.item].name}.` : "Nothing helps now. Take the bite.";
    case "push":
      return `Push it far away. ${describeNode(action.to, pos)}.`;
    case "discard":
      return `Throw away the ${ITEMS[action.item].name}.`;
  }
}
