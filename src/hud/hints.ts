import type { GameView, Player } from "../engine";
import { biteable, canSniff, canUse, companions, isSurvivor, mayEnter } from "../engine";

/** The one thing worth explaining to `me` right now, by name so each is shown only once. */
export function hintFor(view: GameView, me: Player): { id: string; text: string } | null {
  const { phase } = view;
  if (phase.kind === "defend") {
    return { id: "defend", text: "Your weapon protects everyone on this node. Without one, the bite infects you." };
  }
  if (phase.kind === "push") {
    return { id: "push", text: "Send the Viral somewhere useless, like the far side of a one-way cliff." };
  }
  if (phase.kind === "moving") {
    if (isSurvivor(me) && companions(view).length > 0) {
      return { id: "meet", text: "You met another survivor. You can give them cards before you walk on." };
    }
    return {
      id: "move",
      text: "Pick any glowing node, near or far, to walk there. You cannot step on the same node twice in a turn.",
    };
  }
  if (phase.kind !== "ready") return null;
  if (!isSurvivor(me)) {
    if (biteable(view).length > 0) return { id: "bite", text: "A survivor is on your node. Bite now." };
    if (me.points >= 3)
      return { id: "mutate", text: "You have enough points to mutate. Open Mutations and pick a skill." };
    return { id: "hunt", text: "Reach a survivor to bite them. You win by infecting enough of them." };
  }
  if (me.infected) {
    if (canSniff(view, me))
      return {
        id: "sniff",
        text: "You smell the Viral. Sniff before you roll, and everybody knows how far it goes next.",
      };
    return mayEnter(view, me)
      ? { id: "scavenge", text: "You roll one die. Search houses for your friends, and hope for a cure on a shelf." }
      : { id: "infected", text: "You roll one die now. Stand with a healthy survivor who holds a cure." };
  }
  if (me.keycards > 0)
    return { id: "exit", text: "You have a keycard. Climb to the wall and run for the yellow exit." };
  if (me.items.some((item) => canUse(view, item)))
    return { id: "cards", text: "Cards with a yellow edge work now. Play them before you roll." };
  return { id: "start", text: "Roll, then walk to a numbered house. One of the 17 hides your keycard." };
}
