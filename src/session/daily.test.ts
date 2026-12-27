import { describe, expect, test } from "bun:test";
import { createGame } from "../engine";
import { dailySetup, dailyStreak, dayOf, daysBefore, minutesLeft, monthOf } from "./daily";

const played = (...days: string[]) =>
  days.map((daily) => ({ role: "survivor" as const, won: true, rounds: 8, medals: [], daily }));

describe("the daily game", () => {
  test("is the same for everyone, and new every day", () => {
    expect(dailySetup("2026-04-09")).toEqual(dailySetup("2026-04-09"));
    expect(dailySetup("2026-04-09").seed).not.toBe(dailySetup("2026-04-10").seed);
  });

  test("always makes a legal game with one person in it", () => {
    for (let i = 0; i < 60; i++) {
      const { seats, seed, rules } = dailySetup(daysBefore("2027-01-31", i));
      expect(() => createGame(seats, seed, rules)).not.toThrow();
      expect(seats.filter((seat) => !seat.bot)).toHaveLength(1);
      expect(new Set(seats.map((seat) => seat.name)).size).toBe(seats.length);
    }
  });

  test("makes you the Viral on Sundays only", () => {
    const you = (day: string) => dailySetup(day).seats.find((seat) => !seat.bot)!.role;
    expect(you("2026-04-12")).toBe("viral");
    expect(you("2026-04-13")).toBe("survivor");
  });

  test("goes back and forth between the boards, and leaves the days before that alone", () => {
    const map = (day: string) => dailySetup(day).rules!.map;
    expect(["2026-12-26", "2026-12-27"].map(map)).toEqual(["village", "village"]);
    expect(["2026-12-28", "2026-12-29", "2026-12-30"].map(map)).toEqual(["pier", "village", "pier"]);
    // Two Sundays in a row, on either side of the new year.
    expect(["2027-01-03", "2027-01-10"].map(map).toSorted()).toEqual(["pier", "village"]);
  });

  test("lets the infected search houses from one day on, and leaves the days before that alone", () => {
    const scavenges = (day: string) => dailySetup(day).rules!.scavenger;
    expect(["2026-12-28", "2026-12-29"].map(scavenges)).toEqual([undefined, true]);
  });

  test("days follow the calendar", () => {
    expect(dayOf(new Date(2026, 3, 9))).toBe("2026-04-09");
    expect(daysBefore("2026-03-01", 1)).toBe("2026-02-28");
    expect(monthOf("2028-02-10")).toHaveLength(29);
    expect(monthOf("2026-12-10").at(-1)).toBe("2026-12-31");
  });

  test("the next game comes at midnight", () => {
    expect(minutesLeft(new Date(2026, 11, 31, 22, 30))).toBe(90);
    expect(minutesLeft(new Date(2026, 3, 9, 23, 59, 30))).toBe(1);
  });

  test("a streak survives until today is over", () => {
    const today = "2026-04-09";
    expect(dailyStreak([], today)).toBe(0);
    expect(dailyStreak(played("2026-04-08", "2026-04-07"), today)).toBe(2);
    expect(dailyStreak(played("2026-04-07", "2026-04-08", "2026-04-09"), today)).toBe(3);
    expect(dailyStreak(played("2026-04-07"), today)).toBe(0);
  });
});
