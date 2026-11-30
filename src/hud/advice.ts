import type { Action, GameView, PlayerId } from "../engine";
import { chooseAction, ITEMS, SKILLS } from "../engine";
import { describeNode } from "../board/label";

export interface Advice {
  text: string;
  /** What to do about it, so one more press can follow the advice. */
  action: Action;
}

/** What the sharpest bot would do in this place, using only what this player can see. */
export function advise(view: GameView, me: PlayerId): Advice {
  const action = chooseAction(view, me, "ruthless");
  return { action, text: say(action, view, me) };
}

function say(action: Action, view: GameView, me: PlayerId): string {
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
    case "roll":
      return role === "viral" ? "Roll, and go for the closest one." : "Roll now.";
    case "skip":
      return "Stay where you are.";
    case "step":
      return `Walk on. ${describeNode(action.to, pos)}.`;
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
