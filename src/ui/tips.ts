import type { ItemId } from "../engine";

/** Shown on loading screens. `card` picks the picture. */
export const TIPS: readonly { card: ItemId | "keycard"; text: string }[] = [
  { card: "keycard", text: "Your keycard hides in one of 17 houses. Search near you first." },
  { card: "cure", text: "Share a node with an infected friend to cure them. Your turn then starts again." },
  { card: "bat", text: "A baseball bat throws the Viral back three nodes. You choose where it lands." },
  { card: "pan", text: "One weapon protects everybody on your node." },
  { card: "trap", text: "Leave a bear trap behind you. The Viral's turn ends when it steps in." },
  { card: "adrenaline", text: "Adrenaline doubles your roll. Save it for the run to the exit." },
  { card: "swapper", text: "Swap places with the Viral when your friends are in trouble." },
  { card: "summoner", text: "Summon an infected friend to your node, then cure them." },
  { card: "food", text: "Purple nodes start a random event. Food gives you an extra die to walk past them." },
];
