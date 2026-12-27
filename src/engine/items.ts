export type ItemId = "cure" | "adrenaline" | "food" | "pan" | "bat" | "trap" | "swapper" | "summoner";
export type WeaponId = Extract<ItemId, "pan" | "bat">;

export interface ItemInfo {
  id: ItemId;
  name: string;
  /** Copies in the shared deck. Keycards are never shuffled in. */
  count: number;
  effect: string;
  when: string;
}

export const ITEMS: Record<ItemId, ItemInfo> = {
  cure: {
    id: "cure",
    name: "Cure",
    count: 11,
    effect: "Cure a survivor on your node. They stay immune this round, and your turn restarts.",
    when: "Any time on your turn",
  },
  adrenaline: {
    id: "adrenaline",
    name: "Adrenaline",
    count: 5,
    effect: "Double the steps you roll.",
    when: "Before rolling",
  },
  food: { id: "food", name: "Food", count: 5, effect: "Roll one extra die.", when: "Before rolling" },
  pan: {
    id: "pan",
    name: "Frying Pan",
    count: 5,
    effect: "Block a bite and push the Viral 1 node away.",
    when: "When the Viral attacks",
  },
  bat: {
    id: "bat",
    name: "Baseball Bat",
    count: 5,
    effect: "Block a bite and push the Viral 3 nodes away.",
    when: "When the Viral attacks",
  },
  trap: {
    id: "trap",
    name: "Bear Trap",
    count: 5,
    effect: "Set a trap on your node. It ends the Viral's turn.",
    when: "Before rolling",
  },
  swapper: {
    id: "swapper",
    name: "Swapper",
    count: 5,
    effect: "Swap places with any player who is outside a house.",
    when: "Before rolling",
  },
  summoner: {
    id: "summoner",
    name: "Summoner",
    count: 5,
    effect: "Bring another survivor to your node, even an infected one.",
    when: "Before rolling",
  },
};

export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const PUSH: Record<WeaponId, number> = { pan: 1, bat: 3 };
export const HAND_LIMIT = 5;

export const isWeapon = (item: ItemId): item is WeaponId => item === "pan" || item === "bat";

export const buildDeck = (): ItemId[] => ITEM_IDS.flatMap((id) => Array<ItemId>(ITEMS[id].count).fill(id));
