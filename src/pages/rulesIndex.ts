import { EVENT_INFO, ITEM_IDS, ITEMS, SKILL_IDS, SKILLS } from "../engine";

export interface Term {
  name: string;
  text: string;
  /** The section of the rules that explains it. */
  section: string;
  picture?: string;
}

const TERMS: readonly Term[] = [
  ...ITEM_IDS.map((id) => ({
    name: ITEMS[id].name,
    text: `${ITEMS[id].effect} ${ITEMS[id].when}.`,
    section: "items",
    picture: `/cards/${id}.webp`,
  })),
  ...SKILL_IDS.map((id) => ({
    name: SKILLS[id].name,
    text: SKILLS[id].effect,
    section: "skills",
    picture: `/skills/${id}.webp`,
  })),
  ...Object.values(EVENT_INFO).map(({ name, text }) => ({ name, text, section: "events" })),
];

/** Terms with every word of the question in them. A match in the name comes first. */
export function findTerms(question: string, terms = TERMS): Term[] {
  const words = question.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const hits = terms.filter(({ name, text }) => words.every((word) => `${name} ${text}`.toLowerCase().includes(word)));
  const named = (term: Term) => words.some((word) => term.name.toLowerCase().includes(word));
  return hits.toSorted((a, b) => Number(named(b)) - Number(named(a)));
}
