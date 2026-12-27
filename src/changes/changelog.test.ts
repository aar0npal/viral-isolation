import { expect, test } from "bun:test";
import type { HouseRules } from "../engine";
import { HOUSE_RULES } from "../setup/TableRules";
import { readChangelog } from "./changelog";

const source = await Bun.file(`${import.meta.dir}/../../CHANGELOG.md`).text();
const { intro, chapters } = readChangelog(source);

test("reads chapters, groups and names, over more than one line", () => {
  const read = readChangelog(`# T\n\nHello\nthere.\n\n## One\n\n### A\n\n- **Name.** First\n  second.\n- Plain.\n`);
  expect(read).toEqual({
    intro: "Hello there.",
    chapters: [
      {
        title: "One",
        groups: [
          {
            title: "A",
            points: [
              { name: "Name", text: "First second." },
              { name: null, text: "Plain." },
            ],
          },
        ],
      },
    ],
  });
});

test("the real one has no empty parts and no leftover marks", () => {
  expect(intro).toStartWith("Viral Isolation began in 2023");
  expect(chapters.map(({ title }) => title)).toEqual([
    "Different from the box",
    "Added around the rules",
    "How it grew",
  ]);
  for (const group of chapters.flatMap(({ groups }) => groups)) {
    expect(group.points.length).toBeGreaterThan(0);
    for (const { name, text } of group.points) expect(`${name} ${text}`).not.toMatch(/[*#`]|\s{2}/);
  }
});

test("tells about every house rule that a table can switch", () => {
  const named: Record<Exclude<keyof HouseRules, "map">, string> = {
    indoors: "Summoner indoors",
    scavenger: "Scavengers",
    dark: "Darkness",
    known: "Known keycards",
    calm: "Quiet nodes",
    scarce: "Empty shelves",
    fierce: "Fast mutation",
  };
  expect(Object.keys(named).toSorted()).toEqual(Object.keys(HOUSE_RULES).toSorted());
  const names = chapters[0]!.groups.flatMap(({ points }) => points.map(({ name }) => name));
  expect(names).toEqual(expect.arrayContaining(Object.values(named)));
});
