import type { Seat } from "../engine";

export interface Character {
  title: string;
  /** One line for the character screen. It has no effect on the rules. */
  about: string;
}

/** Who you can be. `src/scene/people.ts` holds a model for each, in the same order. */
export const CHARACTERS: Record<Seat["role"], readonly Character[]> = {
  survivor: [
    {
      title: "The Student",
      about: "Missed the last bus out. Still has homework due on Monday.",
    },
    {
      title: "The Prefect",
      about: "Knows every rule in the handbook. None of them cover this.",
    },
    {
      title: "The Militiaman",
      about: "Stayed at the post when the others ran. Regrets it a little.",
    },
    {
      title: "The Elder",
      about: "Has outlived three doctors. Does not plan to stop now.",
    },
    {
      title: "The Brawler",
      about: "Banned from two taverns. Finally hitting something useful.",
    },
    {
      title: "The Runner",
      about: "Fastest in the village, and first to hear the screaming.",
    },
    {
      title: "The Florist",
      about: "Grew half the flowers on the plateau. Wants the garden back.",
    },
    {
      title: "The Professor",
      about: "Wrote the paper on this virus. Nobody read it.",
    },
  ],
  viral: [
    {
      title: "The First Subject",
      about: "Signed up for a paid trial. Read the small print too late.",
    },
    {
      title: "The Scientist",
      about: "Swore the containment was perfect. Tested it personally.",
    },
    {
      title: "The Butcher",
      about: "Always said he knew what was in the sausages. He was wrong.",
    },
    {
      title: "The Bride",
      about: "The wedding was on Saturday. She is still waiting for the toast.",
    },
    {
      title: "The Postman",
      about: "Neither snow nor rain nor death. Your parcel is still out for delivery.",
    },
  ],
};

/** `look` counts from one. */
export const describeLook = (role: Seat["role"], look: number): Character =>
  CHARACTERS[role][(look - 1) % CHARACTERS[role].length]!;
