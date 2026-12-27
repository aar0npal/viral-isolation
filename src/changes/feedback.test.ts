import { describe, expect, test } from "bun:test";
import { feedbackSchema, problemWith } from "./feedback";
import { complaint, isProfane } from "./manners";

describe("manners", () => {
  test.each([
    "what the fuck",
    "FUUUUCK this",
    "sh1t game",
    "f u c k",
    "f.u.c.k you",
    "you @sshole",
    "putang ina mo",
    "tangina naman",
    "Ang bobo ng bot",
    "p u t a n g ina",
    "fücking bots",
    "b!tch",
  ])("stops %p", (text) => expect(isProfane(text)).toBe(true));

  test.each([
    "The assassin should pass the class with a bass",
    "Shiitake mushrooms on Dickens street",
    "I rolled 3 5 4 and moved 12 steps on turn 7!",
    "The Viral bit me 2x in round 4",
    "Puke puddles look great, and so does the cockpit of the ferry",
    "Hindi gumagana ang Summoner sa loob ng bahay",
    "A b c d is not how houses should be numbered",
    "Bug: the button overlaps on an iPhone 17. Total 100% repro!",
  ])("lets %p through", (text) => expect(complaint(text)).toBeNull());

  test("wants no links and no noise", () => {
    expect(complaint("Free coins at www.example.com")).toContain("links");
    expect(complaint("join discord.gg/abc now")).toContain("links");
    expect(complaint("aaaaaaaaaaaaaaaaaaaa")).toContain("sentences");
    expect(complaint("buy buy buy buy buy buy buy buy buy")).toContain("sentences");
  });
});

test("feedback is tidied, and says what is wrong with it", () => {
  const draft = { topic: "idea" as const, text: "  Let the Viral\n\n\n\nswim across the river.  " };
  expect(feedbackSchema.parse(draft)).toEqual({
    topic: "idea",
    text: "Let the Viral\n\nswim across the river.",
    name: "",
    maker: false,
  });
  expect(problemWith(draft)).toBeNull();
  expect(problemWith({ topic: "bug", text: "short" })).toContain("little more");
  expect(problemWith({ topic: "bug", text: "x y ".repeat(400) })).toContain("under 1000");
  expect(problemWith({ topic: "bug", text: "The dice are stuck.", name: "gago" })).toContain("swear");
});
